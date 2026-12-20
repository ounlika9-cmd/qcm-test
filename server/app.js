import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import {
  getDb,
  PUBLIC_AUDIO_DIR,
  getSetting,
  setSetting,
  getVoiceConfig,
  saveVoiceFile,
  getVoiceFile,
  deleteVoiceFile,
} from './db.js';
import {
  ensureDefaultAdmin,
  authenticateAdmin,
  changeAdminPassword,
  requireAdmin,
} from './auth.js';
import {
  getEffectiveGeminiKey,
  scanFilesWithGemini,
  parseQcmText,
} from './scanner.js';
import { seedInitialData } from './seed.js';
import { synthesizeKhmerSpeech, normalizeSpeechText } from './tts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const IS_VERCEL = Boolean(process.env.VERCEL);

let readyPromise = null;
export function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await getDb();
      await ensureDefaultAdmin();
      await seedInitialData();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve built-in Khmer voice MP3s when running locally (Vercel CDN serves public/audio directly)
if (!IS_VERCEL && fs.existsSync(PUBLIC_AUDIO_DIR)) {
  app.use('/audio', express.static(PUBLIC_AUDIO_DIR, { maxAge: '1d' }));
}

// Ensure DB schema + seed + default admin initialized before any API route
app.use(
  '/api',
  ah(async (_req, _res, next) => {
    await ensureReady();
    next();
  })
);

const scanUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 10 },
  fileFilter(_req, file, cb) {
    const allowed = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/heic',
      'application/pdf',
    ];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('ប្រភេទឯកសារមិនគាំទ្រទេ សូមជ្រើសរើសរូបភាព (JPG/PNG/WEBP) ឬ PDF'));
    }
  },
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (file.mimetype.startsWith('audio/') || file.mimetype === 'video/webm') {
      cb(null, true);
    } else {
      cb(new Error('សូមផ្ទុកឡើងតែឯកសារសម្លេង (MP3, WAV, OGG, M4A, WEBM)'));
    }
  },
});

function formatQuestionRow(q) {
  let options = [];
  try {
    options = JSON.parse(q.options_json);
  } catch {
    options = [];
  }
  return {
    id: Number(q.id),
    examId: Number(q.exam_id),
    questionText: q.question_text,
    options,
    correctIndex: Number(q.correct_index),
    explanation: q.explanation || '',
    sortOrder: Number(q.sort_order || 0),
  };
}

function toIsoDate(val) {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  const str = String(val);
  if (str.includes('T')) return str;
  return str.replace(' ', 'T') + 'Z';
}

function slugifyMajor(nameEn, nameKm) {
  const base = (nameEn || nameKm || 'major')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return (base || 'major') + '-' + Math.random().toString(36).slice(2, 6);
}

function validateQuestionsPayload(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return { error: 'សូមបញ្ចូលសំណួរយ៉ាងតិច ១ សំណួរ' };
  }
  const normalized = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const questionText = String(q.questionText || '').trim();
    const options = Array.isArray(q.options)
      ? q.options.map((o) => String(o || '').trim()).filter(Boolean)
      : [];
    if (!questionText) {
      return { error: `សំណួរទី ${i + 1} មិនទាន់មានខ្លឹមសារ` };
    }
    if (options.length < 2) {
      return { error: `សំណួរទី ${i + 1} ត្រូវមានជម្រើសចម្លើយយ៉ាងតិច ២` };
    }
    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      return { error: `សំណួរទី ${i + 1} មិនទាន់បានជ្រើសរើសចម្លើយត្រឹមត្រូវ` };
    }
    normalized.push({
      questionText,
      options,
      correctIndex,
      explanation: String(q.explanation || '').trim(),
    });
  }
  return { questions: normalized };
}

// ============================================================
// PUBLIC (STUDENT) ROUTES
// ============================================================

app.get(
  '/api/health',
  ah(async (_req, res) => {
    const db = await getDb();
    res.json({
      ok: true,
      storage: db.storageStatus,
      time: new Date().toISOString(),
    });
  })
);

app.get(
  '/api/voice-config',
  ah(async (_req, res) => {
    res.json(await getVoiceConfig());
  })
);

