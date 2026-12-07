'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import YouTubeClip from './YouTubeClip';
import { RAP_AUDIO } from '@/data/music/rap-audio';

const PREVIEW_SECONDS = 10;
const REPLAY_SECONDS = 60;
const viewCount = new Intl.NumberFormat('fa-IR');
let widgetScript;

function loadWidget() {
  if (window.SC?.Widget) return Promise.resolve(window.SC.Widget);
  if (!widgetScript) {
    widgetScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://w.soundcloud.com/player/api.js';
      const timeout = window.setTimeout(fail, 8000);
      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error('Audio player unavailable'));
      }
      script.onerror = fail;
      script.onload = () => {
        if (!window.SC?.Widget) return fail();
        window.clearTimeout(timeout);
        resolve(window.SC.Widget);
      };
      document.head.append(script);
    }).catch((error) => {
      widgetScript = undefined;
      throw error;
    });
  }
  return widgetScript;
}

function AudioClip({ clip, onFinish, onStatus, onTime }) {
  const frame = useRef(null);

  useLayoutEffect(() => {
    let disposed = false;
    let widget;
    let events;
    let lastProgress;
    let start;
    let seeking = false;
    let hasProgress = false;

    function finish(status) {
      if (disposed) return;
      onFinish(clip, status);
    }

    const check = window.setInterval(() => {
      if (hasProgress && performance.now() - lastProgress > 14000) finish('error');
    }, 1000);
    const readyTimeout = window.setTimeout(() => finish('error'), 12000);
    let playTimeout;
    loadWidget().then((Widget) => {
      if (disposed) return;
      widget = Widget(frame.current);
      events = Widget.Events;
      widget.bind(events.READY, () => {
        window.clearTimeout(readyTimeout);
        widget.getDuration((millis) => {
          if (disposed) return;
          start = Math.min(clip.source.start * 1000, Math.max(0, millis - PREVIEW_SECONDS * 1000));
          if (start > 0) widget.seekTo(start);
          widget.play();
          playTimeout = window.setTimeout(() => {
            if (!hasProgress) onStatus(clip, 'blocked');
          }, 4000);
        });
      });
      widget.bind(events.PLAY_PROGRESS, ({ currentPosition }) => {
        if (disposed || start === undefined) return;
        if (currentPosition + 800 < start) {
          // Some browsers defer an initial seek until the first playback event.
          if (!seeking) {
            seeking = true;
            widget.seekTo(start);
          }
          return;
        }
        if (!hasProgress) {
          hasProgress = true;
          window.clearTimeout(playTimeout);
          onStatus(clip, 'playing');
        }
        lastProgress = performance.now();
        const elapsed = Math.max(0, (currentPosition - start) / 1000);
        onTime(clip, Math.min(clip.seconds, Math.floor(elapsed)));
        if (elapsed >= clip.seconds) finish('done');
      });
      widget.bind(events.PAUSE, () => {
        if (hasProgress) {
          hasProgress = false;
          onStatus(clip, 'paused');
        }
      });
      widget.bind(events.ERROR, () => finish('error'));
      widget.bind(events.FINISH, () => finish('done'));
    }).catch(() => finish('error'));

    return () => {
      disposed = true;
      window.clearTimeout(readyTimeout);
      window.clearTimeout(playTimeout);
      window.clearInterval(check);
      if (widget) {
        for (const event of [events.READY, events.PLAY_PROGRESS, events.PAUSE, events.ERROR, events.FINISH]) {
          widget.unbind(event);
        }
      }
    };
  }, [clip, onFinish, onStatus, onTime]);

  const options = new URLSearchParams({
    url: 'https://api.soundcloud.com/tracks/' + clip.source.trackId,
    auto_play: 'false',
    visual: 'false',
    show_artwork: 'false',
    show_comments: 'false',
    show_related: 'false',
    show_reposts: 'false',
    show_teaser: 'false',
  });

  return (
    <iframe
      ref={frame}
      src={'https://w.soundcloud.com/player/?' + options.toString()}
      title={'پخش صوتی ' + clip.song.title + ' در SoundCloud'}
      allow="autoplay"
      width="100%"
      height="120"
    />
  );
}

