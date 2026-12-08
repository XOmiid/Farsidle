'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Shell from '@/components/arcade/Shell';
import { Icon } from '@/components/arcade/Art';
import { useArcade } from '@/components/arcade/Provider';
import { fa } from '@/lib/classic/rules.mjs';
import {
  CLIP_SECONDS,
  SONG_GENRES,
  addAttempt,
  dailySong,
  indexSongs,
  restoreAttempts,
  roundStatus,
  searchSongs,
} from '@/lib/music/songdle.mjs';
import { loadSongAudio, playSongClip } from '@/lib/music/songdle-audio.mjs';
import styles from './Songdle.module.css';

const playerStates = {
  loading: 'آماده‌سازی صدا',
  playing: 'توقف پخش',
  idle: 'پخش قطعه',
};

function readAttempts(storageKey, answer, catalog) {
  if (!storageKey) return [];
  try {
    return restoreAttempts(JSON.parse(localStorage.getItem(storageKey)), answer, catalog);
  } catch {
    return [];
  }
}

export default function Songdle({ catalog }) {
  const { day } = useArcade();
  const [genre, setGenre] = useState('rap');
  const selectedGenre = SONG_GENRES.find((entry) => entry.id === genre);
  const genreSongs = useMemo(
    () => catalog.filter((song) => song.genre === genre),
    [catalog, genre],
  );
  const song =
    day &&
    dailySong(
      genreSongs.filter((entry) => entry.audioUrl),
      day,
    );
  const storageKey = song && 'farsidle:songdle:' + day + ':' + genre + ':' + song.id;

  return (
    <Shell>
      <div className={styles.screen}>
        <header className={styles.heading}>
          <div>
            <h1>حدس آهنگ</h1>
            <p>از چند لحظهٔ اول، آهنگ فارسی را حدس بزن.</p>
          </div>
          <Icon name="music" size={34} />
        </header>
        <div className={styles.genres} role="group" aria-label="سبک آهنگ">
          {SONG_GENRES.map(({ id, label, description }) => (
            <button key={id} type="button" aria-pressed={genre === id} onClick={() => setGenre(id)}>
              <strong>{label}</strong>
              <small>{description}</small>
            </button>
          ))}
        </div>
        {song ? (
          <SongRound
            key={storageKey}
            song={song}
            options={genreSongs}
            label={selectedGenre.label + ' امروز'}
            storageKey={storageKey}
          />
        ) : (
          <section className={styles.panel}>
            <h2>{selectedGenre.label}</h2>
            <p role="status">
              {day
                ? 'آهنگ‌های این بخش هنوز برای پخش در بازی آماده نیستند.'
                : 'در حال آماده‌سازی بازی…'}
            </p>
          </section>
        )}
      </div>
    </Shell>
  );
}