// Serves custom recorded/uploaded voice directly from DB (works on Vercel + Local!)
app.get(
  '/api/voice-file/:type',
  ah(async (req, res) => {
    const type = req.params.type;
    if (type !== 'correct' && type !== 'wrong') {
      return res.status(404).end();
    }
    const file = await getVoiceFile(type);
    if (!file) {
      return res.status(404).end();
    }
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'no-store');
    res.send(file.buffer);
  })
);

// Dynamically synthesizes natural Khmer speech (questions, options, and correct answers)
app.get(
  '/api/tts',
  ah(async (req, res) => {
    const text = normalizeSpeechText(req.query.text);
    if (!text) {
      return res.status(400).json({ error: 'សូមបញ្ចូលអត្ថបទសម្រាប់អានជាសម្លេង' });
    }
    const voice = req.query.voice === 'male' ? 'male' : 'female';
    const mp3Buffer = await synthesizeKhmerSpeech(text, voice);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    res.send(mp3Buffer);
  })
);

app.get(
  '/api/majors',
  ah(async (_req, res) => {
    const db = await getDb();
    const rows = await db.all(`
      SELECT
        m.*,
        (SELECT COUNT(*) FROM exams e WHERE e.major_id = m.id AND e.published = 1) AS exam_count,
        (SELECT COUNT(*) FROM questions q
          INNER JOIN exams e ON e.id = q.exam_id
          WHERE e.major_id = m.id AND e.published = 1) AS question_count
      FROM majors m
      ORDER BY m.sort_order ASC, m.id ASC
    `);

    res.json(
      rows.map((m) => ({
        id: Number(m.id),
        slug: m.slug,
        nameKm: m.name_km,
        nameEn: m.name_en,
        description: m.description,
        icon: m.icon,
        color: m.color,
        sortOrder: Number(m.sort_order || 0),
        examCount: Number(m.exam_count || 0),
        questionCount: Number(m.question_count || 0),
      }))
    );
  })
);

app.get(
  '/api/majors/:id/exams',
  ah(async (req, res) => {
    const db = await getDb();
    const majorId = Number(req.params.id);
    const major = await db.get('SELECT * FROM majors WHERE id = ?', [majorId]);
    if (!major) {
      return res.status(404).json({ error: 'រកមិនឃើញជំនាញនេះទេ' });
    }

    const exams = await db.all(
      `
      SELECT
        e.*,
        (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count,
        (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id) AS attempt_count
      FROM exams e
      WHERE e.major_id = ? AND e.published = 1
      ORDER BY e.created_at DESC, e.id DESC
    `,
      [majorId]
    );

    res.json({
      major: {
        id: Number(major.id),
        slug: major.slug,
        nameKm: major.name_km,
        nameEn: major.name_en,
        description: major.description,
        icon: major.icon,
        color: major.color,
      },
      exams: exams.map((e) => ({
        id: Number(e.id),
        majorId: Number(e.major_id),
        title: e.title,
        description: e.description,
        difficulty: e.difficulty,
        timeLimitMinutes: Number(e.time_limit_minutes || 0),
        sourceType: e.source_type,
        questionCount: Number(e.question_count || 0),
        attemptCount: Number(e.attempt_count || 0),
        createdAt: toIsoDate(e.created_at),
      })),
    });
  })
);

app.get(
  '/api/exams/:id',
  ah(async (req, res) => {
    const db = await getDb();
    const examId = Number(req.params.id);
    const exam = await db.get(
      `
      SELECT e.*, m.name_km AS major_name_km, m.color AS major_color
      FROM exams e
      INNER JOIN majors m ON m.id = e.major_id
      WHERE e.id = ? AND e.published = 1
    `,
      [examId]
    );

    if (!exam) {
      return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារនេះទេ' });
    }

    const qRows = await db.all(
      'SELECT * FROM questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC',
      [examId]
    );

    res.json({
      id: Number(exam.id),
      majorId: Number(exam.major_id),
      majorNameKm: exam.major_name_km,
      majorColor: exam.major_color,
      title: exam.title,
      description: exam.description,
      difficulty: exam.difficulty,
      timeLimitMinutes: Number(exam.time_limit_minutes || 0),
      sourceType: exam.source_type,
      questions: qRows.map(formatQuestionRow),
    });
  })
);

