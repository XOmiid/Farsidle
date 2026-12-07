'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Shell from '@/components/arcade/Shell';
import { useArcade } from '@/components/arcade/Provider';
import { RAP_BY_YEAR, RAP_YEARS, RAP_SONGS } from '@/data/music/rap-catalog';

const STORAGE_KEY = 'farsidle:music:persian-rap:v1';
const EMPTY = { phase: 'intro', name: '', winners: {}, top3: ['', '', ''] };
const NO_SONGS = Object.freeze([]);
const songById = new Map(RAP_SONGS.map((song) => [song.id, song]));
const cleanName = (name) => String(name || '').trim().slice(0, 24);

function toBase64Url(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(value) {
  try {
    const base64 = value.replaceAll('-', '+').replaceAll('_', '/');
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed.version !== 1 || !Array.isArray(parsed.winners) || !Array.isArray(parsed.top3))
      return null;
    const winners = Object.fromEntries(
      parsed.winners
        .filter((id) => typeof id === 'string' && songById.has(id))
        .map((id) => [songById.get(id).year, id]),
    );
    const top3 = parsed.top3.map((id) => (songById.has(id) ? id : ''));
    return {
      phase: 'result',
      name: cleanName(parsed.name),
      winners,
      top3,
      shared: true,
    };
  } catch {
    return null;
  }
}

function youtubeSearch(song) {
  return 'https://www.youtube.com/results?search_query=' +
    encodeURIComponent(song.artist + ' ' + song.title + ' Persian rap');
}

function soundcloudSearch(song) {
  return 'https://soundcloud.com/search/sounds?q=' +
    encodeURIComponent(song.artist + ' ' + song.title);
}

function winnerList(winners) {
  return RAP_YEARS.map((year) => songById.get(winners?.[year])).filter(Boolean);
}

