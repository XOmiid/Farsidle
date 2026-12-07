import { RAP_BY_YEAR } from '@/data/music/rap-catalog';

const VIDEO_SEARCH_HOSTS = [
  'https://invidious.nerdvpn.de',
  'https://invidious.tiekoetter.com',
  'https://yt.chocolatemoo53.com',
  'https://inv.nadeko.net',
];

const stopWords = new Set([
  'official', 'audio', 'video', 'lyrics', 'lyric', 'music', 'persian', 'rap', 'ft', 'feat',
]);

function normalize(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokens(value) {
  return normalize(value)
    .split(/\s+/)
    .filter((token) => token.length > 1 && !stopWords.has(token));
}

function overlapScore(needles, haystack) {
  if (!needles.length) return 0;
  const text = normalize(haystack);
  return needles.filter((token) => text.includes(token)).length / needles.length;
}

function rateVideo(video, song) {
  const titleScore = overlapScore(tokens(song.title), video.title);
  const artistScore = overlapScore(tokens(song.artist), `${video.author} ${video.title}`);
  const relevance = titleScore * 0.7 + artistScore * 0.3;
  return { relevance, titleScore, artistScore };
}

function toMatch(video, song) {
  if (!video || video.type !== 'video' || !/^[\w-]{11}$/.test(video.videoId || '')) return null;
  const score = rateVideo(video, song);
  if (score.titleScore < 0.34 && score.artistScore < 0.34) return null;

  return {
    videoId: video.videoId,
    title: String(video.title || '').slice(0, 160),
    author: String(video.author || '').slice(0, 100),
    thumbnail: `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`,
    relevance: score.relevance,
    viewCount: Number(video.viewCount) || 0,
  };
}

async function searchVideos(song) {
  const query = `${song.artist} ${song.title} Persian rap audio`;

  for (const host of VIDEO_SEARCH_HOSTS) {
    try {
      const url = new URL('/api/v1/search', host);
      url.searchParams.set('q', query);
      url.searchParams.set('type', 'video');
      url.searchParams.set('sort', 'relevance');
      url.searchParams.set('region', 'IR');
      url.searchParams.set('page', '1');

      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 60 * 60 * 24 },
        signal: AbortSignal.timeout(2000),
      });
      if (!response.ok) continue;

      const results = await response.json();
      if (!Array.isArray(results)) continue;

      const candidates = results
        .map((video) => ({ video, match: toMatch(video, song) }))
        .filter(({ video }) => video?.type === 'video' && /^[\w-]{11}$/.test(video.videoId || ''));
      const accepted = candidates.filter(({ match }) => match);
      const matches = (accepted.length ? accepted : candidates.map(({ video }) => ({ match: {
        videoId: video.videoId,
        title: String(video.title || '').slice(0, 160),
        author: String(video.author || '').slice(0, 100),
        thumbnail: `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`,
        relevance: 0,
        viewCount: Number(video.viewCount) || 0,
      } })))
        .map(({ match }) => match)
        .sort((a, b) => {
          const scoreDifference = b.relevance - a.relevance;
          if (Math.abs(scoreDifference) > 0.06) return scoreDifference;
          return b.viewCount - a.viewCount;
        })
        .slice(0, 4)
        .map(({ videoId, title, author, thumbnail }) => ({ videoId, title, author, thumbnail }));

      return { matches, unavailable: false };
    } catch {
      // Try the next instance when a public search service is unavailable.
    }
  }

  return { matches: [], unavailable: true };
}

export async function GET(request) {
  const year = Number(new URL(request.url).searchParams.get('year'));
  const songs = RAP_BY_YEAR[year];
  if (!songs) return Response.json({ error: 'Invalid year' }, { status: 400 });

  const previews = await Promise.all(
    songs.map(async (song) => [song.id, await searchVideos(song)]),
  );

  return Response.json({ year, previews: Object.fromEntries(previews) });
}
