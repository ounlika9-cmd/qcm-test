import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import {
  db,
  AUDIO_DIR,
  CUSTOM_AUDIO_DIR,
  getSetting,
  setSetting,
  getVoiceConfig,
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

ensureDefaultAdmin();
seedInitialData();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve built-in and admin-recorded Khmer voice files
app.use(
  '/audio',
  express.static(AUDIO_DIR, {
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}custom${path.sep}`)) {
        res.setHeader('Cache-Control', 'no-store');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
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
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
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
    id: q.id,
    examId: q.exam_id,
    questionText: q.question_text,
    options,
    correctIndex: q.correct_index,
    explanation: q.explanation || '',
    sortOrder: q.sort_order,
  };
}

function slugifyMajor(nameEn, nameKm) {
  const base = (nameEn || nameKm || 'major')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return (base || 'major') + '-' + Math.random().toString(36).slice(2, 6);
}

// ============================================================
// PUBLIC (STUDENT) ROUTES
// ============================================================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get('/api/voice-config', (_req, res) => {
  res.json(getVoiceConfig());
});

app.get('/api/majors', (_req, res) => {
  const rows = db
    .prepare(
      `
      SELECT
        m.*,
        (SELECT COUNT(*) FROM exams e WHERE e.major_id = m.id AND e.published = 1) AS exam_count,
        (SELECT COUNT(*) FROM questions q
          INNER JOIN exams e ON e.id = q.exam_id
          WHERE e.major_id = m.id AND e.published = 1) AS question_count
      FROM majors m
      ORDER BY m.sort_order ASC, m.id ASC
    `
    )
    .all();

  res.json(
    rows.map((m) => ({
      id: m.id,
      slug: m.slug,
      nameKm: m.name_km,
      nameEn: m.name_en,
      description: m.description,
      icon: m.icon,
      color: m.color,
      sortOrder: m.sort_order,
      examCount: Number(m.exam_count || 0),
      questionCount: Number(m.question_count || 0),
    }))
  );
});

app.get('/api/majors/:id/exams', (req, res) => {
  const majorId = Number(req.params.id);
  const major = db.prepare('SELECT * FROM majors WHERE id = ?').get(majorId);
  if (!major) {
    return res.status(404).json({ error: 'រកមិនឃើញជំនាញនេះទេ' });
  }

  const exams = db
    .prepare(
      `
      SELECT
        e.*,
        (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count,
        (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id) AS attempt_count
      FROM exams e
      WHERE e.major_id = ? AND e.published = 1
      ORDER BY e.created_at DESC, e.id DESC
    `
    )
    .all(majorId);

  res.json({
    major: {
      id: major.id,
      slug: major.slug,
      nameKm: major.name_km,
      nameEn: major.name_en,
      description: major.description,
      icon: major.icon,
      color: major.color,
    },
    exams: exams.map((e) => ({
      id: e.id,
      majorId: e.major_id,
      title: e.title,
      description: e.description,
      difficulty: e.difficulty,
      timeLimitMinutes: e.time_limit_minutes,
      sourceType: e.source_type,
      questionCount: Number(e.question_count || 0),
      attemptCount: Number(e.attempt_count || 0),
      createdAt: e.created_at,
    })),
  });
});

app.get('/api/exams/:id', (req, res) => {
  const examId = Number(req.params.id);
  const exam = db
    .prepare(
      `
      SELECT e.*, m.name_km AS major_name_km, m.color AS major_color
      FROM exams e
      INNER JOIN majors m ON m.id = e.major_id
      WHERE e.id = ? AND e.published = 1
    `
    )
    .get(examId);

  if (!exam) {
    return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារនេះទេ' });
  }

  const questions = db
    .prepare('SELECT * FROM questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC')
    .all(examId)
    .map(formatQuestionRow);

  res.json({
    id: exam.id,
    majorId: exam.major_id,
    majorNameKm: exam.major_name_km,
    majorColor: exam.major_color,
    title: exam.title,
    description: exam.description,
    difficulty: exam.difficulty,
    timeLimitMinutes: exam.time_limit_minutes,
    sourceType: exam.source_type,
    questions,
  });
});

app.post('/api/attempts', (req, res) => {
  const { examId, studentName, score, total, durationSeconds } = req.body || {};
  const id = Number(examId);
  if (!id || !Number.isFinite(Number(score)) || !Number.isFinite(Number(total))) {
    return res.status(400).json({ error: 'ទិន្នន័យពិន្ទុមិនត្រឹមត្រូវ' });
  }

  const exam = db.prepare('SELECT id FROM exams WHERE id = ?').get(id);
  if (!exam) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });

  const cleanName = String(studentName || 'សិស្ស').trim().slice(0, 80) || 'សិស្ស';
  const result = db
    .prepare(
      'INSERT INTO attempts (exam_id, student_name, score, total, duration_seconds) VALUES (?, ?, ?, ?, ?)'
    )
    .run(id, cleanName, Number(score), Number(total), Math.max(0, Number(durationSeconds || 0)));

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    examId: id,
    studentName: cleanName,
    score: Number(score),
    total: Number(total),
    durationSeconds: Math.max(0, Number(durationSeconds || 0)),
  });
});

app.get('/api/attempts/recent', (_req, res) => {
  const rows = db
    .prepare(
      `
      SELECT a.*, e.title AS exam_title, m.name_km AS major_name_km, m.color AS major_color
      FROM attempts a
      INNER JOIN exams e ON e.id = a.exam_id
      INNER JOIN majors m ON m.id = e.major_id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT 30
    `
    )
    .all();

  res.json(
    rows.map((r) => ({
      id: r.id,
      examId: r.exam_id,
      examTitle: r.exam_title,
      majorNameKm: r.major_name_km,
      majorColor: r.major_color,
      studentName: r.student_name,
      score: r.score,
      total: r.total,
      durationSeconds: r.duration_seconds,
      createdAt: r.created_at,
    }))
  );
});

// ============================================================
// AUTH ROUTES
// ============================================================

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = authenticateAdmin(username, password);
  if (!result) {
    return res.status(401).json({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់អេតមីនមិនត្រឹមត្រូវទេ' });
  }
  res.json(result);
});

app.get('/api/auth/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

// ============================================================
// ADMIN-ONLY ROUTES (strictly protected by requireAdmin)
// ============================================================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalMajors = db.prepare('SELECT COUNT(*) AS c FROM majors').get().c;
  const totalExams = db.prepare('SELECT COUNT(*) AS c FROM exams').get().c;
  const totalQuestions = db.prepare('SELECT COUNT(*) AS c FROM questions').get().c;
  const totalAttempts = db.prepare('SELECT COUNT(*) AS c FROM attempts').get().c;

  res.json({
    totalMajors: Number(totalMajors),
    totalExams: Number(totalExams),
    totalQuestions: Number(totalQuestions),
    totalAttempts: Number(totalAttempts),
    hasGeminiKey: Boolean(getEffectiveGeminiKey()),
    geminiModel: getSetting('gemini_model', 'gemini-2.5-flash'),
    voiceConfig: getVoiceConfig(),
  });
});

// --- Admin Majors CRUD ---
app.get('/api/admin/majors', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `
      SELECT
        m.*,
        (SELECT COUNT(*) FROM exams e WHERE e.major_id = m.id) AS exam_count,
        (SELECT COUNT(*) FROM questions q INNER JOIN exams e ON e.id = q.exam_id WHERE e.major_id = m.id) AS question_count
      FROM majors m
      ORDER BY m.sort_order ASC, m.id ASC
    `
    )
    .all();

  res.json(
    rows.map((m) => ({
      id: m.id,
      slug: m.slug,
      nameKm: m.name_km,
      nameEn: m.name_en,
      description: m.description,
      icon: m.icon,
      color: m.color,
      sortOrder: m.sort_order,
      examCount: Number(m.exam_count || 0),
      questionCount: Number(m.question_count || 0),
    }))
  );
});

app.post('/api/admin/majors', requireAdmin, (req, res) => {
  const { nameKm, nameEn, description, icon, color } = req.body || {};
  if (!nameKm || !String(nameKm).trim()) {
    return res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះជំនាញជាភាសាខ្មែរ' });
  }

  const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM majors').get().m;
  const slug = slugifyMajor(nameEn, nameKm);
  const result = db
    .prepare(
      'INSERT INTO majors (slug, name_km, name_en, description, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      slug,
      String(nameKm).trim(),
      String(nameEn || '').trim(),
      String(description || '').trim(),
      String(icon || 'BookOpen').trim(),
      String(color || 'blue').trim(),
      Number(maxSort) + 1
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
});

app.put('/api/admin/majors/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM majors WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'រកមិនឃើញជំនាញ' });

  const { nameKm, nameEn, description, icon, color } = req.body || {};
  if (!nameKm || !String(nameKm).trim()) {
    return res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះជំនាញ' });
  }

  db.prepare(
    'UPDATE majors SET name_km = ?, name_en = ?, description = ?, icon = ?, color = ? WHERE id = ?'
  ).run(
    String(nameKm).trim(),
    String(nameEn ?? existing.name_en).trim(),
    String(description ?? existing.description).trim(),
    String(icon ?? existing.icon).trim(),
    String(color ?? existing.color).trim(),
    id
  );

  res.json({ ok: true });
});

app.delete('/api/admin/majors/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM majors WHERE id = ?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'រកមិនឃើញជំនាញ' });
  res.json({ ok: true });
});

// --- Admin Exams & Questions CRUD ---
app.get('/api/admin/exams', requireAdmin, (req, res) => {
  const majorId = req.query.majorId ? Number(req.query.majorId) : null;
  const where = majorId ? 'WHERE e.major_id = ?' : '';
  const stmt = db.prepare(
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
  `
  );
  const rows = majorId ? stmt.all(majorId) : stmt.all();

  res.json(
    rows.map((e) => ({
      id: e.id,
      majorId: e.major_id,
      majorNameKm: e.major_name_km,
      majorColor: e.major_color,
      title: e.title,
      description: e.description,
      difficulty: e.difficulty,
      timeLimitMinutes: e.time_limit_minutes,
      sourceType: e.source_type,
      published: Boolean(e.published),
      questionCount: Number(e.question_count || 0),
      attemptCount: Number(e.attempt_count || 0),
      createdAt: e.created_at,
    }))
  );
});

app.get('/api/admin/exams/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(id);
  if (!exam) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });

  const questions = db
    .prepare('SELECT * FROM questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC')
    .all(id)
    .map(formatQuestionRow);

  res.json({
    id: exam.id,
    majorId: exam.major_id,
    title: exam.title,
    description: exam.description,
    difficulty: exam.difficulty,
    timeLimitMinutes: exam.time_limit_minutes,
    sourceType: exam.source_type,
    published: Boolean(exam.published),
    questions,
  });
});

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

