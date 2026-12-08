import Songdle from '@/components/music/Songdle';
import {
  RAP_HIT_NAMES,
  SONGDLE_CANDIDATES,
  SONGDLE_RECORDINGS,
} from '@/data/music/songdle-catalog.mjs';
import { RAP_SONGS } from '@/data/music/rap-catalog';
import { normalizeSongQuery } from '@/lib/music/songdle.mjs';
import { RAP_AUDIO } from '@/data/music/rap-audio';

export const metadata = {
  title: 'حدس آهنگ فارسی',
  description: 'از چند لحظهٔ اول آهنگ، اسم آن را در سبک‌های رپ، پاپ و قدیمی حدس بزن.',
};

const rap = RAP_SONGS.filter(({ id }) => RAP_AUDIO[id] || RAP_HIT_NAMES[id]).map((song) => {
  const hit = RAP_HIT_NAMES[song.id];
  const audio = RAP_AUDIO[song.id];
  return {
    id: song.id,
    title: hit?.[0] ?? song.title,
    artist: hit?.[1] ?? song.artist,
    genre: 'rap',
    ...(hit && { aliases: [song.title, song.artist] }),
    ...(audio && { soundcloudUrl: 'https://soundcloud.com/tracks/' + audio.trackId }),
  };
});

const tracks = new Map();
for (const song of [...SONGDLE_RECORDINGS, ...SONGDLE_CANDIDATES, ...rap]) {
  const key =
    song.genre +
    ':' +
    normalizeSongQuery(song.aliases?.[0] ?? song.title) +
    ':' +
    normalizeSongQuery(song.aliases?.[1] ?? song.artist);
  if (!tracks.has(key)) tracks.set(key, song);
}

export default function Page() {
  return <Songdle catalog={[...tracks.values()]} />;
}