async function makeCardBlob(name, top3) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 1080, 1350);
  background.addColorStop(0, '#22303d');
  background.addColorStop(0.55, '#182129');
  background.addColorStop(1, '#0f151b');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#a6c6bd';
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.arc(940, 180, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#b9a27a';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, 972, 1242);
  ctx.fillStyle = '#d2bd91';
  ctx.font = '600 28px Vazirmatn, sans-serif';
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillText('FARSIDLE  /  PERSIAN RAP', 94, 138);
  ctx.fillStyle = '#f4f0e8';
  ctx.font = '700 62px Vazirmatn, sans-serif';
  ctx.fillText('My Persian rap top 3', 94, 275);
  ctx.fillStyle = '#b8c2c9';
  ctx.font = '500 31px Vazirmatn, sans-serif';
  ctx.textAlign = 'right';
  ctx.direction = 'rtl';
  ctx.fillText('انتخاب ' + (name || 'بازیکن'), 986, 352);
  const ranks = ['01', '02', '03'];
  top3.forEach((song, index) => {
    const y = 500 + index * 225;
    ctx.fillStyle = '#d2bd91';
    ctx.font = '700 45px Vazirmatn, sans-serif';
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.fillText(ranks[index], 96, y);
    ctx.fillStyle = '#f4f0e8';
    ctx.font = '700 44px Vazirmatn, sans-serif';
    ctx.fillText(song?.title || '—', 200, y);
    ctx.fillStyle = '#b8c2c9';
    ctx.font = '500 29px Vazirmatn, sans-serif';
    ctx.fillText(song?.artist || '', 200, y + 55);
    ctx.fillStyle = '#839099';
    ctx.font = '500 23px Vazirmatn, sans-serif';
    ctx.fillText(String(song?.year || ''), 200, y + 101);
    ctx.strokeStyle = '#ffffff26';
    ctx.beginPath();
    ctx.moveTo(96, y + 134);
    ctx.lineTo(984, y + 134);
    ctx.stroke();
  });
  ctx.fillStyle = '#d2bd91';
  ctx.font = '500 26px Vazirmatn, sans-serif';
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillText('farsidle.com/music', 96, 1218);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function RapBracket() {
  const { player } = useArcade();
  const [game, setGame] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState('');
  const [shareView, setShareView] = useState(false);
  const [musicPreviews, setMusicPreviews] = useState({});
  const [previewFailures, setPreviewFailures] = useState({});
  const [activeSongId, setActiveSongId] = useState('');
  const [alternateSources, setAlternateSources] = useState({});
  const winners = useMemo(() => winnerList(game.winners), [game.winners]);
  const currentIndex = RAP_YEARS.findIndex((year) => !game.winners?.[year]);
  const currentYear = RAP_YEARS[Math.max(0, currentIndex)];
  const currentSongs = RAP_BY_YEAR[currentYear] || NO_SONGS;
  const loadingPreviews = game.phase === 'year' && currentSongs.length > 0 &&
    !currentSongs.every((song) => musicPreviews[song.id]) && !previewFailures[currentYear];
  const top3Songs = (game.top3 || []).map((id) => songById.get(id)).filter(Boolean);
  const completeCount = Object.keys(game.winners || {}).length;

  useEffect(() => {
    if (game.phase !== 'year' || !currentYear || !currentSongs.length) return undefined;
    if (currentSongs.every((song) => musicPreviews[song.id])) return undefined;
    if (previewFailures[currentYear]) return undefined;

    let cancelled = false;
    fetch('/api/music/previews?year=' + currentYear)
      .then((response) => {
        if (!response.ok) throw new Error('Preview search failed');
        return response.json();
      })
      .then((result) => {
        if (cancelled || !result?.previews) return;
        setMusicPreviews((old) => ({ ...old, ...result.previews }));
      })
      .catch(() => {
        if (cancelled) return;
        setPreviewFailures((old) => ({ ...old, [currentYear]: true }));
        setToast('پخش درون‌صفحه‌ای فعلاً در دسترس نیست؛ می‌توانی ویدئو را جست‌وجو کنی.');
      });

    return () => {
      cancelled = true;
    };
  }, [game.phase, currentYear, currentSongs, musicPreviews, previewFailures]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      const shared = query.get('share');
      if (shared) {
        const decoded = fromBase64Url(shared);
        if (decoded && RAP_YEARS.every((year) => decoded.winners[year])) {
          setGame(decoded);
          setShareView(true);
          setReady(true);
          return;
        }
      }
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (
          saved?.version === 1 &&
          saved?.game &&
          typeof saved.game.winners === 'object' &&
          Object.values(saved.game.winners).every((id) => typeof id === 'string' && songById.has(id))
        ) {
          setGame({
            ...EMPTY,
            ...saved.game,
            phase: saved.game.phase === 'result' ? 'rank' : saved.game.phase,
          });
        }
      } catch {
        // A malformed local save is ignored; the game can still be started fresh.
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || shareView) return;
    let timer;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, game }));
    } catch {
      timer = window.setTimeout(() => setToast('ذخیرهٔ مرورگر در دسترس نیست؛ این دور را در همین صفحه ادامه بده.'), 0);
    }
    return () => window.clearTimeout(timer);
  }, [game, ready, shareView]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  function startGame() {
    setShareView(false);
    setGame((old) => ({
      ...old,
      phase: 'year',
      name: cleanName(old.name) || cleanName(player?.name) || 'بازیکن',
    }));
    window.history.replaceState(null, '', window.location.pathname);
  }

  function chooseSong(songId) {
    setActiveSongId('');
    setGame((old) => {
      const nextWinners = { ...old.winners, [currentYear]: songId };
      const finished = RAP_YEARS.every((year) => nextWinners[year]);
      return {
        ...old,
        winners: nextWinners,
        phase: finished ? 'rank' : 'year',
        top3: finished ? old.top3 : ['', '', ''],
      };
    });
  }

  function setRank(index, value) {
    setGame((old) => {
      const top3 = [...old.top3];
      top3[index] = value;
      return { ...old, top3 };
    });
  }

  function allRanked() {
    return game.top3?.length === 3 && game.top3.every(Boolean) && new Set(game.top3).size === 3;
  }

  function finishRanking() {
    if (!allRanked()) return setToast('سه انتخاب متفاوت را برای جایگاه‌های اول تا سوم مشخص کن.');
    setShareView(false);
    setGame((old) => ({ ...old, phase: 'result' }));
  }

  function editPicks() {
    setShareView(false);
    setGame((old) => ({ ...old, phase: 'year', top3: ['', '', ''] }));
  }

  function resetGame() {
    const name = cleanName(game.name) || cleanName(player?.name) || '';
    setShareView(false);
    setGame({ ...EMPTY, name });
    window.history.replaceState(null, '', window.location.pathname);
  }

  function makeShareUrl() {
    const payload = {
      version: 1,
      name: cleanName(game.name) || 'بازیکن',
      winners: RAP_YEARS.map((year) => game.winners[year]),
      top3: game.top3,
    };
    const url = new URL(window.location.href);
    url.search = '?share=' + toBase64Url(payload);
    return url.toString();
  }

  async function shareResults() {
    try {
      const url = makeShareUrl();
      const text = cleanName(game.name) + ' سه آهنگ برتر رپ فارسی‌اش را انتخاب کرد.';
      if (navigator.share) await navigator.share({ title: 'انتخاب رپ سال فارسیدل', text, url });
      else {
        await navigator.clipboard.writeText(url);
        setToast('پیوند نتیجه کپی شد.');
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setToast('اشتراک‌گذاری انجام نشد؛ پیوند را کپی کن.');
    }
  }

  async function shareToInstagram() {
    try {
      const blob = await makeCardBlob(cleanName(game.name) || 'بازیکن', top3Songs);
      if (!blob) throw new Error('Could not create image');
      const file = new File([blob], 'farsidle-persian-rap-top-3.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'سه آهنگ برتر رپ فارسی من',
          text: cleanName(game.name) + ' — انتخاب رپ سال فارسیدل',
          files: [file],
        });
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(link.href);
      setToast('کارت ذخیره شد؛ آن را در اینستاگرام منتشر کن.');
    } catch (error) {
      if (error?.name !== 'AbortError') setToast('ساخت کارت اشتراک‌گذاری انجام نشد.');
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(makeShareUrl());
      setToast('پیوند نتیجه کپی شد.');
    } catch {
      setToast('مرورگر اجازهٔ کپی خودکار نداد.');
    }
  }

  const xShare = () => {
    const text = cleanName(game.name) + ' سه آهنگ برتر رپ فارسی‌اش را انتخاب کرد.';
    window.open(
      'https://twitter.com/intent/tweet?' +
        new URLSearchParams({ text, url: makeShareUrl() }).toString(),
      '_blank',
      'noopener,noreferrer',
    );
  };

  return (
    <Shell>
      <div className="music-screen" dir="rtl">
        <header className="music-hero">
          <div className="music-hero-copy">
            <span className="music-kicker">FARSIDLE / MUSIC</span>
            <h1>انتخاب رپ سال</h1>
            <p>از سالی به سال دیگر برو؛ برنده‌های تو، تاریخ موسیقی رپ فارسی را می‌سازند.</p>
            <div className="music-tags">
              <span>۲۰۰۴ تا ۲۰۲۶</span>
              <span>یک انتخاب در هر سال</span>
              <span>فهرست نهایی سه‌تایی</span>
            </div>
          </div>
          <div className="music-hero-record" aria-hidden="true">
            <span>♫</span>
            <i />
          </div>
        </header>

        {game.phase === 'intro' && (
          <section className="music-panel music-intro-panel">
            <div className="music-section-heading">
              <span className="music-step">پیش از شروع</span>
              <h2>یک سفر در رپ فارسی</h2>
              <p>در هر سال از میان ده نامزد، یک آهنگ را به‌عنوان انتخاب آن سال نگه دار.</p>
            </div>
            <div className="music-roots-note">
              <strong>یادداشت ریشه‌ها</strong>
              <p>
                ریشه‌های هیپ‌هاپ فارسی به پیش از ۲۰۰۴ می‌رسد. این بازی از ۲۰۰۴ آغاز می‌شود؛
                زمانی که صحنهٔ زیرزمینی داخل ایران داشت شکل می‌گرفت و قطعه‌هایی مثل «Tiripe Ma»
                شنونده‌های بیشتری پیدا کردند.
              </p>
              <a href="https://openaccess.city.ac.uk/id/eprint/4769/1/Migrating%20Musics%20Author%20Final%20Version%20Nooshin.pdf" target="_blank" rel="noreferrer">
                دربارهٔ تاریخ آغاز رپ فارسی ↗
              </a>
            </div>
            <label className="music-name-field">
              <span>نامی که در نتیجه دیده می‌شود</span>
              <input
                value={game.name || player?.name || ''}
                maxLength={24}
                onChange={(event) => setGame((old) => ({ ...old, name: event.target.value }))}
                placeholder="نام شما"
                autoComplete="nickname"
              />
            </label>
            <details className="music-sources">
              <summary>دربارهٔ فهرست آهنگ‌ها</summary>
              <p>
                این ده‌تایی‌ها نامزدهای آغازین و سردبیری‌اند، نه رتبه‌بندی قطعی همهٔ پلتفرم‌ها.
                آرشیو شنیده‌شدن آهنگ‌های قدیمی کامل نیست؛ فهرست‌های موجود بیشتر به RadioJavan و
                سرویس‌های پخش امروزی تکیه دارند.
              </p>
              <div>
                <a href="https://farsichart.com/persian-rap-songs-1380s" target="_blank" rel="noreferrer">آرشیو رپ فارسی دههٔ ۱۳۸۰ ↗</a>
                <a href="https://farsichart.com/about" target="_blank" rel="noreferrer">روش رتبه‌بندی فارسی‌چارت ↗</a>
              </div>
            </details>
            <button className="button music-primary" onClick={startGame} disabled={!ready}>
              شروع از ۲۰۰۴ <span aria-hidden="true">←</span>
            </button>
          </section>
        )}

        {game.phase === 'year' && currentYear && (
          <section className="music-panel">
            <div className="music-round-heading">
              <div>
                <span className="music-step">انتخاب سال {RAP_YEARS[Math.max(0, currentIndex)]}</span>
                <h2 dir="ltr">{currentYear}</h2>
                <p>از این سال یک آهنگ را برای فهرست نهایی‌ات انتخاب کن.</p>
              </div>
              <div className="music-progress-count">
                <strong dir="ltr">{String(Math.max(currentIndex, 0) + 1).padStart(2, '0')}</strong>
                <span>از {RAP_YEARS.length} سال</span>
              </div>
            </div>
            <div className="music-progress-track" aria-label="پیشرفت انتخاب سالانه">
              <i style={{ width: ((Math.max(currentIndex, 0) + 1) / RAP_YEARS.length) * 100 + '%' }} />
            </div>
            <div className="music-shortlist-note">
              نامزدهای هر سال از یک فهرست انتخابی آمده‌اند. برای شنیدن، روی تصویر آهنگ بزن و پیش‌نمایش ۳۰ ثانیه‌ای را همین‌جا پخش کن.
              {loadingPreviews && <span className="music-loading-label"> در حال آماده‌سازی پیش‌نمایش‌ها…</span>}
            </div>
            <div className="music-song-grid">
              {currentSongs.map((song, index) => {
                const matches = musicPreviews[song.id]?.matches || [];
                const selectedSourceIndex = Math.min(alternateSources[song.id] || 0, matches.length - 1);
                const source = matches[selectedSourceIndex];
                const isPlaying = activeSongId === song.id && source;
                const hue = (song.year * 19 + index * 37) % 360;

                return (
                  <article className="music-song-card" key={song.id}>
                    <div className="music-song-number" dir="ltr">{String(index + 1).padStart(2, '0')}</div>
                    <div className="music-song-cover" style={{ '--cover-hue': hue }}>
                      {source?.thumbnail ? (
                        <Image
                          src={source.thumbnail}
                          alt={'Cover image for ' + song.title}
                          width={92}
                          height={92}
                          unoptimized
                        />
                      ) : (
                        <div className="music-cover-fallback" aria-label={'Artwork placeholder for ' + song.title}>
                          <span>♫</span>
                          <small>{song.title}</small>
                        </div>
                      )}
                      <button
                        className="music-cover-play"
                        type="button"
                        onClick={() => source && setActiveSongId(song.id)}
                        disabled={!source}
                        aria-label={source ? 'Play a 30 second preview of ' + song.title : 'Preview unavailable for ' + song.title}
                      >
                        <span aria-hidden="true">{source ? '▶' : '…'}</span>
                        <small>{source ? '۳۰ ثانیه پخش' : loadingPreviews ? 'در حال بارگذاری' : 'پیش‌نمایش موجود نیست'}</small>
                      </button>
                    </div>
                    <div className="music-song-copy" dir="ltr">
                      <h3>{song.title}</h3>
                      <p>{song.artist}</p>
                      <span>{song.year === 2026 ? '2026 · ongoing' : song.year}</span>
                    </div>
                    {source && isPlaying && (
                      <div className="music-inline-player">
                        <iframe
                          key={source.videoId}
                          src={'https://www.youtube-nocookie.com/embed/' + source.videoId + '?autoplay=1&playsinline=1&rel=0&start=0&end=30'}
                          title={'30 second preview: ' + song.title + ' by ' + song.artist}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                        <div className="music-inline-player-caption" dir="rtl">
                          <span>پیش‌نمایش از YouTube · {source.title}</span>
                          <button type="button" onClick={() => setActiveSongId('')}>بستن پخش</button>
                        </div>
                      </div>
                    )}
                    {matches.length > 1 && (
                      <label className="music-source-choice" dir="ltr">
                        <span>Video source</span>
                        <select
                          value={selectedSourceIndex}
                          onChange={(event) => setAlternateSources((old) => ({ ...old, [song.id]: Number(event.target.value) }))}
                          aria-label={'Choose a video preview for ' + song.title}
                        >
                          {matches.map((match, matchIndex) => (
                            <option key={match.videoId} value={matchIndex}>{match.title}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="music-song-links" dir="ltr">
                      <a href={youtubeSearch(song)} target="_blank" rel="noreferrer" aria-label={'Search ' + song.title + ' on YouTube'}>YouTube search ↗</a>
                      <a href={soundcloudSearch(song)} target="_blank" rel="noreferrer" aria-label={'Search ' + song.title + ' on SoundCloud'}>SoundCloud ↗</a>
                    </div>
                    <button className="music-pick-button" onClick={() => chooseSong(song.id)}>
                      انتخاب این آهنگ
                    </button>
                  </article>
                );
              })}
            </div>
            <div className="music-round-footer">
              <span>{completeCount} سال انتخاب شده</span>
              <button className="music-text-button" onClick={resetGame}>شروع دوباره</button>
            </div>
          </section>
        )}

        {game.phase === 'rank' && (
          <section className="music-panel">
            <div className="music-section-heading">
              <span className="music-step">انتخاب نهایی</span>
              <h2>سه آهنگ برتر همهٔ سال‌ها</h2>
              <p>از میان برنده‌هایی که انتخاب کردی، جایگاه اول تا سوم را مشخص کن.</p>
            </div>
            <div className="music-rank-list">
              {['اول', 'دوم', 'سوم'].map((rank, index) => (
                <label className="music-rank-row" key={rank}>
                  <span className="music-rank-number">0{index + 1}</span>
                  <span className="music-rank-label">جایگاه {rank}</span>
                  <select value={game.top3[index] || ''} onChange={(event) => setRank(index, event.target.value)}>
                    <option value="">انتخاب آهنگ</option>
                    {winners.map((song) => (
                      <option key={song.id} value={song.id} disabled={game.top3.some((id, i) => i !== index && id === song.id)}>
                        {song.title} — {song.artist} ({song.year})
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {top3Songs.length > 0 && (
              <div className="music-rank-preview">
                {top3Songs.map((song, index) => (
                  <div key={song.id}><b>0{index + 1}</b><span dir="ltr">{song.title}<small>{song.artist} · {song.year}</small></span></div>
                ))}
              </div>
            )}
            <div className="music-rank-actions">
              <button className="button music-primary" onClick={finishRanking} disabled={!allRanked()}>ثبت سه انتخاب</button>
              <button className="music-text-button" onClick={editPicks}>بازبینی انتخاب‌های سالانه</button>
            </div>
          </section>
        )}

        {game.phase === 'result' && (
          <section className="music-panel music-result-panel">
            <div className="music-result-heading">
              <span className="music-step">نتیجهٔ انتخاب تو</span>
              <h2>رپ فارسی؛ به انتخاب {game.name || 'تو'}</h2>
              {shareView && <p>این نتیجه با تو به اشتراک گذاشته شده است.</p>}
            </div>
            <div className="music-podium">
              {top3Songs.map((song, index) => (
                <article className={'music-podium-card rank-' + (index + 1)} key={song.id}>
                  <span className="music-podium-rank">{['اول', 'دوم', 'سوم'][index]}</span>
                  <strong dir="ltr">{song.title}</strong>
                  <span dir="ltr">{song.artist}</span>
                  <small dir="ltr">{song.year}</small>
                </article>
              ))}
            </div>
            <div className="music-result-actions">
              {!shareView && <button className="button music-primary" onClick={shareResults}>اشتراک‌گذاری نتیجه</button>}
              {!shareView && <button className="button music-secondary" onClick={xShare}>انتشار در X</button>}
              {!shareView && <button className="button music-secondary" onClick={shareToInstagram}>اشتراک با Instagram</button>}
              {!shareView && <button className="music-text-button" onClick={copyShareLink}>کپی پیوند نتیجه</button>}
              {shareView && <button className="button music-primary" onClick={resetGame}>ساخت انتخاب خودم</button>}
              {!shareView && <button className="music-text-button" onClick={editPicks}>ویرایش انتخاب‌ها</button>}
            </div>
            <div className="music-winners-heading">
              <h3>برندگان سالانه</h3>
              <span>{winners.length} انتخاب</span>
            </div>
            <div className="music-winners-grid">
              {RAP_YEARS.map((year) => {
                const song = songById.get(game.winners?.[year]);
                if (!song) return null;
                return <div className="music-winner-row" key={year}><b dir="ltr">{year}</b><span dir="ltr">{song.title}<small>{song.artist}</small></span></div>;
              })}
            </div>
          </section>
        )}

        <details className="music-sources music-sources-footer">
          <summary>منابع و روش انتخاب نامزدها</summary>
          <p>
            سال‌های آغازین رپ فارسی عمدتاً به شکل زیرزمینی و خارج از آرشیوهای پخش امروز منتشر شدند؛
            بنابراین این نسخه نامزدهای منتخب را برای رأی‌گیری کنار هم می‌گذارد و ادعای رتبه‌بندی تاریخی قطعی ندارد.
          </p>
          <div>
            <a href="https://openaccess.city.ac.uk/id/eprint/4769/1/Migrating%20Musics%20Author%20Final%20Version%20Nooshin.pdf" target="_blank" rel="noreferrer">پژوهش دربارهٔ موسیقی مهاجر و رپ ایرانی ↗</a>
            <a href="https://farsichart.com/persian-rap-songs-1380s" target="_blank" rel="noreferrer">فارسی‌چارت: رپ دههٔ ۱۳۸۰ ↗</a>
            <a href="https://farsichart.com/about" target="_blank" rel="noreferrer">روش شمارش پخش‌ها ↗</a>
          </div>
        </details>
        <div className="music-back-link"><Link href="/">بازگشت به خانه</Link></div>
      </div>
      {toast && <div className="music-toast" role="status">{toast}</div>}
    </Shell>
  );
}