app.post('/api/admin/exams', requireAdmin, (req, res) => {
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

  const major = db.prepare('SELECT id FROM majors WHERE id = ?').get(Number(majorId));
  if (!major) return res.status(404).json({ error: 'រកមិនឃើញជំនាញដែលបានជ្រើសរើស' });

  const validation = validateQuestionsPayload(questions);
  if (validation.error) return res.status(400).json({ error: validation.error });

  db.exec('BEGIN');
  try {
    const info = db
      .prepare(
        `INSERT INTO exams (major_id, title, description, difficulty, time_limit_minutes, source_type, published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(majorId),
        String(title).trim(),
        String(description).trim(),
        String(difficulty || 'មធ្យម'),
        Math.max(0, Number(timeLimitMinutes || 0)),
        String(sourceType || 'manual'),
        published ? 1 : 0
      );

    const examId = Number(info.lastInsertRowid);
    const insertQ = db.prepare(
      `INSERT INTO questions (exam_id, question_text, options_json, correct_index, explanation, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    validation.questions.forEach((q, idx) => {
      insertQ.run(
        examId,
        q.questionText,
        JSON.stringify(q.options),
        q.correctIndex,
        q.explanation,
        idx + 1
      );
    });

    db.exec('COMMIT');
    res.status(201).json({ id: examId, questionCount: validation.questions.length });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message || 'បរាជ័យក្នុងការរក្សាទុកវិញ្ញាសារ' });
  }
});

