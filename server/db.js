import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, 'data');
export const AUDIO_DIR = path.join(__dirname, 'audio');
export const CUSTOM_AUDIO_DIR = path.join(AUDIO_DIR, 'custom');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(CUSTOM_AUDIO_DIR, { recursive: true });

const dbPath = path.join(DATA_DIR, 'qcm.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS majors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name_km TEXT NOT NULL,
    name_en TEXT DEFAULT '',
    description TEXT DEFAULT '',
    icon TEXT DEFAULT 'BookOpen',
    color TEXT DEFAULT 'blue',
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    major_id INTEGER NOT NULL REFERENCES majors(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    difficulty TEXT DEFAULT 'មធ្យម',
    time_limit_minutes INTEGER DEFAULT 0,
    source_type TEXT DEFAULT 'manual',
    published INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_index INTEGER NOT NULL,
    explanation TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_name TEXT DEFAULT 'សិស្ស',
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    duration_seconds INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value ?? ''));
}

// Initialize default settings if missing
const defaultSettings = {
  voice_preset: 'female',
  correct_custom_file: '',
  wrong_custom_file: '',
  play_chime: 'true',
  gemini_api_key: '',
  gemini_model: 'gemini-2.5-flash',
};

for (const [k, v] of Object.entries(defaultSettings)) {
  if (getSetting(k, null) === null) {
    setSetting(k, v);
  }
}

if (!getSetting('jwt_secret', '')) {
  setSetting('jwt_secret', crypto.randomBytes(32).toString('hex'));
}

export function getVoiceConfig() {
  const preset = getSetting('voice_preset', 'female');
  const correctCustom = getSetting('correct_custom_file', '');
  const wrongCustom = getSetting('wrong_custom_file', '');
  const playChime = getSetting('play_chime', 'true') === 'true';

  const hasCustomCorrect =
    Boolean(correctCustom) && fs.existsSync(path.join(CUSTOM_AUDIO_DIR, correctCustom));
  const hasCustomWrong =
    Boolean(wrongCustom) && fs.existsSync(path.join(CUSTOM_AUDIO_DIR, wrongCustom));

  const fallbackGender = preset === 'male' ? 'male' : 'female';

  const correctUrl =
    preset === 'custom' && hasCustomCorrect
      ? `/audio/custom/${encodeURIComponent(correctCustom)}`
      : `/audio/default-correct-${fallbackGender}.mp3`;

  const wrongUrl =
    preset === 'custom' && hasCustomWrong
      ? `/audio/custom/${encodeURIComponent(wrongCustom)}`
      : `/audio/default-wrong-${fallbackGender}.mp3`;

  return {
    preset,
    playChime,
    hasCustomCorrect,
    hasCustomWrong,
    correctUrl,
    wrongUrl,
    defaultUrls: {
      female: {
        correct: '/audio/default-correct-female.mp3',
        wrong: '/audio/default-wrong-female.mp3',
      },
      male: {
        correct: '/audio/default-correct-male.mp3',
        wrong: '/audio/default-wrong-male.mp3',
      },
    },
  };
}
