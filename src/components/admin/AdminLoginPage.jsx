import { useState } from 'react';
import { Lock, ShieldCheck, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { api, setAdminToken } from '../../api/client';

export default function AdminLoginPage({ onSuccess, onGoStudent }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl animate-fade-up">
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 px-6 py-7 text-white">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/25 text-indigo-200 ring-1 ring-white/15">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <span className="rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold text-indigo-200">
              Admin Portal
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">ផ្ទាំងគ្រប់គ្រងអេតមីន</h1>
          <p className="mt-1 text-xs leading-relaxed text-indigo-200/85">
            សូមចូលគណនីអេតមីន ដើម្បីស្កេនដាក់វិញ្ញាសារ គ្រប់គ្រងជំនាញ និងកំណត់សម្លេងខ្មែរ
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

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'ចូលបន្ទះអេតមីន'}
          </button>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>
              លំនាំដើម៖ <code className="font-bold text-slate-700">admin</code> /{' '}
              <code className="font-bold text-slate-700">admin123</code>
            </span>
            <button
              type="button"
              onClick={onGoStudent}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
            >
              <span>ទំព័រសិស្ស</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