app.post(
  '/api/attempts',
  ah(async (req, res) => {
    const db = await getDb();
    const { examId, studentName, score, total, durationSeconds } = req.body || {};
    const id = Number(examId);
    if (!id || !Number.isFinite(Number(score)) || !Number.isFinite(Number(total))) {
      return res.status(400).json({ error: 'ទិន្នន័យពិន្ទុមិនត្រឹមត្រូវ' });
    }

    const exam = await db.get('SELECT id FROM exams WHERE id = ?', [id]);
    if (!exam) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });

    const cleanName = String(studentName || 'សិស្ស').trim().slice(0, 80) || 'សិស្ស';
    const result = await db.insert(
      'INSERT INTO attempts (exam_id, student_name, score, total, duration_seconds) VALUES (?, ?, ?, ?, ?)',
      [id, cleanName, Number(score), Number(total), Math.max(0, Number(durationSeconds || 0))]
    );

    res.status(201).json({
      id: Number(result.lastInsertRowid),
      examId: id,
      studentName: cleanName,
      score: Number(score),
      total: Number(total),
      durationSeconds: Math.max(0, Number(durationSeconds || 0)),
    });
  })
);

app.get(
  '/api/attempts/recent',
  ah(async (_req, res) => {
    const db = await getDb();
    const rows = await db.all(`
      SELECT a.*, e.title AS exam_title, m.name_km AS major_name_km, m.color AS major_color
      FROM attempts a
      INNER JOIN exams e ON e.id = a.exam_id
      INNER JOIN majors m ON m.id = e.major_id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT 30
    `);

    res.json(
      rows.map((r) => ({
        id: Number(r.id),
        examId: Number(r.exam_id),
        examTitle: r.exam_title,
        majorNameKm: r.major_name_km,
        majorColor: r.major_color,
        studentName: r.student_name,
        score: Number(r.score),
        total: Number(r.total),
        durationSeconds: Number(r.duration_seconds || 0),
        createdAt: toIsoDate(r.created_at),
      }))
    );
  })
);

// ============================================================
// AUTH ROUTES
// ============================================================

app.post(
  '/api/auth/login',
  ah(async (req, res) => {
    const { username, password } = req.body || {};
    const result = await authenticateAdmin(username, password);
    if (!result) {
      return res.status(401).json({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់អេតមីនមិនត្រឹមត្រូវទេ' });
    }
    res.json(result);
  })
);

app.get('/api/auth/me', ah(requireAdmin), (req, res) => {
  res.json({ admin: req.admin });
});

// ============================================================
// ADMIN-ONLY ROUTES (strictly protected by requireAdmin)
// ============================================================

app.get(
  '/api/admin/overview',
  ah(requireAdmin),
  ah(async (_req, res) => {
    const db = await getDb();
    const [mRow, eRow, qRow, aRow] = await Promise.all([
      db.get('SELECT COUNT(*) AS c FROM majors'),
      db.get('SELECT COUNT(*) AS c FROM exams'),
      db.get('SELECT COUNT(*) AS c FROM questions'),
      db.get('SELECT COUNT(*) AS c FROM attempts'),
    ]);

    res.json({
      totalMajors: Number(mRow?.c || 0),
      totalExams: Number(eRow?.c || 0),
      totalQuestions: Number(qRow?.c || 0),
      totalAttempts: Number(aRow?.c || 0),
      hasGeminiKey: Boolean(await getEffectiveGeminiKey()),
      geminiModel: await getSetting('gemini_model', 'gemini-2.5-flash'),
      voiceConfig: await getVoiceConfig(),
      storageStatus: db.storageStatus,
    });
  })
);

// --- Admin Majors CRUD ---
app.get(
  '/api/admin/majors',
  ah(requireAdmin),
  ah(async (_req, res) => {
    const db = await getDb();
    const rows = await db.all(`
      SELECT
        m.*,
        (SELECT COUNT(*) FROM exams e WHERE e.major_id = m.id) AS exam_count,
        (SELECT COUNT(*) FROM questions q INNER JOIN exams e ON e.id = q.exam_id WHERE e.major_id = m.id) AS question_count
      FROM majors m
      ORDER BY m.sort_order ASC, m.id ASC
    `);

    res.json(
      rows.map((m) => ({
        id: Number(m.id),
        slug: m.slug,
        nameKm: m.name_km,
        nameEn: m.name_en,
        description: m.description,
        icon: m.icon,
        color: m.color,
        sortOrder: Number(m.sort_order || 0),
        examCount: Number(m.exam_count || 0),
        questionCount: Number(m.question_count || 0),
      }))
    );
  })
);

app.post(
  '/api/admin/majors',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const { nameKm, nameEn, description, icon, color } = req.body || {};
    if (!nameKm || !String(nameKm).trim()) {
      return res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះជំនាញជាភាសាខ្មែរ' });
    }

    const maxRow = await db.get('SELECT COALESCE(MAX(sort_order), 0) AS m FROM majors');
    const slug = slugifyMajor(nameEn, nameKm);
    const result = await db.insert(
      'INSERT INTO majors (slug, name_km, name_en, description, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        slug,
        String(nameKm).trim(),
        String(nameEn || '').trim(),
        String(description || '').trim(),
        String(icon || 'BookOpen').trim(),
        String(color || 'blue').trim(),
        Number(maxRow?.m || 0) + 1,
      ]
    );

    res.status(201).json({
      id: Number(result.lastInsertRowid),
      slug,
      nameKm: String(nameKm).trim(),
      nameEn: String(nameEn || '').trim(),
      description: String(description || '').trim(),
      icon: String(icon || 'BookOpen').trim(),
      color: String(color || 'blue').trim(),
    });
  })
);

