import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb, getSetting } from './db.js';

async function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const saved = await getSetting('jwt_secret', '');
  return saved || 'khmer-qcm-fallback-secret';
}

export async function ensureDefaultAdmin() {
  const db = await getDb();
  const existing = await db.get('SELECT id FROM admins LIMIT 1');
  if (!existing) {
    const defaultUser = (process.env.ADMIN_USERNAME || 'admin').trim();
    const defaultPass = (process.env.ADMIN_PASSWORD || 'admin123').trim();
    const hash = bcrypt.hashSync(defaultPass, 10);
    await db.run(
      'INSERT INTO admins (username, password_hash) VALUES (?, ?) ON CONFLICT(username) DO NOTHING',
      [defaultUser, hash]
    );
    console.log(`[Auth] Created default admin account: ${defaultUser}`);
  }
}

export async function authenticateAdmin(username, password) {
  const db = await getDb();
  const admin = await db.get('SELECT * FROM admins WHERE username = ?', [
    String(username || '').trim(),
  ]);
  if (!admin) return null;
  const ok = bcrypt.compareSync(String(password || ''), admin.password_hash);
  if (!ok) return null;

  const secret = await getJwtSecret();
  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: 'admin' },
    secret,
    { expiresIn: '7d' }
  );

  return {
    token,
    admin: { id: admin.id, username: admin.username },
  };
}

export async function changeAdminPassword(adminId, currentPassword, newPassword) {
  const db = await getDb();
  const admin = await db.get('SELECT * FROM admins WHERE id = ?', [adminId]);
  if (!admin) return { ok: false, error: 'រកមិនឃើញគណនីអេតមីន' };
  if (!bcrypt.compareSync(String(currentPassword || ''), admin.password_hash)) {
    return { ok: false, error: 'ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ' };
  }
  if (!newPassword || String(newPassword).length < 6) {
    return { ok: false, error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ' };
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  await db.run('UPDATE admins SET password_hash = ? WHERE id = ?', [hash, adminId]);
  return { ok: true };
}

export async function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'សូមចូលគណនីអេតមីនជាមុនសិន (Unauthorized)' });
  }
  try {
    const secret = await getJwtSecret();
    const payload = jwt.verify(token, secret);
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'គ្មានសិទ្ធិអេតមីន (Forbidden)' });
    }
    req.admin = { id: payload.id, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: 'សម័យប្រើប្រាស់អេតមីនផុតកំណត់ សូមចូលម្តងទៀត' });
  }
}
