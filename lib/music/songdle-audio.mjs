import { CLIP_SECONDS } from './songdle.mjs';

export async function loadSongAudio(context, url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Audio unavailable');
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  if (buffer.duration + 1 / buffer.sampleRate < CLIP_SECONDS.at(-1)) {
    throw new Error('The preview is shorter than 30 seconds');
  }
  return buffer;
}

export function playSongClip(context, buffer, seconds) {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  source.connect(gain).connect(context.destination);
  const start = context.currentTime + 0.02;
  const end = start + seconds;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(1, start + 0.003);
  gain.gain.setValueAtTime(1, end - 0.005);
  gain.gain.linearRampToValueAtTime(0, end);
  source.start(start, 0, seconds);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  return source;
}
