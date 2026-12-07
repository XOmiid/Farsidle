'use client';

import { useLayoutEffect, useRef } from 'react';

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

export default function YouTubeClip({ clip, onFinish, onStatus, onTime }) {
  const host = useRef(null);

  useLayoutEffect(() => {
    let player;
    let active = true;
    let playing = false;
    let began = false;
    let lastProgress = performance.now();
    let elapsed = 0;
    const { videoId, start } = clip.source;
    const end = start + clip.seconds;
    const target = document.createElement('div');
    host.current.append(target);

    function finish(status) {
      if (!active) return;
      active = false;
      onFinish(clip, status);
    }

    const readyTimeout = window.setTimeout(() => finish('error'), 12000);
    let playbackTimeout;
    const poll = window.setInterval(() => {
      if (!active || !playing) return;
      const current = player.getCurrentTime();
      if (current >= end) return finish('done');
      const seconds = Math.max(0, current - start);
      if (seconds > elapsed) {
        elapsed = seconds;
        lastProgress = performance.now();
        onTime(clip, Math.floor(seconds));
      } else if (performance.now() - lastProgress > 12000) {
        finish('error');
      }
    }, 175);

    loadYouTube().then((api) => {
      if (!active) return;
      player = new api.Player(target, {
        playerVars: { playsinline: 1, origin: window.location.origin, rel: 0 },
        events: {
          onReady({ target: instance }) {
            if (!active) return;
            window.clearTimeout(readyTimeout);
            instance.getIframe().title = 'پخش ' + clip.song.title + ' در YouTube';
            instance.loadVideoById({ videoId, startSeconds: start, endSeconds: end });
            playbackTimeout = window.setTimeout(() => {
              if (active && !began) onStatus(clip, 'blocked');
            }, 5000);
          },
          onStateChange({ data }) {
            if (!active) return;
            playing = data === api.PlayerState.PLAYING;
            if (playing) {
              began = true;
              lastProgress = performance.now();
              window.clearTimeout(playbackTimeout);
              onStatus(clip, 'playing');
            } else if (data === api.PlayerState.ENDED && began) {
              finish('done');
            } else if (data === api.PlayerState.PAUSED && began) {
              onStatus(clip, 'paused');
            }
          },
          onAutoplayBlocked() {
            if (active) onStatus(clip, 'blocked');
          },
          onError() {
            finish('error');
          },
        },
      });
    }).catch(() => finish('error'));

    return () => {
      active = false;
      window.clearTimeout(readyTimeout);
      window.clearTimeout(playbackTimeout);
      window.clearInterval(poll);
      player?.destroy();
      target.remove();
    };
  }, [clip, onFinish, onStatus, onTime]);

  return <div ref={host} className="music-youtube-player" />;
}
