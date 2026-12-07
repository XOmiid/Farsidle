'use client';

import { useLayoutEffect, useRef, useState } from 'react';

let playerApi;

function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!playerApi) {
    playerApi = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const previousReady = window.onYouTubeIframeAPIReady;
      const timeout = window.setTimeout(() => finish(new Error('YouTube timed out')), 8000);

      function finish(error) {
        window.clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previousReady;
        if (error) {
          script.remove();
          reject(error);
        } else {
          resolve(window.YT);
        }
      }

      window.onYouTubeIframeAPIReady = () => {
        finish();
        previousReady?.();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => finish(new Error('YouTube player unavailable'));
      document.head.append(script);
    }).catch((error) => {
      playerApi = undefined;
      throw error;
    });
  }
  return playerApi;
}

export default function YouTubeClip({ initialVideoId, clip, onFinish, onStatus, onTime }) {
  const host = useRef(null);
  const handlers = useRef(null);
  const [connection, setConnection] = useState(null);

  useLayoutEffect(() => {
    let active = true;
    let player;
    const options = new URLSearchParams({
      enablejsapi: '1',
      playsinline: '1',
      rel: '0',
      origin: window.location.origin,
    });
    const frame = document.createElement('iframe');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.title = 'پخش پیش‌نمایش در YouTube';
    frame.src = 'https://www.youtube.com/embed/' + initialVideoId + '?' + options;
    host.current.append(frame);

    loadYouTube()
      .then((api) => {
        if (!active) return;
        player = new api.Player(frame, {
          events: {
            onReady: () => {
              if (active) setConnection({ player, states: api.PlayerState });
            },
            onStateChange: ({ data }) => handlers.current?.state(data),
            onAutoplayBlocked: () => handlers.current?.blocked(),
            onError: () => handlers.current?.error(),
          },
        });
      })
      .catch(() => {
        if (active) setConnection({ error: true });
      });
    return () => {
      active = false;
      player?.destroy();
      frame.remove();
    };
  }, [initialVideoId]);

  useLayoutEffect(() => {
    if (!clip) return;
    if (connection?.error) {
      onFinish(clip, 'error');
      return;
    }
    if (!connection) {
      const timer = window.setTimeout(() => onFinish(clip, 'error'), 12000);
      return () => window.clearTimeout(timer);
    }

    const { player, states } = connection;
    const { videoId, start } = clip.source;
    const end = start + clip.seconds;
    let active = true;
    let playing = false;
    let began = false;
    let position = -1;
    let lastProgress = performance.now();
    const loadingTimer = window.setTimeout(() => finish('error'), 12000);
    const blockedTimer = window.setTimeout(() => {
      if (player.getPlayerState() !== states.BUFFERING) blocked();
    }, 5000);

    function belongsToClip() {
      const url = player.getVideoUrl();
      return !url || new URL(url, window.location.href).searchParams.get('v') === videoId;
    }

    function finish(status) {
      if (!active) return;
      active = false;
      player.pauseVideo();
      onFinish(clip, status);
    }

    function blocked() {
      if (!active || began || !belongsToClip()) return;
      window.clearTimeout(loadingTimer);
      window.clearTimeout(blockedTimer);
      onStatus(clip, 'blocked');
    }

    handlers.current = {
      state(data) {
        if (!active || !belongsToClip()) return;
        playing = data === states.PLAYING;
        if (playing) {
          began = true;
          lastProgress = performance.now();
          window.clearTimeout(loadingTimer);
          window.clearTimeout(blockedTimer);
          onStatus(clip, 'playing');
        } else if (data === states.ENDED) {
          finish(began ? 'done' : 'error');
        } else if (data === states.PAUSED && began) {
          onStatus(clip, 'paused');
        }
      },
      blocked,
      error: () => finish('error'),
    };

    const poll = window.setInterval(() => {
      if (!active || !playing || !belongsToClip()) return;
      const current = player.getCurrentTime();
      if (current >= end) return finish('done');
      if (current > position) {
        position = current;
        lastProgress = performance.now();
        onTime(clip, Math.floor(Math.max(0, current - start)));
      } else if (performance.now() - lastProgress > 12000) {
        finish('error');
      }
    }, 175);

    // Reuse the loaded iframe so the next clip can play in the same player.
    player.loadVideoById({ videoId, startSeconds: start, endSeconds: end });
    return () => {
      active = false;
      handlers.current = null;
      window.clearTimeout(loadingTimer);
      window.clearTimeout(blockedTimer);
      window.clearInterval(poll);
      player.pauseVideo();
    };
  }, [clip, connection, onFinish, onStatus, onTime]);

  return <div ref={host} className="music-youtube-player" hidden={!clip} />;
}