app.put(
  '/api/admin/majors/:id',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM majors WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'រកមិនឃើញជំនាញ' });

    const { nameKm, nameEn, description, icon, color } = req.body || {};
    if (!nameKm || !String(nameKm).trim()) {
      return res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះជំនាញ' });
    }

    await db.run(
      'UPDATE majors SET name_km = ?, name_en = ?, description = ?, icon = ?, color = ? WHERE id = ?',
      [
        String(nameKm).trim(),
        String(nameEn ?? existing.name_en).trim(),
        String(description ?? existing.description).trim(),
        String(icon ?? existing.icon).trim(),
        String(color ?? existing.color).trim(),
        id,
      ]
    );

    res.json({ ok: true });
  })
);

app.delete(
  '/api/admin/majors/:id',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const id = Number(req.params.id);
    const info = await db.run('DELETE FROM majors WHERE id = ?', [id]);
    if (!info.changes) return res.status(404).json({ error: 'រកមិនឃើញជំនាញ' });
    res.json({ ok: true });
  })
);

// --- Admin Exams & Questions CRUD ---
app.get(
  '/api/admin/exams',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const majorId = req.query.majorId ? Number(req.query.majorId) : null;
    const where = majorId ? 'WHERE e.major_id = ?' : '';
    const rows = await db.all(
      `
      SELECT
        e.*,
        m.name_km AS major_name_km,
        m.color AS major_color,
        (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count,
        (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id) AS attempt_count
      FROM exams e
      INNER JOIN majors m ON m.id = e.major_id
      ${where}
      ORDER BY e.created_at DESC, e.id DESC
    `,
      majorId ? [majorId] : []
    );

    res.json(
      rows.map((e) => ({
        id: Number(e.id),
        majorId: Number(e.major_id),
        majorNameKm: e.major_name_km,
        majorColor: e.major_color,
        title: e.title,
        description: e.description,
        difficulty: e.difficulty,
        timeLimitMinutes: Number(e.time_limit_minutes || 0),
        sourceType: e.source_type,
        published: Boolean(Number(e.published)),
        questionCount: Number(e.question_count || 0),
        attemptCount: Number(e.attempt_count || 0),
        createdAt: toIsoDate(e.created_at),
      }))
    );
  })
);

app.get(
  '/api/admin/exams/:id',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const id = Number(req.params.id);
    const exam = await db.get('SELECT * FROM exams WHERE id = ?', [id]);
    if (!exam) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });

    const qRows = await db.all(
      'SELECT * FROM questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC',
      [id]
    );

    res.json({
      id: Number(exam.id),
      majorId: Number(exam.major_id),
      title: exam.title,
      description: exam.description,
      difficulty: exam.difficulty,
      timeLimitMinutes: Number(exam.time_limit_minutes || 0),
      sourceType: exam.source_type,
      published: Boolean(Number(exam.published)),
      questions: qRows.map(formatQuestionRow),
    });
  })
);

