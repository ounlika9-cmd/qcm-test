import { useState } from 'react';
import {
  ArrowLeft,
  Play,
  Clock,
  HelpCircle,
  Users,
  Shuffle,
  User,
  Sparkles,
  ScanLine,
} from 'lucide-react';
import { getMajorIcon, getMajorTheme } from '../utils/majorTheme';

export default function ExamList({
  major,
  exams,
  loading,
  onBack,
  onStartExam,
  studentName,
  onChangeStudentName,
}) {
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const theme = getMajorTheme(major?.color);
  const Icon = getMajorIcon(major?.icon);

  const difficultyBadge = (diff) => {
    if (diff === 'ងាយ') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (diff === 'ពិបាក') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  const sourceBadge = (sourceType) => {
    if (sourceType === 'ai_scan')
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
          <Sparkles className="h-3 w-3" />
          ស្កេន AI
        </span>
      );
    if (sourceType === 'ocr_scan')
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-0.5 text-[11px] font-medium text-cyan-700">
          <ScanLine className="h-3 w-3" />
          ស្កេន OCR
        </span>
      );
    return null;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        ត្រឡប់ទៅជំនាញទាំងអស់
      </button>

      {/* Major Banner */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className={`h-2 w-full bg-gradient-to-r ${theme.accent}`} />
        <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg}`}
            >
              <Icon className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{major?.nameKm}</h1>
              {major?.nameEn && (
                <div className="text-xs font-medium text-slate-400">{major.nameEn}</div>
              )}
              <p className="mt-1.5 text-sm text-slate-600">{major?.description}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <User className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={studentName}
                onChange={(e) => onChangeStudentName(e.target.value)}
                placeholder="ឈ្មោះសិស្ស..."
                className="w-40 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <Shuffle className="h-3.5 w-3.5 text-slate-400" />
              ច្របល់លំដាប់សំណួរពេលធ្វើតេស្ត
            </label>
          </div>
        </div>
      </div>

      {/* Exams List */}
      <div className="mt-6">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          បញ្ជីវិញ្ញាសារ ({exams.length})
        </h2>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        ) : exams.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              មិនទាន់មានវិញ្ញាសារក្នុងជំនាញនេះនៅឡើយទេ
            </p>
            <p className="mt-1 text-xs text-slate-400">
              អេតមីនអាចចូលទៅស្កេន ឬបញ្ចូលវិញ្ញាសារថ្មីបានភ្លាមៗ
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-blue-300 hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${difficultyBadge(
                        exam.difficulty
                      )}`}
                    >
                      កម្រិត៖ {exam.difficulty || 'មធ្យម'}
                    </span>
                    {sourceBadge(exam.sourceType)}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 sm:text-lg">
                    {exam.title}
                  </h3>
                  {exam.description && (
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {exam.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
                      {exam.questionCount} សំណួរ{exam.questionCount > 10 ? ' (តេស្តម្តង ១០)' : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {exam.timeLimitMinutes > 0
                        ? `រយៈពេល ${exam.timeLimitMinutes} នាទី`
                        : 'មិនកំណត់ពេល'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      បានធ្វើ {exam.attemptCount} ដង
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartExam(exam.id, { shuffleQuestions })}
                  disabled={exam.questionCount === 0}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" />
                  ចាប់ផ្តើមធ្វើ
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
