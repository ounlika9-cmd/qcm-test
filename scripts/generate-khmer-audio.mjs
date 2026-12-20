import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverAudioDir = path.resolve(__dirname, '../server/audio');
const publicAudioDir = path.resolve(__dirname, '../public/audio');
fs.mkdirSync(serverAudioDir, { recursive: true });
fs.mkdirSync(path.join(serverAudioDir, 'custom'), { recursive: true });
fs.mkdirSync(publicAudioDir, { recursive: true });

const clips = [
  {
    filename: 'default-correct-female.mp3',
    text: 'ត្រឹមត្រូវ!',
    voice: 'km-KH-SreymomNeural',
    rate: '-5%',
    pitch: '+2%',
  },
  {
    filename: 'default-wrong-female.mp3',
    text: 'ខុសហើយ!',
    voice: 'km-KH-SreymomNeural',
    rate: '-5%',
    pitch: 'default',
  },
  {
    filename: 'default-correct-male.mp3',
    text: 'ត្រឹមត្រូវ!',
    voice: 'km-KH-PisethNeural',
    rate: '-5%',
    pitch: '+2%',
  },
  {
    filename: 'default-wrong-male.mp3',
    text: 'ខុសហើយ!',
    voice: 'km-KH-PisethNeural',
    rate: '-5%',
    pitch: 'default',
  },
  {
    filename: 'streak5-female.mp3',
    text: 'អស្ចារ្យណាស់! ធ្វើបានល្អ ជាប់គ្នា ប្រាំដង!',
    voice: 'km-KH-SreymomNeural',
    rate: '-7%',
    pitch: '+2%',
  },
  {
    filename: 'streak5-male.mp3',
    text: 'អស្ចារ្យណាស់! ធ្វើបានល្អ ជាប់គ្នា ប្រាំដង!',
    voice: 'km-KH-PisethNeural',
    rate: '-7%',
    pitch: '+2%',
  },
  {
    filename: 'result-encourage-female.mp3',
    text: 'លទ្ធផលរបស់អ្នក នៅក្រោម ហុកសិប ភាគរយ។ សូមកុំអស់សង្ឃឹម ត្រូវប្រឹងប្រែងសិក្សា និងហ្វឹកហាត់បន្ថែមទៀត ដើម្បីទទួលបានជោគជ័យ នៅលើកក្រោយ!',
    voice: 'km-KH-SreymomNeural',
    rate: '-8%',
    pitch: 'default',
  },
  {
    filename: 'result-encourage-male.mp3',
    text: 'លទ្ធផលរបស់អ្នក នៅក្រោម ហុកសិប ភាគរយ។ សូមកុំអស់សង្ឃឹម ត្រូវប្រឹងប្រែងសិក្សា និងហ្វឹកហាត់បន្ថែមទៀត ដើម្បីទទួលបានជោគជ័យ នៅលើកក្រោយ!',
    voice: 'km-KH-PisethNeural',
    rate: '-8%',
    pitch: 'default',
  },
  {
    filename: 'result-praise-female.mp3',
    text: 'សូមអបអរសាទរ! លទ្ធផលរបស់អ្នក លើសពី ហុកសិប ភាគរយ ហើយ។ ពិតជាគួរឱ្យកោតសរសើរ និងត្រេកអរជាមួយនឹង សមិទ្ធផលដ៏ល្អ របស់អ្នកណាស់!',
    voice: 'km-KH-SreymomNeural',
    rate: '-8%',
    pitch: '+2%',
  },
  {
    filename: 'result-praise-male.mp3',
    text: 'សូមអបអរសាទរ! លទ្ធផលរបស់អ្នក លើសពី ហុកសិប ភាគរយ ហើយ។ ពិតជាគួរឱ្យកោតសរសើរ និងត្រេកអរជាមួយនឹង សមិទ្ធផលដ៏ល្អ របស់អ្នកណាស់!',
    voice: 'km-KH-PisethNeural',
    rate: '-8%',
    pitch: '+2%',
  },
  {
    filename: 'result-excellent-female.mp3',
    text: 'អស្ចារ្យបំផុត! សូមអបអរសាទរ និងត្រេកអរយ៉ាងខ្លាំង ជាមួយនឹង សមិទ្ធផលដ៏ឆ្នើម របស់អ្នក។ អ្នកធ្វើបានពូកែណាស់!',
    voice: 'km-KH-SreymomNeural',
    rate: '-8%',
    pitch: '+2%',
  },
  {
    filename: 'result-excellent-male.mp3',
    text: 'អស្ចារ្យបំផុត! សូមអបអរសាទរ និងត្រេកអរយ៉ាងខ្លាំង ជាមួយនឹង សមិទ្ធផលដ៏ឆ្នើម របស់អ្នក។ អ្នកធ្វើបានពូកែណាស់!',
    voice: 'km-KH-PisethNeural',
    rate: '-8%',
    pitch: '+2%',
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function generateWithEdgeTTS(clip) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 30000 });
  try {
    await tts.setMetadata(clip.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(clip.text, {
      rate: clip.rate || '-6%',
      pitch: clip.pitch || 'default',
      volume: '+15%',
    });
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    if (buf.length < 1500) {
      throw new Error(`Audio buffer too small (${buf.length} bytes)`);
    }
    fs.writeFileSync(path.join(serverAudioDir, clip.filename), buf);
    fs.writeFileSync(path.join(publicAudioDir, clip.filename), buf);
    return buf.length;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore
    }
  }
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
  fs.writeFileSync(path.join(serverAudioDir, clip.filename), buf);
  fs.writeFileSync(path.join(publicAudioDir, clip.filename), buf);
  return buf.length;
}

async function main() {
  for (const clip of clips) {
    let done = false;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const size = await generateWithEdgeTTS(clip);
        console.log(
          `[Edge HD 96kbps] ${clip.filename} (${size} bytes) using ${clip.voice} (attempt ${attempt})`
        );
        done = true;
        break;
      } catch (err) {
        console.warn(
          `[Attempt ${attempt} failed for ${clip.filename}]: ${err.message}`
        );
        await sleep(900 * attempt);
      }
    }
    if (!done) {
      console.warn(`[Fallback] Using Google TTS for ${clip.filename}`);
      const size = await generateWithGoogleTTS(clip);
      console.log(`[Google Khmer TTS] ${clip.filename} (${size} bytes)`);
    }
    await sleep(600);
  }
  console.log('Done generating HD Khmer audio files!');
}

main().catch((err) => {
  console.error('Failed to generate audio:', err);
  process.exit(1);
});