app.put('/api/admin/exams/:id', requireAdmin, (req, res) => {
  const examId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId);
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

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE exams
       SET major_id = ?, title = ?, description = ?, difficulty = ?, time_limit_minutes = ?, published = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      Number(majorId),
      String(title).trim(),
      String(description).trim(),
      String(difficulty || 'មធ្យម'),
      Math.max(0, Number(timeLimitMinutes || 0)),
      published ? 1 : 0,
      examId
    );

    db.prepare('DELETE FROM questions WHERE exam_id = ?').run(examId);
    const insertQ = db.prepare(
      `INSERT INTO questions (exam_id, question_text, options_json, correct_index, explanation, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    validation.questions.forEach((q, idx) => {
      insertQ.run(
        examId,
        q.questionText,
        JSON.stringify(q.options),
        q.correctIndex,
        q.explanation,
        idx + 1
      );
    });

    db.exec('COMMIT');
    res.json({ ok: true, id: examId, questionCount: validation.questions.length });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message || 'បរាជ័យក្នុងការកែសម្រួលវិញ្ញាសារ' });
  }
});

app.delete('/api/admin/exams/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM exams WHERE id = ?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'រកមិនឃើញវិញ្ញាសារ' });
  res.json({ ok: true });
});

// --- Admin-Only Scanner Routes ---
app.post('/api/admin/scan/ai', requireAdmin, scanUpload.array('files', 10), async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'សូមថតរូប ឬជ្រើសរើសរូបភាព/PDF វិញ្ញាសារជាមុនសិន' });
    }
    const hint = String(req.body?.hint || '').trim();
    const result = await scanFilesWithGemini(files, hint);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'ការស្កេន AI មានបញ្ហា' });
  }
});

app.post('/api/admin/scan/parse-text', requireAdmin, (req, res) => {
  const { text } = req.body || {};
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: 'សូមបញ្ចូលអត្ថបទវិញ្ញាសារ' });
  }
  const parsed = parseQcmText(String(text));
  res.json(parsed);
});

// --- Admin-Only Voice Studio Routes ---
app.put('/api/admin/voice-settings', requireAdmin, (req, res) => {
  const { preset, playChime } = req.body || {};
  if (preset && ['female', 'male', 'custom'].includes(preset)) {
    setSetting('voice_preset', preset);
  }
  if (typeof playChime === 'boolean') {
    setSetting('play_chime', playChime ? 'true' : 'false');
  }
  res.json(getVoiceConfig());
});

app.post(
  '/api/admin/voice-upload/:type',
  requireAdmin,
  audioUpload.single('audio'),
  (req, res) => {
    const type = req.params.type;
    if (type !== 'correct' && type !== 'wrong') {
      return res.status(400).json({ error: 'ប្រភេទសម្លេងត្រូវតែជា correct ឬ wrong' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'មិនមានឯកសារសម្លេងទេ' });
    }

    const mimeExtMap = {
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/wav': 'wav',
      'audio/wave': 'wav',
      'audio/x-wav': 'wav',
      'audio/webm': 'webm',
      'video/webm': 'webm',
      'audio/ogg': 'ogg',
      'audio/mp4': 'm4a',
      'audio/x-m4a': 'm4a',
    };
    const origExt = path.extname(req.file.originalname || '').replace('.', '').toLowerCase();
    const ext = mimeExtMap[req.file.mimetype] || origExt || 'webm';
    const filename = `custom-${type}-${Date.now()}.${ext}`;
    const targetPath = path.join(CUSTOM_AUDIO_DIR, filename);

    // Delete old custom file of same type
    const settingKey = type === 'correct' ? 'correct_custom_file' : 'wrong_custom_file';
    const oldFile = getSetting(settingKey, '');
    if (oldFile) {
      const oldPath = path.join(CUSTOM_AUDIO_DIR, oldFile);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // ignore cleanup failure
        }
      }
    }

    fs.writeFileSync(targetPath, req.file.buffer);
    setSetting(settingKey, filename);
    setSetting('voice_preset', 'custom');

    res.json(getVoiceConfig());
  }
);

app.delete('/api/admin/voice-upload/:type', requireAdmin, (req, res) => {
  const type = req.params.type;
  if (type !== 'correct' && type !== 'wrong') {
    return res.status(400).json({ error: 'ប្រភេទសម្លេងមិនត្រឹមត្រូវ' });
  }

  const settingKey = type === 'correct' ? 'correct_custom_file' : 'wrong_custom_file';
  const oldFile = getSetting(settingKey, '');
  if (oldFile) {
    const oldPath = path.join(CUSTOM_AUDIO_DIR, oldFile);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // ignore
      }
    }
  }
  setSetting(settingKey, '');

  const otherKey = type === 'correct' ? 'wrong_custom_file' : 'correct_custom_file';
  if (!getSetting(otherKey, '') && getSetting('voice_preset', 'female') === 'custom') {
    setSetting('voice_preset', 'female');
  }

  res.json(getVoiceConfig());
});

// --- Admin Settings & Security ---
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const savedKey = getSetting('gemini_api_key', '').trim();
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
    geminiModel: getSetting('gemini_model', 'gemini-2.5-flash'),
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const { geminiApiKey, clearGeminiKey, geminiModel } = req.body || {};
  if (clearGeminiKey) {
    setSetting('gemini_api_key', '');
  } else if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
    setSetting('gemini_api_key', geminiApiKey.trim());
  }
  if (typeof geminiModel === 'string' && geminiModel.trim()) {
    setSetting('gemini_model', geminiModel.trim());
  }

  const effective = getEffectiveGeminiKey();
  res.json({
    ok: true,
    hasGeminiKey: Boolean(effective),
    geminiModel: getSetting('gemini_model', 'gemini-2.5-flash'),
  });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const result = changeAdminPassword(req.admin.id, currentPassword, newPassword);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }
  res.json({ ok: true });
});

// Global error handler (catches multer file errors gracefully)
app.use((err, _req, res, _next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'មានបញ្ហាក្នុងការដំណើរការសំណើ' });
  }
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/audio/')) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Khmer QCM Server កំពុងដំណើរការលើ http://localhost:${PORT}`);
  console.log(` Admin default login: admin / admin123`);
  console.log(`==================================================`);
});
