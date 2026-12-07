'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

const REVEAL_MS = 1450;
const REEL_SECONDS = 10;
const REPLAY_SECONDS = 60;
const CLIP_START = 20;
const viewCount = new Intl.NumberFormat('fa-IR');
let youtubeApi;

function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!youtubeApi) {
    youtubeApi = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const previous = window.onYouTubeIframeAPIReady;
      function finish(error) {
        window.clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previous;
        if (error) {
          script.remove();
          reject(error);
        } else {
          resolve(window.YT);
        }
      }
      const timeout = window.setTimeout(() => finish(new Error('YouTube timed out')), 8500);
      window.onYouTubeIframeAPIReady = () => {
        finish();
        previous?.();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => finish(new Error('YouTube could not load'));
      document.head.append(script);
    }).catch((error) => {
      youtubeApi = undefined;
      throw error;
    });
  }
  return youtubeApi;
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

function VoteGrid({ songs, onPlay, onPick }) {
  return (
    <div className="music-vote-grid">
      {songs.map((entry) => (
        <article className="music-vote-card" key={entry.id}>
          <Cover song={entry} />
          <div dir="ltr">
            <h3>{entry.title}</h3>
            <p>{entry.artist}</p>
            <p dir="rtl" className="music-vote-views">{viewCount.format(entry.views)} بازدید در یوتیوب</p>
          </div>
          <div className="music-vote-actions">
            <button type="button" className="music-stage-button" onClick={() => onPlay(entry)} aria-label={'پخش ' + entry.title}>
              ▶ <span>۱ دقیقه</span>
            </button>
            <button type="button" className="music-stage-button music-stage-pick" onClick={() => onPick(entry.id)}>انتخاب</button>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function RapYearRound({ songs, alternates, year, yearIndex, yearCount, onPick, onReset }) {
  const [stage, setStage] = useState('reveal');
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const [status, setStatus] = useState('loading');
  const [seconds, setSeconds] = useState(0);
  const [sourceIndex, setSourceIndex] = useState(0);
  const round = useRef(null);
  const host = useRef(null);
  const nowPlaying = useRef(null);
  const player = useRef(null);
  const active = useRef(null);
  const song = stage === 'reel' ? songs[index] : replay;
  const sources = song?.videos;
  const video = sources?.[sourceIndex];
  const duration = stage === 'reel' ? REEL_SECONDS : REPLAY_SECONDS;

  useEffect(() => {
    round.current?.scrollIntoView({ block: 'start' });
    const timer = window.setTimeout(() => setStage('reel'), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let disposed = false;
    const target = document.createElement('div');
    host.current.replaceChildren(target);
    let instance;
    const readyTimeout = window.setTimeout(() => {
      if (!disposed) setStatus('error');
    }, 10500);
    loadYouTube().then((api) => {
      if (disposed) return;
      instance = new api.Player(target, {
        playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady(event) {
            if (disposed) return;
            window.clearTimeout(readyTimeout);
            player.current = event.target;
            event.target.getIframe().title = 'پخش آهنگ در YouTube';
            setPlayerReady(true);
          },
          onStateChange(event) {
            const clip = active.current;
            if (!clip || disposed) return;
            if (event.data === api.PlayerState.PLAYING) {
              clip.started = true;
              clip.blocked = false;
              setStatus('playing');
            } else if (event.data === api.PlayerState.BUFFERING) {
              setStatus('loading');
            } else if (event.data === api.PlayerState.ENDED && clip.started) {
              clip.finish();
            }
          },
          onAutoplayBlocked() {
            if (!disposed && active.current) {
              active.current.blocked = true;
              setStatus('blocked');
            }
          },
          onError() {
            if (!disposed) active.current?.fail();
          },
        },
      });
    }).catch(() => {
      if (!disposed) setStatus('error');
    });
    return () => {
      disposed = true;
      window.clearTimeout(readyTimeout);
      player.current = null;
      instance?.destroy();
      target.remove();
    };
  }, [playerAttempt]);

  useEffect(() => {
    if (!playerReady || !video || !player.current) return undefined;
    const instance = player.current;
    function finish() {
      if (active.current !== clip) return;
      active.current = null;
      instance.pauseVideo();
      setSeconds(0);
      setSourceIndex(0);
      setStatus('loading');
      if (stage !== 'reel') {
        setReplay(null);
      } else if (index + 1 === songs.length) {
        setStage('vote');
      } else {
        setIndex(index + 1);
      }
    }
    function fail() {
      if (active.current !== clip) return;
      active.current = null;
      instance.stopVideo();
      setSeconds(0);
      if (sourceIndex + 1 < sources.length) setSourceIndex(sourceIndex + 1);
      else setStatus('error');
    }
    const clip = { started: false, blocked: false, finish, fail };
    let lastTime = 0;
    let lastProgress = performance.now();
    active.current = clip;
    instance.loadVideoById({ videoId: video, startSeconds: CLIP_START, endSeconds: CLIP_START + duration });
    const timer = window.setInterval(() => {
      if (active.current !== clip || clip.blocked) return;
      const time = Math.max(0, instance.getCurrentTime() - CLIP_START);
      if (clip.started && time > lastTime) {
        lastTime = time;
        lastProgress = performance.now();
        if (time >= duration - 0.1) finish();
        else setSeconds(time);
      } else if (instance.getPlayerState() !== 2 && performance.now() - lastProgress >= 14000) {
        fail();
      }
    }, 100);
    return () => {
      window.clearInterval(timer);
      if (active.current === clip) active.current = null;
      if (player.current === instance) instance.stopVideo();
    };
  }, [playerReady, video, duration, index, stage, songs.length, sources, sourceIndex]);

  function skip() {
    active.current = null;
    player.current?.stopVideo();
    setSeconds(0);
    setSourceIndex(0);
    setStatus(playerReady ? 'loading' : status);
    if (index + 1 < songs.length) setIndex(index + 1);
    else setStage('vote');
  }

  function retry() {
    setSeconds(0);
    setStatus(status === 'blocked' ? 'blocked' : 'loading');
    if (!playerReady) {
      setPlayerAttempt((attempt) => attempt + 1);
    } else if (status === 'blocked') {
      player.current?.playVideo();
    } else {
      setPlayerReady(false);
      setSourceIndex(0);
      setPlayerAttempt((attempt) => attempt + 1);
    }
  }

  useEffect(() => {
    if (replay) nowPlaying.current?.scrollIntoView({ block: 'center' });
  }, [replay]);

  function playPreview(nextSong) {
    if (nextSong && replay?.id === nextSong.id) return;
    active.current = null;
    player.current?.stopVideo();
    setReplay(nextSong);
    setSeconds(0);
    setSourceIndex(0);
    setStatus(playerReady ? 'loading' : status);
  }

  return (
    <section ref={round} className={'music-round-stage music-round-stage--' + stage} aria-label={'انتخاب رپ سال ' + year}>
      {stage === 'reveal' && (
        <div className="music-year-reveal" role="status">
          <span>رپ فارسی</span>
          <strong dir="ltr">{year}</strong>
        </div>
      )}
      {stage === 'reel' && (
        <header className="music-reel-heading">
          <b dir="ltr">{year}</b>
          <span>آهنگ {index + 1} از {songs.length}</span>
        </header>
      )}
      {stage === 'vote' && (
        <header className="music-stage-vote-heading">
          <p>سال {yearIndex + 1} از {yearCount}</p>
          <h2>انتخاب سال <bdi>{year}</bdi></h2>
          <p>یک آهنگ را برای فهرست نهایی‌ات انتخاب کن.</p>
        </header>
      )}
      {song && (
        <div className="music-stage-now" key={song.id} ref={nowPlaying}>
          <Cover song={song} />
          <div dir="ltr">
            <h3>{song.title}</h3>
            <p>{song.artist}</p>
          </div>
        </div>
      )}
      <div className="music-stage-player" hidden={!song || !video}>
        <div className="music-video-frame" ref={host} />
        <progress aria-label="زمان پخش" max={duration} value={seconds} />
      </div>
      {song && (
        <div className="music-stage-controls">
          {status === 'blocked' || status === 'error' ? (
            <button className="music-stage-button" type="button" onClick={retry}>
              {status === 'blocked' ? '▶ شروع پخش' : 'تلاش دوباره برای پخش'}
            </button>
          ) : status === 'loading' ? (
            <p role="status">در حال آماده‌سازی پخش…</p>
          ) : null}
          {stage === 'reel' ? (
            <button className="music-stage-button" type="button" onClick={skip}>رد کردن آهنگ ←</button>
          ) : (
            <button className="music-stage-button" type="button" onClick={() => playPreview(null)}>توقف پخش</button>
          )}
        </div>
      )}
      {stage === 'vote' && (
        <>
          <VoteGrid songs={songs} onPlay={playPreview} onPick={onPick} />
          {alternates.length > 0 && (
            <section className="music-alternate-picks" aria-labelledby="music-alternate-heading">
              <header className="music-stage-vote-heading">
                <h3 id="music-alternate-heading">گزینه‌های بیشتر</h3>
                <p>این آهنگ‌ها را هم می‌توانی گوش بدهی و به‌عنوان برندهٔ سال انتخاب کنی.</p>
              </header>
              <VoteGrid songs={alternates} onPlay={playPreview} onPick={onPick} />
            </section>
          )}
          <button type="button" className="music-text-button music-round-reset" onClick={onReset}>شروع دوباره</button>
        </>
      )}
    </section>
  );
}

