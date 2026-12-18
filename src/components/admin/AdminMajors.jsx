import { useState } from 'react';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';
import { api } from '../../api/client';
import {
  MAJOR_COLOR_OPTIONS,
  MAJOR_ICON_OPTIONS,
  getMajorIcon,
  getMajorTheme,
} from '../../utils/majorTheme';

export default function AdminMajors({ majors, onDataChanged }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openNew() {
    setError('');
    setForm({
      id: null,
      nameKm: '',
      nameEn: '',
      description: '',
      icon: 'BookOpen',
      color: 'blue',
    });
  }

  function openEdit(major) {
    setError('');
    setForm({
      id: major.id,
      nameKm: major.nameKm,
      nameEn: major.nameEn || '',
      description: major.description || '',
      icon: major.icon || 'BookOpen',
      color: major.color || 'blue',
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (form.id) {
        await api.updateMajor(form.id, form);
      } else {
        await api.createMajor(form);
      }
      setForm(null);
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(major) {
    if (
      !window.confirm(
        `តើអ្នកចង់លុបជំនាញ «${major.nameKm}» មែនទេ? វិញ្ញាសារទាំងអស់ក្នុងជំនាញនេះ (${major.examCount}) នឹងត្រូវលុបផងដែរ!`
      )
    ) {
      return;
    }
    try {
      await api.deleteMajor(major.id);
      if (onDataChanged) onDataChanged();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">គ្រប់គ្រងជំនាញ ({majors.length})</h2>
          <p className="text-xs text-slate-500">បន្ថែម កែសម្រួល ឬលុបប្រភេទជំនាញវិញ្ញាសារ</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          បន្ថែមជំនាញថ្មី
        </button>
      </div>

      {/* Add/Edit Form */}
      {form && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm animate-fade-up"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">
              {form.id ? 'កែសម្រួលជំនាញ' : 'បង្កើតជំនាញថ្មី'}
            </h3>
            <button type="button" onClick={() => setForm(null)} className="text-slate-400">
              <X className="h-5 w-5" />
            </button>
          </div>

          {error && (
            <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">ឈ្មោះជំនាញ (ខ្មែរ) *</label>
              <input
                type="text"
                required
                value={form.nameKm}
                onChange={(e) => setForm({ ...form, nameKm: e.target.value })}
                placeholder="ឧ. វិស្វកម្មសំណង់ស៊ីវិល"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                ឈ្មោះភាសាអង់គ្លេស (ស្រេចចិត្ត)
              </label>
              <input
                type="text"
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="e.g. Civil Engineering"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">ពិពណ៌នា</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">រូបតំណាង (Icon)</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {MAJOR_ICON_OPTIONS.map((opt) => {
                  const Icon = getMajorIcon(opt.key);
                  const active = form.icon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setForm({ ...form, icon: opt.key })}
                      title={opt.label}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">ពណ៌សម្គាល់</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {MAJOR_COLOR_OPTIONS.map((c) => {
                  const theme = getMajorTheme(c.key);
                  const active = form.color === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setForm({ ...form, color: c.key })}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${theme.dot}`} />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" />
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
            </button>
          </div>
        </form>
      )}

      {/* Majors Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {majors.map((m) => {
          const theme = getMajorTheme(m.color);
          const Icon = getMajorIcon(m.icon);
          return (
            <div
              key={m.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${theme.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">{m.nameKm}</div>
                  {m.nameEn && <div className="text-xs text-slate-400">{m.nameEn}</div>}
                  <div className="mt-1 text-xs text-slate-500">
                    {m.examCount} វិញ្ញាសារ • {m.questionCount} សំណួរ
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                  title="កែសម្រួល"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  title="លុប"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