function SongRound({ song, options, label, storageKey }) {
  const catalog = useMemo(() => new Map(options.map((entry) => [entry.id, entry])), [options]);
  const searchIndex = useMemo(() => indexSongs(options), [options]);
  const [round, setRound] = useState(() => ({
    answer: song.id,
    attempts: readAttempts(storageKey, song.id, catalog),
  }));
  const [query, setQuery] = useState('');
  const [guess, setGuess] = useState(null);
  const [focusIndex, setFocusIndex] = useState(-1);
  const [playerState, setPlayerState] = useState('idle');
  const [error, setError] = useState(false);
  const listId = useId();
  const context = useRef(null);
  const buffer = useRef(null);
  const source = useRef(null);
  const pending = useRef(null);
  const status = roundStatus(song.id, round.attempts);
  const clipIndex = Math.min(round.attempts.length, CLIP_SECONDS.length - 1);
  const matches = guess
    ? []
    : searchSongs(searchIndex, query, 12)
        .filter((entry) => !round.attempts.includes(entry.id))
        .slice(0, 7);

  useEffect(
    () => () => {
      pending.current?.abort();
      const node = source.current;
      source.current = null;
      node?.stop();
      context.current?.close().catch(() => {});
    },
    [],
  );

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(round.attempts));
    } catch {
      // The current round can continue when browser storage is unavailable.
    }
  }, [round.attempts, storageKey]);

  function stop() {
    pending.current?.abort();
    pending.current = null;
    source.current?.stop();
    source.current = null;
    setPlayerState('idle');
  }

  async function play() {
    if (playerState === 'playing' || playerState === 'loading') return stop();
    const controller = new AbortController();
    pending.current = controller;
    setError(false);
    setPlayerState('loading');
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audio = (context.current ??= new AudioContext());
      await audio.resume();
      const clip = buffer.current ?? (await loadSongAudio(audio, song.audioUrl, controller.signal));
      if (controller.signal.aborted) return;
      buffer.current = clip;
      const node = playSongClip(audio, clip, CLIP_SECONDS[clipIndex]);
      source.current = node;
      setPlayerState('playing');
      node.addEventListener(
        'ended',
        () => {
          if (source.current !== node) return;
          source.current = null;
          setPlayerState('idle');
        },
        { once: true },
      );
    } catch {
      if (!controller.signal.aborted) {
        setPlayerState('idle');
        setError(true);
      }
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function select(entry) {
    setGuess(entry);
    setQuery(entry.title);
    setFocusIndex(-1);
  }

  function submit(id) {
    stop();
    setRound((previous) => addAttempt(previous, id, catalog));
    setQuery('');
    setGuess(null);
    setFocusIndex(-1);
  }

  function handleKeys(event) {
    if (event.key === 'Escape') {
      setQuery('');
      setGuess(null);
      setFocusIndex(-1);
    } else if (matches.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      setFocusIndex((current) => Math.max(0, Math.min(matches.length - 1, current + offset)));
    } else if (event.key === 'Enter' && matches[focusIndex]) {
      event.preventDefault();
      select(matches[focusIndex]);
    }
  }

  return (
    <section className={styles.panel} aria-label={label}>
      <div className={styles.roundHeading}>
        <h2>{label}</h2>
        <p>۶ فرصت</p>
      </div>
      <ol className={styles.attempts} aria-label="فرصت‌های حدس">
        {CLIP_SECONDS.map((seconds, index) => {
          const attempt = round.attempts[index];
          const mark =
            attempt === undefined ? '' : attempt === song.id ? '✓' : attempt === null ? '−' : '×';
          return (
            <li
              key={seconds}
              aria-current={status === 'playing' && index === clipIndex ? 'step' : undefined}
              data-attempt={mark}
            >
              <bdi>{fa(String(seconds).replace('.', '٫'))}</bdi>
              <small>{mark || 'ثانیه'}</small>
            </li>
          );
        })}
      </ol>
      {status === 'playing' ? (
        <>
          <button type="button" className={styles.listen} onClick={play}>
            <span aria-hidden="true">{playerState === 'idle' ? '▶' : '■'}</span>
            {playerStates[playerState]}
          </button>
          {error && <p role="alert">صدا بارگیری نشد. دوباره پخش را بزن.</p>}
          <form
            className={styles.guess}
            onSubmit={(event) => {
              event.preventDefault();
              if (guess) submit(guess.id);
            }}
          >
            <label htmlFor={listId + '-input'}>نام آهنگ یا خواننده</label>
            <input
              id={listId + '-input'}
              type="search"
              role="combobox"
              autoComplete="off"
              placeholder="جست‌وجوی آهنگ یا خواننده"
              dir="auto"
              value={query}
              maxLength={120}
              aria-expanded={matches.length > 0}
              aria-controls={matches.length ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={matches[focusIndex] ? listId + '-' + focusIndex : undefined}
              onKeyDown={handleKeys}
              onChange={(event) => {
                setQuery(event.target.value);
                setGuess(null);
                setFocusIndex(-1);
              }}
            />
            {matches.length > 0 && (
              <ul
                className={styles.matches}
                id={listId}
                role="listbox"
                aria-label="آهنگ‌های پیشنهادی"
              >
                {matches.map((entry, index) => (
                  <li
                    key={entry.id}
                    id={listId + '-' + index}
                    role="option"
                    aria-selected={focusIndex === index}
                  >
                    <button type="button" onClick={() => select(entry)}>
                      <bdi>{entry.title}</bdi>
                      <small>
                        <bdi>{entry.artist}</bdi>
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {query.trim() && !guess && !matches.length && (
              <p role="status">آهنگی با این نام پیدا نشد.</p>
            )}
            <div className={styles.actions}>
              <button type="submit" className={styles.primary} disabled={!guess}>
                ثبت حدس
              </button>
              <button type="button" className={styles.secondary} onClick={() => submit(null)}>
                رد کردن
              </button>
            </div>
          </form>
        </>
      ) : (
        <div className={styles.result} role="status">
          <p>{status === 'won' ? 'درست حدس زدی!' : 'فرصت‌ها تمام شد.'}</p>
          <h3>
            <bdi>{song.title}</bdi>
          </h3>
          <p>
            <bdi>{song.artist}</bdi>
          </p>
          {song.soundcloudUrl && (
            <a href={song.soundcloudUrl} target="_blank" rel="noreferrer">
              شنیدن در SoundCloud ↗
            </a>
          )}
          {song.credit && (
            <p className={styles.credit}>
              <a href={song.credit.source} target="_blank" rel="noreferrer">
                نسخهٔ اصلی
              </a>
              {' · '}
              <a href={song.credit.licenseUrl} target="_blank" rel="noreferrer">
                {song.credit.license}
              </a>
              {' · '}
              {song.credit.edit}
            </p>
          )}
          <p>دور بعدی ساعت ۲۱ به وقت ایران</p>
        </div>
      )}
      {round.attempts.length > 0 && (
        <ul className={styles.history} aria-label="حدس‌های ثبت‌شده">
          {round.attempts.map((id, index) => (
            <li key={index}>
              <span aria-hidden="true">{id === song.id ? '✓' : id ? '×' : '−'}</span>
              <bdi>{id ? catalog.get(id)?.title : 'رد شد'}</bdi>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