app.post(
  '/api/admin/exams',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const {
      majorId,
      title,
      description = '',
      difficulty = 'មធ្យម',
      timeLimitMinutes = 0,
      sourceType = 'manual',
      published = true,
      questions,
    } = req.body || {};

    if (!majorId || !title || !String(title).trim()) {
      return res.status(400).json({ error: 'សូមជ្រើសរើសជំនាញ និងបញ្ចូលចំណងជើងវិញ្ញាសារ' });
    }

    const major = await db.get('SELECT id FROM majors WHERE id = ?', [Number(majorId)]);
    if (!major) return res.status(404).json({ error: 'រកមិនឃើញជំនាញដែលបានជ្រើសរើស' });

    const validation = validateQuestionsPayload(questions);
    if (validation.error) return res.status(400).json({ error: validation.error });

    const examId = await db.transaction(async (tx) => {
      const info = await tx.insert(
        `INSERT INTO exams (major_id, title, description, difficulty, time_limit_minutes, source_type, published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(majorId),
          String(title).trim(),
          String(description).trim(),
          String(difficulty || 'មធ្យម'),
          Math.max(0, Number(timeLimitMinutes || 0)),
          String(sourceType || 'manual'),
          published ? 1 : 0,
        ]
      );
      const id = Number(info.lastInsertRowid);

      for (let idx = 0; idx < validation.questions.length; idx++) {
        const q = validation.questions[idx];
        await tx.run(
          `INSERT INTO questions (exam_id, question_text, options_json, correct_index, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id, q.questionText, JSON.stringify(q.options), q.correctIndex, q.explanation, idx + 1]
        );
      }
      return id;
    });

    res.status(201).json({ id: examId, questionCount: validation.questions.length });
  })
);

app.put(
  '/api/admin/exams/:id',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const examId = Number(req.params.id);
    const existing = await db.get('SELECT * FROM exams WHERE id = ?', [examId]);
    if (!existing) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });

    const {
      majorId = existing.major_id,
      title,
      description = '',
      difficulty = 'មធ្យម',
      timeLimitMinutes = 0,
      published = true,
      questions,
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'សូមបញ្ចូលចំណងជើងវិញ្ញាសារ' });
    }

    const validation = validateQuestionsPayload(questions);
    if (validation.error) return res.status(400).json({ error: validation.error });

    await db.transaction(async (tx) => {
      await tx.run(
        `UPDATE exams
         SET major_id = ?, title = ?, description = ?, difficulty = ?, time_limit_minutes = ?, published = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          Number(majorId),
          String(title).trim(),
          String(description).trim(),
          String(difficulty || 'មធ្យម'),
          Math.max(0, Number(timeLimitMinutes || 0)),
          published ? 1 : 0,
          examId,
        ]
      );

      await tx.run('DELETE FROM questions WHERE exam_id = ?', [examId]);

      for (let idx = 0; idx < validation.questions.length; idx++) {
        const q = validation.questions[idx];
        await tx.run(
          `INSERT INTO questions (exam_id, question_text, options_json, correct_index, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [examId, q.questionText, JSON.stringify(q.options), q.correctIndex, q.explanation, idx + 1]
        );
      }
    });

    res.json({ ok: true, id: examId, questionCount: validation.questions.length });
  })
);

app.delete(
  '/api/admin/exams/:id',
  ah(requireAdmin),
  ah(async (req, res) => {
    const db = await getDb();
    const id = Number(req.params.id);
    const info = await db.run('DELETE FROM exams WHERE id = ?', [id]);
    if (!info.changes) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });
    res.json({ ok: true });
  })
);

// --- Admin-Only Scanner Routes ---
app.post(
  '/api/admin/scan/ai',
  ah(requireAdmin),
  scanUpload.array('files', 10),
  ah(async (req, res) => {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'សូមថតរូប ឬជ្រើសរើសរូបភាព/PDF វិញ្ញាសារជាមុនសិន' });
    }
    const hint = String(req.body?.hint || '').trim();
    try {
      const result = await scanFilesWithGemini(files, hint);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message || 'ការស្កេន AI មានបញ្ហា' });
    }
  })
);

