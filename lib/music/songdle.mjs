export const CLIP_SECONDS = Object.freeze([0.1, 0.5, 2, 8, 15, 30]);

export const SONG_GENRES = Object.freeze([
  { id: 'rap', label: 'رپ', description: 'رپ و هیپ‌هاپ فارسی' },
  { id: 'pop', label: 'پاپ', description: 'پاپ معاصر فارسی' },
  { id: 'classic', label: 'قدیمی', description: 'آهنگ‌های قدیمی فارسی' },
]);

const MAX_ATTEMPTS = CLIP_SECONDS.length;

export function normalizeSongQuery(value) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}\u0640\u200c\u200d]/gu, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u06f0-\u06f9\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) % 16))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function indexSongs(songs) {
  return songs.map((song) => ({
    song,
    title: normalizeSongQuery(song.title),
    text: [song.title, song.artist, ...(song.aliases ?? [])].map(normalizeSongQuery).join(' '),
  }));
}

export function searchSongs(index, query, limit = 8) {
  const normalized = normalizeSongQuery(query);
  if (!normalized) return [];
  const terms = normalized.split(' ');
  const compact = normalized.replaceAll(' ', '');
  const rank = ({ title }) => (title === normalized ? 0 : title.startsWith(normalized) ? 1 : 2);
  return index
    .filter(
      ({ text }) =>
        terms.every((term) => text.includes(term)) || text.replaceAll(' ', '').includes(compact),
    )
    .sort((left, right) => rank(left) - rank(right))
    .slice(0, limit)
    .map(({ song }) => song);
}

export function roundStatus(answer, attempts) {
  if (attempts.length && attempts.at(-1) === answer) return 'won';
  return attempts.length >= MAX_ATTEMPTS ? 'lost' : 'playing';
}

export function addAttempt(round, guess, catalog) {
  if (roundStatus(round.answer, round.attempts) !== 'playing') return round;
  if (guess !== null && (!catalog.has(guess) || round.attempts.includes(guess))) return round;
  return { ...round, attempts: [...round.attempts, guess] };
}

export function restoreAttempts(saved, answer, catalog) {
  if (!Array.isArray(saved)) return [];
  let round = { answer, attempts: [] };
  for (const guess of saved.slice(0, MAX_ATTEMPTS)) {
    const next = addAttempt(round, guess, catalog);
    if (next === round) break;
    round = next;
  }
  return round.attempts;
}

export function dailySong(songs, day) {
  if (!songs.length) return undefined;
  const dayNumber = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  const offset = ((dayNumber % songs.length) + songs.length) % songs.length;
  return songs[offset];
}
