import { useMemo, useState } from 'react';
import {
  Search,
  ChevronRight,
  FileText,
  HelpCircle,
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { getMajorIcon, getMajorTheme } from '../utils/majorTheme';
import { playAnswerVoice } from '../utils/audioPlayer';

export default function MajorGrid({ majors, loading, onSelectMajor, voiceConfig, muted }) {
  const [query, setQuery] = useState('');
  const [testingVoice, setTestingVoice] = useState(null);

  const stats = useMemo(() => {
    return majors.reduce(
      (acc, m) => {
        acc.exams += m.examCount || 0;
        acc.questions += m.questionCount || 0;
        return acc;
      },
      { exams: 0, questions: 0 }
    );
  }, [majors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return majors;
    return majors.filter(
      (m) =>
        m.nameKm.toLowerCase().includes(q) ||
        (m.nameEn || '').toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
    );
  }, [majors, query]);

  function handleVoicePreview(isCorrect) {
    setTestingVoice(isCorrect ? 'correct' : 'wrong');
    playAnswerVoice(isCorrect, voiceConfig, {
      muted: false,
      onEnd: () => setTestingVoice(null),
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white shadow-xl shadow-blue-950/15 sm:p-9">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-blue-100 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>ប្រព័ន្ធហ្វឹកហាត់វិញ្ញាសារ QCM ភាសាខ្មែរ</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
              ជ្រើសរើសជំនាញរបស់អ្នក ដើម្បីចាប់ផ្តើមធ្វើវិញ្ញាសារ
            </h1>
            <p className="text-sm text-blue-100/85 sm:text-base">
              រៀន និងវាស់ស្ទង់សមត្ថភាពជាមួយវិញ្ញាសារ QCM តាមជំនាញនីមួយៗ ដោយមានសម្លេងឆ្លើយតបភ្លាមៗថា{' '}
              <span className="font-semibold text-emerald-300">«ត្រឹមត្រូវ»</span> ឬ{' '}
              <span className="font-semibold text-rose-300">«ខុសហើយ»</span> រួមទាំងការពន្យល់ច្បាស់លាស់។
            </p>

            {/* Quick Voice Test Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-blue-200/80">
                <Volume2 className="h-3.5 w-3.5" />
                សាកល្បងសម្លេង៖
              </span>
              <button
                type="button"
                onClick={() => handleVoicePreview(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                  testingVoice === 'correct'
                    ? 'border-emerald-300 bg-emerald-500 text-white scale-105'
                    : 'border-emerald-400/30 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                «ត្រឹមត្រូវ»
              </button>
              <button
                type="button"
                onClick={() => handleVoicePreview(false)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                  testingVoice === 'wrong'
                    ? 'border-rose-300 bg-rose-500 text-white scale-105'
                    : 'border-rose-400/30 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                }`}
              >
                <XCircle className="h-3.5 w-3.5" />
                «ខុសហើយ»
              </button>
              {muted && (
                <span className="text-xs text-amber-300">
                  (បច្ចុប្បន្នអ្នកបានបិទសម្លេង — ចុចប៊ូតុងសម្លេងខាងលើដើម្បីបើក)
                </span>
              )}
            </div>
          </div>

          {/* Summary KPI strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-auto">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold text-white sm:text-2xl">{majors.length}</div>
              <div className="text-xs text-blue-100/80">ជំនាញ</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold text-amber-300 sm:text-2xl">{stats.exams}</div>
              <div className="text-xs text-blue-100/80">វិញ្ញាសារ</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <div className="text-xl font-extrabold text-emerald-300 sm:text-2xl">
                {stats.questions}
              </div>
              <div className="text-xs text-blue-100/80">សំណួរ QCM</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search Bar & Section Header */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">ជំនាញទាំងអស់</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            ចុចលើជំនាញណាមួយដើម្បីមើលបញ្ជីវិញ្ញាសារដែលមាន
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ស្វែងរកជំនាញ (ឧ. ពេទ្យ, ច្បាប់, គណនេយ្យ...)"
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 shadow-xs transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
          />
        </div>
      </div>

      {/* Major Cards Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            មិនមានជំនាញត្រូវនឹងពាក្យស្វែងរក «{query}» ទេ
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((major) => {
            const theme = getMajorTheme(major.color);
            const Icon = getMajorIcon(major.icon);
            return (
              <button
                key={major.id}
                type="button"
                onClick={() => onSelectMajor(major)}
                className={`group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${theme.borderHover}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${theme.iconBg}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-blue-700">
                    {major.nameKm}
                  </h3>
                  {major.nameEn && (
                    <div className="text-xs font-medium text-slate-400">{major.nameEn}</div>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {major.description || 'វិញ្ញាសារ QCM សម្រាប់ហ្វឹកហាត់ជំនាញនេះ'}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold ${theme.badge}`}
                  >
                    <FileText className="h-3 w-3" />
                    {major.examCount} វិញ្ញាសារ
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    <HelpCircle className="h-3 w-3" />
                    {major.questionCount} សំណួរ
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
