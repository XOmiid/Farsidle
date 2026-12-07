'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import RapYearRound from './RapYearRound';
import Shell from '@/components/arcade/Shell';
import { useArcade } from '@/components/arcade/Provider';
import { RAP_BY_YEAR, RAP_YEARS, RAP_SONGS, RAP_CHART_DATE } from '@/data/music/rap-catalog';

const STORAGE_KEY = 'farsidle:music:persian-rap:v1';
const FIRST_YEAR = RAP_YEARS[0];
const EMPTY = { phase: 'intro', name: '', startYear: FIRST_YEAR, winners: {}, top3: [] };
const rankLabels = ['اول', 'دوم', 'سوم'];

function yearsFrom(year) {
  return RAP_YEARS.slice(Math.max(0, RAP_YEARS.indexOf(year)));
}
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
    if (![1, 2].includes(parsed.version) || !Array.isArray(parsed.winners) || !Array.isArray(parsed.top3))
      return null;
    const runYears = yearsFrom(parsed.version === 2 ? parsed.startYear : FIRST_YEAR);
    const winners = Object.fromEntries(
      parsed.winners
        .filter((id) => typeof id === 'string' && songById.has(id))
        .map((id) => [songById.get(id).year, id]),
    );
    const rankCount = Math.min(3, runYears.length);
    const top3 = parsed.top3;
    if (!runYears.every((year) => winners[year]) ||
        top3.length !== rankCount ||
        new Set(top3).size !== rankCount ||
        !top3.every((id) => runYears.some((year) => winners[year] === id))) return null;
    return {
      phase: 'result',
      name: cleanName(parsed.name),
      startYear: runYears[0],
      winners,
      top3,
      shared: true,
    };
  } catch {
    return null;
  }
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
  ctx.fillText('My Persian rap top ' + top3.length, 94, 275);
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
  const [chosenYear, setChosenYear] = useState(FIRST_YEAR);
  const [reviewYear, setReviewYear] = useState(null);
  const runYears = useMemo(() => yearsFrom(game.startYear), [game.startYear]);
  const winners = useMemo(
    () => winnerList(game.winners).filter((song) => runYears.includes(song.year)),
    [game.winners, runYears],
  );
  const currentIndex = runYears.findIndex((year) => (reviewYear ? year === reviewYear : !game.winners?.[year]));
  const currentYear = runYears[currentIndex];
  const rankCount = Math.min(3, runYears.length);
  const rankedSongs = (game.top3 || []).map((id) => songById.get(id)).filter(Boolean);
  const shareText = cleanName(game.name) + ' انتخاب‌هایش از رپ فارسی را ثبت کرد.';
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      const shared = query.get('share');
      if (shared) {
        const decoded = fromBase64Url(shared);
        if (decoded) {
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
          saved.game.winners &&
          typeof saved.game.winners === 'object' &&
          Object.values(saved.game.winners).every((id) => typeof id === 'string' && songById.has(id))
        ) {
          setGame({
            ...EMPTY,
            ...saved.game,
            startYear: yearsFrom(saved.game.startYear)[0],
            phase: (saved.game.phase === 'result' && yearsFrom(saved.game.startYear).length > 1) || (saved.game.phase === 'year' && yearsFrom(saved.game.startYear).every((year) => saved.game.winners[year]))
              ? 'rank'
              : saved.game.phase,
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

  function startGame(year) {
    if (!ready) return;
    setShareView(false);
    setGame((old) => ({
      ...EMPTY,
      phase: 'year',
      startYear: year,
      name: cleanName(old.name) || cleanName(player?.name) || 'بازیکن',
    }));
    window.history.replaceState(null, '', window.location.pathname);
  }

  function chooseSong(songId) {
    setReviewYear(null);
    setGame((old) => {
      const nextWinners = { ...old.winners, [currentYear]: songId };
      const finished = runYears.every((year) => nextWinners[year]);
      return {
        ...old,
        winners: nextWinners,
        phase: finished ? (rankCount === 1 ? 'result' : 'rank') : 'year',
        top3: finished && rankCount === 1 ? [songId] : Array(rankCount).fill(''),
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
    return game.top3?.length === rankCount && game.top3.every((id) => winners.some((song) => song.id === id)) && new Set(game.top3).size === rankCount;
  }

  function finishRanking() {
    if (!allRanked()) return setToast('برای هر جایگاه یک آهنگ متفاوت انتخاب کن.');
    setShareView(false);
    setGame((old) => ({ ...old, phase: 'result' }));
  }

  function editPicks() {
    setShareView(false);
    setReviewYear(runYears.at(-1));
    setGame((old) => ({ ...old, phase: 'year', top3: Array(rankCount).fill('') }));
  }

  function resetGame() {
    const name = cleanName(game.name) || cleanName(player?.name) || '';
    setShareView(false);
    setReviewYear(null);
    setChosenYear(FIRST_YEAR);
    setGame({ ...EMPTY, name });
    window.history.replaceState(null, '', window.location.pathname);
  }

  function makeShareUrl() {
    const payload = {
      version: 2,
      name: cleanName(game.name) || 'بازیکن',
      startYear: game.startYear,
      winners: runYears.map((year) => game.winners[year]),
      top3: game.top3,
    };
    const url = new URL(window.location.href);
    url.search = '?share=' + toBase64Url(payload);
    return url.toString();
  }

  async function shareResults() {
    try {
      const url = makeShareUrl();
      const text = shareText;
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
      const blob = await makeCardBlob(cleanName(game.name) || 'بازیکن', rankedSongs);
      if (!blob) throw new Error('Could not create image');
      const file = new File([blob], 'farsidle-persian-rap-top-3.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'انتخاب من از رپ فارسی',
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
    const text = shareText;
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
        {game.phase !== 'year' && <header className="music-hero">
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
        </header>}

        {game.phase === 'intro' && (
          <section className="music-panel music-intro-panel">
            <div className="music-section-heading">
              <span className="music-step">پیش از شروع</span>
              <h2>یک سفر در رپ فارسی</h2>
              <p>در هر سال پنج ثانیه از هر نامزد را بشنو و یک آهنگ را انتخاب کن.</p>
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
            <div className="music-start-options">
              <button className="button music-primary" onClick={() => startGame(FIRST_YEAR)} disabled={!ready}>
                شروع از ابتدا · <bdi>{FIRST_YEAR}</bdi>
              </button>
              <form onSubmit={(event) => { event.preventDefault(); startGame(chosenYear); }}>
                <label className="music-name-field">
                  <span>سال شروع</span>
                  <select value={chosenYear} onChange={(event) => setChosenYear(Number(event.target.value))}>
                    {RAP_YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
                <button type="submit" className="button music-secondary" disabled={!ready}>شروع از این سال</button>
              </form>
            </div>
          </section>
        )}

        {game.phase === 'year' && currentYear && (
          <RapYearRound
            key={currentYear}
            songs={RAP_BY_YEAR[currentYear]}
            year={currentYear}
            yearIndex={currentIndex}
            yearCount={runYears.length}
            onPick={chooseSong}
            onReset={resetGame}
          />
        )}

        {game.phase === 'rank' && (
          <section className="music-panel">
            <div className="music-section-heading">
              <span className="music-step">انتخاب نهایی</span>
              <h2>{rankCount === 3 ? 'سه آهنگ برتر سال‌های انتخابی' : 'برندگان سال‌های انتخابی'}</h2>
              <p>آهنگ‌ها را در جایگاه دلخواهت قرار بده.</p>
            </div>
            <div className="music-rank-list">
              {rankLabels.slice(0, rankCount).map((rank, index) => (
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
            {rankedSongs.length > 0 && (
              <div className="music-rank-preview">
                {rankedSongs.map((song, index) => (
                  <div key={song.id}><b>0{index + 1}</b><span dir="ltr">{song.title}<small>{song.artist} · {song.year}</small></span></div>
                ))}
              </div>
            )}
            <div className="music-rank-actions">
              <button className="button music-primary" onClick={finishRanking} disabled={!allRanked()}>ثبت نتیجه</button>
              <button className="music-text-button" onClick={editPicks}>بازبینی انتخاب آخرین سال</button>
            </div>
          </section>
        )}

        {game.phase === 'result' && (
          <section className="music-panel music-result-panel">
            <div className="music-result-heading">
              <span className="music-step">نتیجهٔ انتخاب تو</span>
              <h2>رپ فارسی؛ به انتخاب {game.name || 'تو'}</h2>
              <p dir="ltr">{runYears.length === 1 ? runYears[0] : runYears[0] + ' – ' + runYears.at(-1)}</p>
            </div>
            <div className="music-podium">
              {rankedSongs.map((song, index) => (
                <article className={'music-podium-card rank-' + (index + 1)} key={song.id}>
                  <span className="music-podium-rank">{rankLabels[index]}</span>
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
              <button className={shareView ? 'button music-primary' : 'music-text-button'} onClick={resetGame}>
                {shareView ? 'ساخت انتخاب خودم' : 'شروع دوباره'}
              </button>
              {!shareView && <button className="music-text-button" onClick={editPicks}>بازبینی انتخاب آخرین سال</button>}
            </div>
            <div className="music-winners-heading">
              <h3>برندگان سالانه</h3>
              <span>{winners.length} انتخاب</span>
            </div>
            <div className="music-winners-grid">
              {runYears.map((year) => {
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
            آهنگ‌ها بر اساس سال انتشار میلادی و تعداد بازدید ثبت‌شده در یوتیوب تا
            {' '}<bdi>{RAP_CHART_DATE}</bdi>{' '}مرتب شده‌اند. برای هر آهنگ، پربازدیدترین نسخهٔ پیدا‌شده با امکان پخش در سایت در نظر گرفته شده است.
            آمار پلتفرم‌های دیگر در این رتبه‌بندی وارد نشده است. فهرست سال‌های ۲۰۰۴ و ۲۰۰۵ کوتاه‌تر است چون آرشیو آن‌ها کامل نیست.
          </p>
          <div>
            <a href="https://openaccess.city.ac.uk/id/eprint/4769/1/Migrating%20Musics%20Author%20Final%20Version%20Nooshin.pdf" target="_blank" rel="noreferrer">پژوهش دربارهٔ موسیقی مهاجر و رپ ایرانی ↗</a>
            <a href="https://farsichart.com/persian-rap-songs-1380s" target="_blank" rel="noreferrer">فارسی‌چارت: رپ دههٔ ۱۳۸۰ ↗</a>
            <a href="https://www.farschart.com/top-tracks?period=lifetime&amp;platform=youtube&amp;genre=Hip-hop" target="_blank" rel="noreferrer">جدول بازدید رپ در یوتیوب ↗</a>
          </div>
        </details>
        <div className="music-back-link"><Link href="/">بازگشت به خانه</Link></div>
      </div>
      {toast && <div className="music-toast" role="status">{toast}</div>}
    </Shell>
  );
}
