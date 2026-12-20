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
  {
    filename: 'streak5-female.mp3',
    text: 'អស្ចារ្យណាស់! ធ្វើបានល្អជាប់គ្នាប្រាំដង!',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'streak5-male.mp3',
    text: 'អស្ចារ្យណាស់! ធ្វើបានល្អជាប់គ្នាប្រាំដង!',
    voice: 'km-KH-PisethNeural',
  },
  {
    filename: 'result-encourage-female.mp3',
    text: 'លទ្ធផលរបស់អ្នកនៅក្រោមហុកសិបភាគរយ។ សូមកុំអស់សង្ឃឹម ត្រូវប្រឹងប្រែងសិក្សា និងហ្វឹកហាត់បន្ថែមទៀត ដើម្បីទទួលបានជោគជ័យនៅលើកក្រោយ!',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'result-encourage-male.mp3',
    text: 'លទ្ធផលរបស់អ្នកនៅក្រោមហុកសិបភាគរយ។ សូមកុំអស់សង្ឃឹម ត្រូវប្រឹងប្រែងសិក្សា និងហ្វឹកហាត់បន្ថែមទៀត ដើម្បីទទួលបានជោគជ័យនៅលើកក្រោយ!',
    voice: 'km-KH-PisethNeural',
  },
  {
    filename: 'result-praise-female.mp3',
    text: 'សូមអបអរសាទរ! លទ្ធផលរបស់អ្នកលើសហុកសិបភាគរយហើយ។ ពិតជាគួរឱ្យសរសើរ និងត្រេកអរជាមួយនឹងសមិទ្ធិផលដ៏ល្អរបស់អ្នកណាស់!',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'result-praise-male.mp3',
    text: 'សូមអបអរសាទរ! លទ្ធផលរបស់អ្នកលើសហុកសិបភាគរយហើយ។ ពិតជាគួរឱ្យសរសើរ និងត្រេកអរជាមួយនឹងសមិទ្ធិផលដ៏ល្អរបស់អ្នកណាស់!',
    voice: 'km-KH-PisethNeural',
  },
  {
    filename: 'result-excellent-female.mp3',
    text: 'អស្ចារ្យបំផុត! សូមអបអរសាទរ និងត្រេកអរយ៉ាងខ្លាំងជាមួយនឹងសមិទ្ធិផលដ៏ឆ្នើមរបស់អ្នក។ អ្នកធ្វើបានពូកែណាស់!',
    voice: 'km-KH-SreymomNeural',
  },
  {
    filename: 'result-excellent-male.mp3',
    text: 'អស្ចារ្យបំផុត! សូមអបអរសាទរ និងត្រេកអរយ៉ាងខ្លាំងជាមួយនឹងសមិទ្ធិផលដ៏ឆ្នើមរបស់អ្នក។ អ្នកធ្វើបានពូកែណាស់!',
    voice: 'km-KH-PisethNeural',
  },
];

async function generateWithEdgeTTS(clip) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(clip.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(clip.text);
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const buf = Buffer.concat(chunks);
  if (buf.length < 500) {
    throw new Error(`Audio buffer too small (${buf.length} bytes)`);
  }
  fs.writeFileSync(path.join(serverAudioDir, clip.filename), buf);
  fs.writeFileSync(path.join(publicAudioDir, clip.filename), buf);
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
  fs.writeFileSync(path.join(serverAudioDir, clip.filename), buf);
  fs.writeFileSync(path.join(publicAudioDir, clip.filename), buf);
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
