import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, getSetting } from './db.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || getSetting('jwt_secret', 'khmer-qcm-fallback-secret');
}

export function ensureDefaultAdmin() {
  const existing = db.prepare('SELECT id FROM admins LIMIT 1').get();
  if (!existing) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('admin', hash);
    console.log('[Auth] Created default admin account: admin / admin123');
  }
}

export function authenticateAdmin(username, password) {
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username?.trim());
  if (!admin) return null;
  const ok = bcrypt.compareSync(String(password || ''), admin.password_hash);
  if (!ok) return null;

  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: 'admin' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  return {
    token,
    admin: { id: admin.id, username: admin.username },
  };
}

export function changeAdminPassword(adminId, currentPassword, newPassword) {
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
  if (!admin) return { ok: false, error: 'រកមិនឃើញគណនីអេតមីន' };
  if (!bcrypt.compareSync(String(currentPassword || ''), admin.password_hash)) {
    return { ok: false, error: 'ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ' };
  }
  if (!newPassword || String(newPassword).length < 6) {
    return { ok: false, error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ' };
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hash, adminId);
  return { ok: true };
}

export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'សូមចូលគណនីអេតមីនជាមុនសិន (Unauthorized)' });
  }
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'គ្មានសិទ្ធិអេតមីន (Forbidden)' });
    }
    req.admin = { id: payload.id, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: 'សម័យប្រើប្រាស់អេតមីនផុតកំណត់ សូមចូលម្តងទៀត' });
  }
}
