import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  ScanLine,
} from 'lucide-react';
import { api } from '../../api/client';
import { KHMER_OPTION_LETTERS, getMajorTheme } from '../../utils/majorTheme';

export default function AdminExams({ majors, onDataChanged }) {
  const [exams, setExams] = useState([]);
  const [filterMajorId, setFilterMajorId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Editor modal / view state
  const [editingExam, setEditingExam] = useState(null); // null = list view, object = editor view
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadExams() {
    setLoading(true);
    try {
      const list = await api.getAdminExams(filterMajorId || undefined);
      setExams(list);
    } catch {
      setExams([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExams();
  }, [filterMajorId]);

  function openNewExam() {
    setError('');
    setEditingExam({
      id: null,
      majorId: majors[0]?.id || '',
      title: '',
      description: '',
      difficulty: 'មធ្យម',
      timeLimitMinutes: 15,
      published: true,
      questions: [
        {
          questionText: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          explanation: '',
        },
      ],
    });
  }

  async function openEditExam(id) {
    setError('');
    try {
      const full = await api.getAdminExam(id);
      setEditingExam(full);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(exam) {
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបវិញ្ញាសារ «${exam.title}» មែនទេ?`)) return;
    try {
      await api.deleteExam(exam.id);
      loadExams();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleSaveEditor(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        majorId: Number(editingExam.majorId),
        title: editingExam.title,
        description: editingExam.description,
        difficulty: editingExam.difficulty,
        timeLimitMinutes: Number(editingExam.timeLimitMinutes || 0),
        published: editingExam.published,
        questions: editingExam.questions,
      };
      if (editingExam.id) {
        await api.updateExam(editingExam.id, payload);
      } else {
        await api.createExam({ ...payload, sourceType: 'manual' });
      }
      setEditingExam(null);
      loadExams();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function updateQ(idx, patch) {
    setEditingExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));
  }

  function updateOpt(qIdx, oIdx, val) {
    setEditingExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIdx) return q;
        const options = [...q.options];
        options[oIdx] = val;
        return { ...q, options };
      }),
    }));
  }

  // EDITOR VIEW
  if (editingExam) {
    return (
      <form onSubmit={handleSaveEditor} className="space-y-5 animate-fade-up">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {editingExam.id ? 'កែសម្រួលវិញ្ញាសារ' : 'បង្កើតវិញ្ញាសារថ្មីដោយដៃ'}
          </h2>
          <button
            type="button"
            onClick={() => setEditingExam(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
            បោះបង់
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">ជំនាញ *</label>
              <select
                required
                value={editingExam.majorId}
                onChange={(e) => setEditingExam({ ...editingExam, majorId: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                {majors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nameKm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">ចំណងជើងវិញ្ញាសារ *</label>
              <input
                type="text"
                required
                value={editingExam.title}
                onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">ពិពណ៌នា</label>
              <input
                type="text"
                value={editingExam.description || ''}
                onChange={(e) => setEditingExam({ ...editingExam, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-600">កម្រិត</label>
                <select
                  value={editingExam.difficulty}
                  onChange={(e) => setEditingExam({ ...editingExam, difficulty: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="ងាយ">ងាយ</option>
                  <option value="មធ្យម">មធ្យម</option>
                  <option value="ពិបាក">ពិបាក</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-600">រយៈពេល (នាទី)</label>
                <input
                  type="number"
                  min="0"
                  value={editingExam.timeLimitMinutes}
                  onChange={(e) =>
                    setEditingExam({ ...editingExam, timeLimitMinutes: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={editingExam.published}
                  onChange={(e) => setEditingExam({ ...editingExam, published: e.target.checked })}
                  className="h-4 w-4 rounded text-indigo-600"
                />
                បើកបង្ហាញឱ្យសិស្សធ្វើតេស្ត (Published)
              </label>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              សំណួរទាំងអស់ ({editingExam.questions.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                setEditingExam((prev) => ({
                  ...prev,
                  questions: [
                    ...prev.questions,
                    { questionText: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Plus className="h-3.5 w-3.5" />
              បន្ថែមសំណួរ
            </button>
          </div>

          {editingExam.questions.map((q, qIdx) => (
            <div key={qIdx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700">សំណួរទី {qIdx + 1}</span>
                {editingExam.questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditingExam((prev) => ({
                        ...prev,
                        questions: prev.questions.filter((_, i) => i !== qIdx),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <textarea
                rows={2}
                required
                value={q.questionText}
                onChange={(e) => updateQ(qIdx, { questionText: e.target.value })}
                placeholder="បញ្ចូលខ្លឹមសារសំណួរ..."
                className="mt-2 w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />

              <div className="mt-2.5 space-y-2">
                {q.options.map((opt, oIdx) => {
                  const isCorrect = q.correctIndex === oIdx;
                  return (
                    <div key={oIdx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQ(qIdx, { correctIndex: oIdx })}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                          isCorrect
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-400'
                        }`}
                      >
                        {KHMER_OPTION_LETTERS[oIdx] || String.fromCharCode(65 + oIdx)}
                      </button>
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => updateOpt(qIdx, oIdx, e.target.value)}
                        placeholder={`ជម្រើសទី ${oIdx + 1}`}
                        className={`flex-1 rounded-xl border px-3 py-1.5 text-sm ${
                          isCorrect ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <input
                type="text"
                value={q.explanation || ''}
                onChange={(e) => updateQ(qIdx, { explanation: e.target.value })}
                placeholder="ការពន្យល់ (ស្រេចចិត្ត)..."
                className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setEditingExam(null)}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
          >
            បោះបង់
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកវិញ្ញាសារ'}
          </button>
        </div>
      </form>
    );
  }

  // LIST VIEW
  const filtered = exams.filter((e) =>
    !search.trim()
      ? true
      : e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.majorNameKm.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterMajorId}
            onChange={(e) => setFilterMajorId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
          >
            <option value="">គ្រប់ជំនាញទាំងអស់</option>
            {majors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nameKm}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកវិញ្ញាសារ..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openNewExam}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          បង្កើតវិញ្ញាសារដោយដៃ
        </button>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          មិនមានវិញ្ញាសារទេ
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exam) => {
            const theme = getMajorTheme(exam.majorColor);
            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${theme.badge}`}>
                      {exam.majorNameKm}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium ${
                        exam.published
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {exam.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {exam.published ? 'បង្ហាញ' : 'លាក់'}
                    </span>
                    {exam.sourceType === 'ai_scan' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        <Sparkles className="h-3 w-3" /> AI
                      </span>
                    )}
                    {exam.sourceType === 'ocr_scan' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-0.5 text-[11px] font-medium text-cyan-700">
                        <ScanLine className="h-3 w-3" /> OCR
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900">{exam.title}</div>
                  <div className="text-xs text-slate-500">
                    {exam.questionCount} សំណួរ • កម្រិត {exam.difficulty} • បានធ្វើ {exam.attemptCount} ដង
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditExam(exam.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    កែសម្រួល
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(exam)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    លុប
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
