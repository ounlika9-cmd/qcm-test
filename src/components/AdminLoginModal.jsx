import { useState } from 'react';
import { Lock, ShieldCheck, X, Eye, EyeOff } from 'lucide-react';
import { api, setAdminToken } from '../api/client';

export default function AdminLoginModal({ open, onClose, onSuccess }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.loginAdmin(username, password);
      setAdminToken(res.token);
      setPassword('');
      onSuccess(res.admin);
    } catch (err) {
      setError(err.message || 'ការចូលគណនីបរាជ័យ');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs animate-fade-up">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 px-6 py-6 text-white">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/25 text-indigo-200 ring-1 ring-white/15">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-xl font-bold">ចូលប្រព័ន្ធសម្រាប់អេតមីន</h2>
          <p className="mt-1 text-xs text-indigo-200/85">
            មុខងារស្កេនវិញ្ញាសារ គ្រប់គ្រងសំណួរ និងកំណត់សម្លេង ត្រូវបានអនុញ្ញាតសម្រាប់តែអេតមីនប៉ុណ្ណោះ
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">ឈ្មោះគណនីអេតមីន</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">ពាក្យសម្ងាត់</label>
            <div className="relative mt-1.5">
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="បញ្ចូលពាក្យសម្ងាត់..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
            គណនីលំនាំដើម៖ <code className="font-bold text-slate-700">admin</code> /{' '}
            <code className="font-bold text-slate-700">admin123</code> (អាចប្តូរបានក្នុង «ការកំណត់»)
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'ចូលបន្ទះអេតមីន'}
          </button>
        </form>
      </div>
    </div>
  );
}
