import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAttempt,
  CLIP_SECONDS,
  dailySong,
  indexSongs,
  restoreAttempts,
  roundStatus,
  searchSongs,
} from '../lib/music/songdle.mjs';

const songs = [
  { id: 'one', title: 'آغوش', artist: 'خوانندهٔ اول', aliases: ['Aghoosh'] },
  { id: 'two', title: 'کوچه‌های ۱۲', artist: 'خوانندهٔ دوم', aliases: ['Koocheh'] },
];
const catalog = new Map(songs.map((song) => [song.id, song]));

test('Songdle runs six cumulative previews from 0.1 to 30 seconds', () => {
  assert.deepEqual(CLIP_SECONDS, [0.1, 0.5, 2, 8, 15, 30]);
  let round = { answer: 'one', attempts: [] };
  for (let index = 0; index < 6; index++) {
    assert.equal(roundStatus(round.answer, round.attempts), 'playing');
    round = addAttempt(round, null, catalog);
  }
  assert.equal(roundStatus(round.answer, round.attempts), 'lost');
  assert.equal(addAttempt(round, 'one', catalog), round);
});

test('guesses require a catalog ID, stop on a win, and cannot repeat', () => {
  let round = { answer: 'one', attempts: [] };
  assert.equal(addAttempt(round, 'invented', catalog), round);
  round = addAttempt(round, 'two', catalog);
  assert.equal(addAttempt(round, 'two', catalog), round);
  round = addAttempt(round, 'one', catalog);
  assert.equal(roundStatus(round.answer, round.attempts), 'won');
  assert.deepEqual(restoreAttempts(['two', 'one', null], 'one', catalog), round.attempts);
});

test('search matches Persian and Arabic typing, aliases, titles, and artists', () => {
  const index = indexSongs(songs);
  assert.deepEqual(searchSongs(index, 'اغوش'), [songs[0]]);
  assert.deepEqual(searchSongs(index, 'Aghoosh اول'), [songs[0]]);
  assert.deepEqual(searchSongs(index, 'كوچه هاي 12'), [songs[1]]);
  assert.deepEqual(searchSongs(index, 'کوچه های ١٢'), [songs[1]]);
  assert.deepEqual(searchSongs(index, 'دوم'), [songs[1]]);
  assert.deepEqual(searchSongs(index, 'نام موجود نیست'), []);
});

test('the daily track is stable and rotates without an immediate repeat', () => {
  assert.equal(dailySong([], '2026-12-08'), undefined);
  assert.equal(dailySong(songs, '2026-12-08'), dailySong(songs, '2026-12-08'));
  assert.notEqual(dailySong(songs, '2026-12-08'), dailySong(songs, '2026-12-09'));
});