function Cover({ song }) {
  const [failed, setFailed] = useState(false);
  const video = song.videos[0];
  const hue = Array.from(song.id).reduce((value, char) => (value * 31 + char.charCodeAt(0)) % 360, 0);
  return (
    <div className="music-art" style={{ '--cover-hue': hue }}>
      {video && !failed ? (
        <Image src={'https://i.ytimg.com/vi/' + video + '/hqdefault.jpg'} alt="" width={480} height={360} unoptimized onError={() => setFailed(true)} />
      ) : <span aria-hidden="true">♫</span>}
    </div>
  );
}

export default function RapYearRound({ songs, year, yearIndex, yearCount, onPick, onReset }) {
  const [roundYear, setRoundYear] = useState(year);
  const [index, setIndex] = useState(0);
  const [playback, setPlayback] = useState(null);
  const [idle, setIdle] = useState(null);
  const [initialVideoId, setInitialVideoId] = useState(null);
  const round = useRef(null);
  const activeCard = useRef(null);
  const currentClip = useRef(null);
  const sequence = useRef(0);
  const revealing = index < songs.length;
  const song = songs[index];

  if (roundYear !== year) {
    setRoundYear(year);
    setIndex(0);
    setPlayback(null);
    setIdle(null);
  }

  useLayoutEffect(() => {
    currentClip.current = null;
    round.current?.scrollIntoView({ block: 'start' });
  }, [year]);

  const queueClip = useCallback((clip) => {
    currentClip.current = clip;
    setPlayback({ clip, status: 'loading', elapsed: 0 });
    if (clip.source.provider === 'youtube') {
      setInitialVideoId((previous) => previous ?? clip.source.videoId);
    }
  }, []);

  const startClip = useCallback((entry, seconds) => {
    const audio = RAP_AUDIO[entry.id];
    const sources = [
      ...entry.videos.map((videoId) => ({ provider: 'youtube', videoId, start: 30 })),
      ...(audio ? [{ provider: 'soundcloud', ...audio }] : []),
    ];
    if (!sources.length) {
      setIdle(entry.id);
      return;
    }
    const clip = { key: sequence.current++, song: entry, sources, source: sources[0], seconds };
    queueClip(clip);
  }, [queueClip]);

  useEffect(() => {
    if (!song) return;
    const timer = window.setTimeout(() => {
      startClip(song, PREVIEW_SECONDS);
      activeCard.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [song, startClip, year]);

  useEffect(() => {
    if (!song || idle !== song.id) return;
    const timer = window.setTimeout(() => setIndex((next) => next + 1), 640);
    return () => window.clearTimeout(timer);
  }, [idle, song]);

  const updateStatus = useCallback((clip, status) => {
    if (currentClip.current !== clip) return;
    setPlayback((previous) => previous?.clip === clip ? { ...previous, status } : previous);
  }, []);

  const updateTime = useCallback((clip, elapsed) => {
    if (currentClip.current !== clip) return;
    setPlayback((previous) => previous?.clip === clip && previous.elapsed !== elapsed ? { ...previous, elapsed } : previous);
  }, []);

  const finishClip = useCallback((clip, status) => {
    if (currentClip.current !== clip) return;
    if (status === 'error' && clip.sources.length > 1) {
      const sources = clip.sources.slice(1);
      const retry = { ...clip, key: sequence.current++, sources, source: sources[0] };
      queueClip(retry);
      return;
    }
    currentClip.current = null;
    setPlayback(null);
    setIdle(status === 'error' ? clip.song.id : null);
    if (clip.seconds === PREVIEW_SECONDS && status !== 'error') setIndex((next) => next + 1);
  }, [queueClip]);

  function stopClip() {
    currentClip.current = null;
    setPlayback(null);
    setIdle(null);
  }

  function skipPreview() {
    stopClip();
    setIndex((next) => Math.min(next + 1, songs.length));
  }

  function showBallot() {
    stopClip();
    setIndex(songs.length);
    round.current?.scrollIntoView({ block: 'start' });
  }

  function replay(entry) {
    const isPlaying = currentClip.current?.song.id === entry.id;
    stopClip();
    if (!isPlaying) {
      startClip(entry, REPLAY_SECONDS);
      round.current?.scrollIntoView({ block: 'start' });
    }
  }

  const youtubeClip = playback?.clip.source.provider === 'youtube' ? playback.clip : null;
  const soundCloudClip = playback?.clip.source.provider === 'soundcloud' ? playback.clip : null;

  return (
    <section ref={round} className="music-round-stage" aria-label={'انتخاب رپ سال ' + year}>
      <header className="music-round-heading">
        <div>
          <p>سال {viewCount.format(yearIndex + 1)} از {viewCount.format(yearCount)}</p>
          <h2>انتخاب سال <bdi>{year}</bdi></h2>
        </div>
        {revealing && (
          <button className="music-stage-button" type="button" onClick={showBallot}>نمایش همهٔ آهنگ‌ها</button>
        )}
      </header>
      <div className="music-audio-dock" hidden={!playback}>
        {playback && (
          <div className="music-audio-heading">
            <bdi>{playback.clip.song.title}</bdi>
            <button className="music-stage-button" type="button" onClick={revealing ? skipPreview : stopClip}>
              {revealing ? 'آهنگ بعدی' : 'توقف پخش'}
            </button>
          </div>
        )}
        {initialVideoId && (
          <YouTubeClip
            initialVideoId={initialVideoId}
            clip={youtubeClip}
            onFinish={finishClip}
            onStatus={updateStatus}
            onTime={updateTime}
          />
        )}
        {soundCloudClip && (
          <AudioClip
            key={soundCloudClip.key}
            clip={soundCloudClip}
            onFinish={finishClip}
            onStatus={updateStatus}
            onTime={updateTime}
          />
        )}
        {playback && (
          <>
            <progress aria-label="زمان پخش" max={playback.clip.seconds} value={playback.elapsed} />
            {playback.status === 'blocked' && (
              <p role="status">برای فعال کردن صدا، یک بار دکمهٔ پخش را در پخش‌کننده بزن.</p>
            )}
          </>
        )}
      </div>
      {idle && !revealing && <p role="status" className="music-audio-message">پخش این قطعه انجام نشد. دوباره امتحان کن.</p>}
      <div className="music-vote-grid">
        {songs.slice(0, revealing ? index + 1 : songs.length).map((entry) => {
          const active = revealing ? song.id === entry.id : playback?.clip.song.id === entry.id;
          return (
            <article
              className={'music-vote-card' + (active ? ' is-active' : '')}
              key={entry.id}
              ref={revealing && active ? activeCard : undefined}
            >
              <div className="music-vote-cover">
                <Cover song={entry} />
                <button
                  type="button"
                  className="music-card-play"
                  onClick={() => replay(entry)}
                  disabled={revealing}
                  aria-label={(active ? 'توقف ' : 'پخش ') + entry.title}
                  title={active ? 'توقف پخش' : 'پخش دوباره'}
                >
                  <span aria-hidden="true">{active && !revealing ? '■' : '▶'}</span>
                </button>
              </div>
              <div className="music-vote-track" dir="ltr">
                <h3>{entry.title}</h3>
                <p>{entry.artist}</p>
              </div>
              <button
                type="button"
                className="music-stage-button music-stage-pick"
                disabled={revealing}
                onClick={() => onPick(entry.id)}
              >
                انتخاب
              </button>
            </article>
          );
        })}
      </div>
      <button type="button" className="music-text-button music-round-reset" onClick={onReset}>شروع دوباره</button>
    </section>
  );
}
