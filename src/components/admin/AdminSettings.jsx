import { useEffect, useState } from 'react';
import { KeyRound, Lock, Save, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../../api/client';

export default function AdminSettings({ onSettingsUpdated }) {
  const [settings, setSettings] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [savingAi, setSavingAi] = useState(false);
  const [aiMsg, setAiMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');

  async function load() {
    const data = await api.getAdminSettings();
    setSettings(data);
    setModel(data.geminiModel || 'gemini-2.5-flash');
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function handleSaveAi(e) {
    e.preventDefault();
    setSavingAi(true);
    setAiMsg('');
    try {
      await api.updateAdminSettings({
        geminiApiKey: apiKeyInput.trim() || undefined,
        geminiModel: model,
      });
      setApiKeyInput('');
      await load();
      setAiMsg('រក្សាទុកការកំណត់ AI ដោយជោគជ័យ!');
      if (onSettingsUpdated) onSettingsUpdated();
    } finally {
      setSavingAi(false);
    }
  }

  async function handleClearKey() {
    if (!window.confirm('តើអ្នកចង់លុប Gemini API Key ដែលបានរក្សាទុកមែនទេ?')) return;
    await api.updateAdminSettings({ clearGeminiKey: true });
    await load();
    if (onSettingsUpdated) onSettingsUpdated();
  }

  async function handleChangePass(e) {
    e.preventDefault();
    setPassMsg('');
    setPassError('');
    if (newPassword !== confirmPassword) {
      setPassError('ពាក្យសម្ងាត់ថ្មី និងការបញ្ជាក់មិនដូចគ្នាទេ');
      return;
    }
    setSavingPass(true);
    try {
      await api.changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg('បានប្តូរពាក្យសម្ងាត់អេតមីនដោយជោគជ័យ!');
    } catch (err) {
      setPassError(err.message);
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Gemini Vision AI Config */}
      <form
        onSubmit={handleSaveAi}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">ការកំណត់ Gemini AI Scanner</h3>
            <p className="text-xs text-slate-500">
              សម្រាប់ស្កេនរូបភាព និង PDF វិញ្ញាសារភាសាខ្មែរ/អង់គ្លេស កម្រិតច្បាស់ខ្ពស់
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs">
            <div className="font-semibold text-slate-700">ស្ថានភាព API Key បច្ចុប្បន្ន៖</div>
            <div className="mt-1 flex items-center justify-between">
              {settings?.hasGeminiKey ? (
                <span className="font-mono font-bold text-emerald-700">
                  បានភ្ជាប់ ({settings.geminiKeyMasked})
                </span>
              ) : (
                <span className="text-amber-700">មិនទាន់បានដាក់ API Key ទេ</span>
              )}
              {settings?.hasGeminiKey && !settings?.envGeminiKeyPresent && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="inline-flex items-center gap-1 text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  លុប Key
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Gemini API Key ថ្មី (ទទួលបានដោយឥតគិតថ្លៃពី aistudio.google.com)
            </label>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">ម៉ូដែល Gemini AI</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (ណែនាំ • លឿន និងច្បាស់ខ្មែរ)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (វិញ្ញាសារស្មុគស្មាញខ្លាំង)</option>
            </select>
          </div>

          {aiMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {aiMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={savingAi}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingAi ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់ AI'}
          </button>
        </div>
      </form>

      {/* Change Admin Password */}
      <form
        onSubmit={handleChangePass}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">ប្តូរពាក្យសម្ងាត់អេតមីន</h3>
            <p className="text-xs text-slate-500">
              ការពារសិទ្ធិប្រើប្រាស់មុខងារស្កេន និងកែសម្រួលវិញ្ញាសារ
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600">ពាក្យសម្ងាត់បច្ចុប្បន្ន</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              ពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួអក្សរ)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">បញ្ជាក់ពាក្យសម្ងាត់ថ្មី</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          {passError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {passError}
            </div>
          )}
          {passMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {passMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {savingPass ? 'កំពុងប្តូរ...' : 'ប្តូរពាក្យសម្ងាត់'}
          </button>
        </div>
      </form>
    </div>
  );
}
