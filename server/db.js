import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, 'data');
export const PUBLIC_AUDIO_DIR = path.resolve(__dirname, '../public/audio');

const IS_VERCEL = Boolean(process.env.VERCEL);

function getPostgresUrl() {
  return (
    process.env.DATABASE_URL_POOLED ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    ''
  ).trim();
}

function toPgPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

let adapter = null;
let initPromise = null;

async function createPostgresAdapter(connectionString) {
  const isLocal =
    connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: IS_VERCEL ? 5 : 10,
  });

  if (IS_VERCEL) {
    try {
      const { attachDatabasePool } = await import('@vercel/functions');
      attachDatabasePool(pool);
    } catch {
      // optional outside Vercel Fluid Compute
    }
  }

  const tblCheck = await pool.query("SELECT to_regclass('public.voice_files') AS tbl");
  if (!tblCheck.rows[0]?.tbl) {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS majors (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_km TEXT NOT NULL,
      name_en TEXT DEFAULT '',
      description TEXT DEFAULT '',
      icon TEXT DEFAULT 'BookOpen',
      color TEXT DEFAULT 'blue',
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS exams (
      id SERIAL PRIMARY KEY,
      major_id INTEGER NOT NULL REFERENCES majors(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      difficulty TEXT DEFAULT 'មធ្យម',
      time_limit_minutes INTEGER DEFAULT 0,
      source_type TEXT DEFAULT 'manual',
      published INTEGER DEFAULT 1,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS questions (
      id SERIAL PRIMARY KEY,
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id SERIAL PRIMARY KEY,
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      student_name TEXT DEFAULT 'សិស្ស',
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      duration_seconds INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS voice_files (
      type TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  }

  function wrapExecutor(executor) {
    return {
      async all(sql, params = []) {
        const res = await executor.query(toPgPlaceholders(sql), params);
        return res.rows;
      },
      async get(sql, params = []) {
        const res = await executor.query(toPgPlaceholders(sql), params);
        return res.rows[0] || null;
      },
      async run(sql, params = []) {
        const res = await executor.query(toPgPlaceholders(sql), params);
        return { changes: res.rowCount || 0 };
      },
      async insert(sql, params = []) {
        const trimmed = sql.trim().replace(/;$/, '');
        const withReturning = /\bRETURNING\b/i.test(trimmed)
          ? trimmed
          : `${trimmed} RETURNING id`;
        const res = await executor.query(toPgPlaceholders(withReturning), params);
        return { lastInsertRowid: Number(res.rows[0]?.id || 0), changes: res.rowCount || 0 };
      },
    };
  }

  const base = wrapExecutor(pool);
  return {
    dialect: 'postgres',
    storageStatus: {
      mode: 'postgres',
      persistent: true,
      labelKm: 'PostgreSQL Cloud Database (រក្សាទុកជាអចិន្ត្រៃយ៍)',
    },
    ...base,
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrapExecutor(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

async function createSqliteAdapter() {
  const { DatabaseSync } = await import('node:sqlite');
  let dbPath;
  let storageStatus;

  if (IS_VERCEL) {
    dbPath = path.join(os.tmpdir(), 'khmer-qcm.db');
    storageStatus = {
      mode: 'sqlite_ephemeral',
      persistent: false,
      labelKm: 'Vercel Temporary SQLite (/tmp — ទិន្នន័យបណ្តោះអាសន្ន)',
    };
  } else {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbPath = path.join(DATA_DIR, 'qcm.db');
    storageStatus = {
      mode: 'sqlite_local',
      persistent: true,
      labelKm: 'Local SQLite Database (server/data/qcm.db)',
    };
  }

  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');

  sqlite.exec(`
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

    CREATE TABLE IF NOT EXISTS voice_files (
      type TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const ops = {
    async all(sql, params = []) {
      return sqlite.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return sqlite.prepare(sql).get(...params) || null;
    },
    async run(sql, params = []) {
      const info = sqlite.prepare(sql).run(...params);
      return { changes: Number(info.changes || 0) };
    },
    async insert(sql, params = []) {
      const info = sqlite.prepare(sql).run(...params);
      return {
        lastInsertRowid: Number(info.lastInsertRowid || 0),
        changes: Number(info.changes || 0),
      };
    },
  };

  return {
    dialect: 'sqlite',
    storageStatus,
    ...ops,
    async transaction(fn) {
      sqlite.exec('BEGIN');
      try {
        const result = await fn(ops);
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

export async function getDb() {
  if (adapter) return adapter;
  if (!initPromise) {
    initPromise = (async () => {
      const pgUrl = getPostgresUrl();
      if (pgUrl) {
        try {
          adapter = await createPostgresAdapter(pgUrl);
          console.log('[DB] Connected to PostgreSQL');
        } catch (err) {
          console.error('[DB] PostgreSQL connection failed:', err.message);
          throw err;
        }
      } else {
        adapter = await createSqliteAdapter();
        console.log(`[DB] Connected to ${adapter.storageStatus.mode}`);
      }

      // Initialize default settings safely in a single query
      const entries = [
        ['voice_preset', 'female'],
        ['play_chime', 'true'],
        ['gemini_api_key', ''],
        ['gemini_model', 'gemini-2.5-flash'],
        ['jwt_secret', crypto.randomBytes(32).toString('hex')],
      ];
      const placeholders = entries.map(() => '(?, ?)').join(', ');
      await adapter.run(
        `INSERT INTO settings (key, value) VALUES ${placeholders} ON CONFLICT(key) DO NOTHING`,
        entries.flat()
      );

      return adapter;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function getSetting(key, fallback = '') {
  const db = await getDb();
  const row = await db.get('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : fallback;
}

export async function setSetting(key, value) {
  const db = await getDb();
  await db.run(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, String(value ?? '')]
  );
}

export async function saveVoiceFile(type, mimeType, buffer) {
  const db = await getDb();
  const base64 = buffer.toString('base64');
  await db.run(
    `INSERT INTO voice_files (type, mime_type, data_base64, updated_at)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(type) DO UPDATE SET
       mime_type = excluded.mime_type,
       data_base64 = excluded.data_base64,
       updated_at = CURRENT_TIMESTAMP`,
    [type, mimeType || 'audio/webm', base64]
  );
}

export async function getVoiceFile(type) {
  const db = await getDb();
  const row = await db.get(
    'SELECT type, mime_type, data_base64, updated_at FROM voice_files WHERE type = ?',
    [type]
  );
  if (!row) return null;
  return {
    type: row.type,
    mimeType: row.mime_type,
    buffer: Buffer.from(row.data_base64, 'base64'),
    updatedAt: row.updated_at,
  };
}

export async function deleteVoiceFile(type) {
  const db = await getDb();
  await db.run('DELETE FROM voice_files WHERE type = ?', [type]);
}

export async function getVoiceConfig() {
  const db = await getDb();
  const preset = await getSetting('voice_preset', 'female');
  const playChime = (await getSetting('play_chime', 'true')) === 'true';

  const voiceRows = await db.all('SELECT type, updated_at FROM voice_files');
  const customMap = new Map(voiceRows.map((r) => [r.type, String(r.updated_at || Date.now())]));

  const hasCustomCorrect = customMap.has('correct');
  const hasCustomWrong = customMap.has('wrong');
  const fallbackGender = preset === 'male' ? 'male' : 'female';

  const correctUrl =
    preset === 'custom' && hasCustomCorrect
      ? `/api/voice-file/correct?v=${encodeURIComponent(customMap.get('correct'))}`
      : `/audio/default-correct-${fallbackGender}.mp3`;

  const wrongUrl =
    preset === 'custom' && hasCustomWrong
      ? `/api/voice-file/wrong?v=${encodeURIComponent(customMap.get('wrong'))}`
      : `/audio/default-wrong-${fallbackGender}.mp3`;

  return {
    preset,
    playChime,
    hasCustomCorrect,
    hasCustomWrong,
    correctUrl,
    wrongUrl,
    streak5Url: `/audio/streak5-${fallbackGender}.mp3`,
    resultEncourageUrl: `/audio/result-encourage-${fallbackGender}.mp3`,
    resultPraiseUrl: `/audio/result-praise-${fallbackGender}.mp3`,
    resultExcellentUrl: `/audio/result-excellent-${fallbackGender}.mp3`,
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