app.post(
  '/api/admin/scan/parse-text',
  ah(requireAdmin),
  ah(async (req, res) => {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'សូមបញ្ចូលអត្ថបទវិញ្ញាសារ' });
    }
    res.json(parseQcmText(String(text)));
  })
);

// --- Admin-Only Voice Studio Routes ---
app.put(
  '/api/admin/voice-settings',
  ah(requireAdmin),
  ah(async (req, res) => {
    const { preset, playChime } = req.body || {};
    if (preset && ['female', 'male', 'custom'].includes(preset)) {
      await setSetting('voice_preset', preset);
    }
    if (typeof playChime === 'boolean') {
      await setSetting('play_chime', playChime ? 'true' : 'false');
    }
    res.json(await getVoiceConfig());
  })
);

app.post(
  '/api/admin/voice-upload/:type',
  ah(requireAdmin),
  audioUpload.single('audio'),
  ah(async (req, res) => {
    const type = req.params.type;
    if (type !== 'correct' && type !== 'wrong') {
      return res.status(400).json({ error: 'ប្រភេទសម្លេងត្រូវតែជា correct ឬ wrong' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'មិនមានឯកសារសម្លេងទេ' });
    }

    await saveVoiceFile(type, req.file.mimetype || 'audio/webm', req.file.buffer);
    await setSetting('voice_preset', 'custom');

    res.json(await getVoiceConfig());
  })
);

app.delete(
  '/api/admin/voice-upload/:type',
  ah(requireAdmin),
  ah(async (req, res) => {
    const type = req.params.type;
    if (type !== 'correct' && type !== 'wrong') {
      return res.status(400).json({ error: 'ប្រភេទសម្លេងមិនត្រឹមត្រូវ' });
    }

    await deleteVoiceFile(type);
    const cfg = await getVoiceConfig();
    if (!cfg.hasCustomCorrect && !cfg.hasCustomWrong && cfg.preset === 'custom') {
      await setSetting('voice_preset', 'female');
    }

    res.json(await getVoiceConfig());
  })
);

// --- Admin Settings & Security ---
app.get(
  '/api/admin/settings',
  ah(requireAdmin),
  ah(async (_req, res) => {
    const db = await getDb();
    const savedKey = (await getSetting('gemini_api_key', '')).trim();
    const envKey = (process.env.GEMINI_API_KEY || '').trim();
    const effective = savedKey || envKey;
    const masked =
      effective.length > 10
        ? `${effective.slice(0, 6)}••••••••${effective.slice(-4)}`
        : effective
        ? '••••••••'
        : '';

    res.json({
      hasGeminiKey: Boolean(effective),
      geminiKeyMasked: masked,
      envGeminiKeyPresent: Boolean(envKey),
      geminiModel: await getSetting('gemini_model', 'gemini-2.5-flash'),
      storageStatus: db.storageStatus,
    });
  })
);

app.put(
  '/api/admin/settings',
  ah(requireAdmin),
  ah(async (req, res) => {
    const { geminiApiKey, clearGeminiKey, geminiModel } = req.body || {};
    if (clearGeminiKey) {
      await setSetting('gemini_api_key', '');
    } else if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
      await setSetting('gemini_api_key', geminiApiKey.trim());
    }
    if (typeof geminiModel === 'string' && geminiModel.trim()) {
      await setSetting('gemini_model', geminiModel.trim());
    }

    const effective = await getEffectiveGeminiKey();
    res.json({
      ok: true,
      hasGeminiKey: Boolean(effective),
      geminiModel: await getSetting('gemini_model', 'gemini-2.5-flash'),
    });
  })
);

app.post(
  '/api/admin/change-password',
  ah(requireAdmin),
  ah(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const result = await changeAdminPassword(req.admin.id, currentPassword, newPassword);
    if (!result.ok) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ ok: true });
  })
);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 400).json({ error: err.message || 'មានបញ្ហាក្នុងការដំណើរការសំណើ' });
});

// Serve built frontend locally (on Vercel, CDN serves dist/ automatically)
if (!IS_VERCEL && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/audio/')) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

export default app;
