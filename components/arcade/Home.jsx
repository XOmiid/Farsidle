'use client';

import Link from 'next/link';
import Shell from './Shell';
import Wordmark from './Wordmark';
import { Icon } from './Art';
import { useArcade, useCountdown } from './Provider';
import { fa, countdown } from '@/lib/classic/rules.mjs';

const GAMES = [
  {
    href: '/galactic',
    title: 'کهکشانی',
    summary: 'تیمت را بساز و با دوستانت رقابت کن',
    icon: 'football',
  },
  {
    href: '/name-family',
    title: 'اسم‌وفامیل',
    summary: 'بازی چندنفره با حروف فارسی',
    icon: 'list',
  },
  {
    href: '/music',
    title: 'موسیقی',
    summary: 'بهترین آهنگ‌های رپ فارسی را انتخاب کن',
    icon: 'music',
  },
];

function DailyStatus() {
  const { player, day } = useArcade();
  const timer = useCountdown();
  const completed = new Set(
    player?.results
      ?.filter((result) => result.date === day && result.game !== 'crossword')
      .map((result) => result.game),
  ).size;

  return (
    <div className="home-daily">
      <span>
        <Icon name="clock" size={15} />
        چالش بعدی تا <bdi>{timer === null ? '—' : countdown(timer)}</bdi>
      </span>
      <Link href="/classic">
        بازی‌های امروز <bdi>{fa(completed)} / ۶</bdi>
      </Link>
    </div>
  );
}

export default function Home() {
  return (
    <Shell>
      <div className="arcade-home">
        <section className="home-hero">
          <div className="home-hero-art" aria-hidden="true">
            <span className="home-hero-colors">
              <i />
              <i />
              <i />
            </span>
          </div>
          <Wordmark className="home-wordmark" />
          <h1>خانه بازی های کلمه ای فارسی</h1>
          <p>بازی‌های روزانه، رقابت با دوستان و موسیقی فارسی</p>
        </section>

        <section aria-labelledby="home-games-heading">
          <h2 id="home-games-heading" className="home-section-title">
            بازی‌ها
          </h2>
          <div className="home-game-grid">
            <Link className="home-game home-game-classic" href="/classic">
              <div>
                <h3>فارسیدل کلاسیک</h3>
                <p>بازی‌های روزانه؛ از کلمه و جدول تا رنگ و جغرافیا</p>
              </div>
              <div className="home-letter-tiles" aria-hidden="true">
                <span>ف</span>
                <span>ا</span>
                <span>ر</span>
                <span>س</span>
              </div>
              <span className="home-classic-action">
                انتخاب بازی <Icon name="arrow" size={16} />
              </span>
            </Link>
            {GAMES.map(({ href, title, summary, icon }) => (
              <Link className="home-game" href={href} key={href}>
                <span className="home-game-icon">
                  <Icon name={icon} size={22} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                </div>
                <Icon className="home-game-arrow" name="arrow" size={19} />
              </Link>
            ))}
          </div>
        </section>
        <DailyStatus />
      </div>
    </Shell>
  );
}
