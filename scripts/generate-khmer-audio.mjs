import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const audioDir = path.resolve(__dirname, '../server/audio');
fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(path.join(audioDir, 'custom'), { recursive: true });

const clips = [
  {
    filename: 'default-correct-female.mp3',
    text: 'ត្រឹមត្រូវ',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'default-wrong-female.mp3',
    text: 'ខុសហើយ',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'default-correct-male.mp3',
    text: 'ត្រឹមត្រូវ',
    voice: 'km-KH-PisethNeural',
  },
  {
    filename: 'default-wrong-male.mp3',
    text: 'ខុសហើយ',
    voice: 'km-KH-PisethNeural',
  },
];

async function generateWithEdgeTTS(clip) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(clip.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const outPath = path.join(audioDir, clip.filename);
  const { audioStream } = tts.toStream(clip.text);
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const buf = Buffer.concat(chunks);
  if (buf.length < 500) {
    throw new Error(`Audio buffer too small (${buf.length} bytes)`);
  }
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

async function generateWithGoogleTTS(clip) {
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=km&q=${encodeURIComponent(clip.text)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`Google TTS HTTP ${res.status}`);
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  if (buf.length < 500) {
    throw new Error(`Google TTS buffer too small (${buf.length} bytes)`);
  }
  const outPath = path.join(audioDir, clip.filename);
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

async function main() {
  for (const clip of clips) {
    try {
      const size = await generateWithEdgeTTS(clip);
      console.log(`[Edge Neural TTS] Generated ${clip.filename} (${size} bytes) using ${clip.voice}`);
    } catch (err) {
      console.warn(`[Edge TTS failed for ${clip.filename}]: ${err.message}. Falling back to Google Khmer TTS...`);
      const size = await generateWithGoogleTTS(clip);
      console.log(`[Google Khmer TTS] Generated ${clip.filename} (${size} bytes)`);
    }
  }
  console.log('Done generating Khmer audio files!');
}

main().catch((err) => {
  console.error('Failed to generate audio:', err);
  process.exit(1);
});
