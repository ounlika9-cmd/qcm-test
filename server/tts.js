import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const MAX_CACHE_ENTRIES = 150;
const ttsCache = new Map();

const VOICE_MAP = {
  female: 'km-KH-SreymomNeural',
  male: 'km-KH-PisethNeural',
};

function getCachedAudio(key) {
  if (!ttsCache.has(key)) return null;
  const val = ttsCache.get(key);
  ttsCache.delete(key);
  ttsCache.set(key, val);
  return val;
}

function setCachedAudio(key, buffer) {
  if (ttsCache.has(key)) ttsCache.delete(key);
  ttsCache.set(key, buffer);
  while (ttsCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    ttsCache.delete(oldestKey);
  }
}

export function normalizeSpeechText(rawText) {
  return String(rawText || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1500);
}

async function synthesizeWithEdgeOnce(text, voiceName) {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, {
      rate: '-6%',
      pitch: '+0Hz',
      volume: '+15%',
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    if (!buf || buf.length < 128) {
      throw new Error('Empty Edge TTS audio output');
    }
    return buf;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

async function synthesizeWithEdge(text, voiceGender) {
  const voiceName = VOICE_MAP[voiceGender] || VOICE_MAP.female;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await synthesizeWithEdgeOnce(text, voiceName);
    } catch (err) {
      lastError = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 150 * attempt));
      }
    }
  }
  throw lastError;
}

function splitTextForGoogle(text, maxLen = 160) {
  if (text.length <= maxLen) return [text];
  const parts = [];
  let remaining = text;
  while (remaining.length > maxLen) {
    const slice = remaining.slice(0, maxLen);
    let splitIdx = Math.max(
      slice.lastIndexOf('។'),
      slice.lastIndexOf('!'),
      slice.lastIndexOf('?'),
      slice.lastIndexOf(','),
      slice.lastIndexOf(' ')
    );
    if (splitIdx < 40) {
      splitIdx = maxLen;
    } else {
      splitIdx += 1;
    }
    parts.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) parts.push(remaining);
  return parts.filter(Boolean);
}

async function synthesizeWithGoogleFallback(text) {
  const chunks = splitTextForGoogle(text, 160);
  const buffers = [];
  for (const part of chunks) {
    const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=km&q=${encodeURIComponent(part)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    if (!res.ok) {
      throw new Error(`Google TTS HTTP ${res.status}`);
    }
    const arr = await res.arrayBuffer();
    buffers.push(Buffer.from(arr));
  }
  return Buffer.concat(buffers);
}

/**
 * Synthesize Khmer speech as MP3 buffer using Edge Neural TTS with LRU caching
 * and chunked Google Khmer TTS fallback.
 */
export async function synthesizeKhmerSpeech(rawText, voiceGender = 'female') {
  const text = normalizeSpeechText(rawText);
  if (!text) {
    throw new Error('Speech text is required');
  }
  const normalizedVoice = voiceGender === 'male' ? 'male' : 'female';
  const cacheKey = `${normalizedVoice}:${text}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) return cached;

  let buffer;
  try {
    buffer = await synthesizeWithEdge(text, normalizedVoice);
  } catch (edgeErr) {
    console.warn('[TTS] Edge TTS failed, falling back to Google TTS:', edgeErr?.message || edgeErr);
    buffer = await synthesizeWithGoogleFallback(text);
  }

  setCachedAudio(cacheKey, buffer);
  return buffer;
}
