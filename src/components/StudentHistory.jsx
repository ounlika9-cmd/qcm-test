import { useEffect, useState } from 'react';
import { Trophy, Clock, Calendar, User, BookOpen } from 'lucide-react';
import { api } from '../api/client';
import { getMajorTheme } from '../utils/majorTheme';

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}នាទី ${s}វិ.`;
}

export default function StudentHistory({ onGoHome }) {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getRecentAttempts()
      .then(setAttempts)
      .catch(() => setAttempts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-up">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">ប្រវត្តិលទ្ធផលធ្វើវិញ្ញាសារ</h1>
          <p className="mt-1 text-sm text-slate-500">
            កំណត់ត្រាពិន្ទុ និងលទ្ធផលហ្វឹកហាត់ថ្មីៗទាំងអស់
          </p>
        </div>
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <BookOpen className="h-4 w-4" />
          ធ្វើវិញ្ញាសារថ្មី
        </button>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : attempts.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-700">
            មិនទាន់មានប្រវត្តិធ្វើវិញ្ញាសារនៅឡើយទេ
          </p>
          <p className="mt-1 text-sm text-slate-500">
            សូមជ្រើសរើសជំនាញណាមួយដើម្បីចាប់ផ្តើមធ្វើតេស្តដំបូងរបស់អ្នក
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {attempts.map((a) => {
            const pct = a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
            const theme = getMajorTheme(a.majorColor);
            const scoreColor =
              pct >= 80
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : pct >= 50
                ? 'text-blue-700 bg-blue-50 border-blue-200'
                : 'text-rose-700 bg-rose-50 border-rose-200';

            return (
              <div
                key={a.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${theme.badge}`}>
                      {a.majorNameKm}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <User className="h-3.5 w-3.5" />
                      {a.studentName}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900">{a.examTitle}</div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(a.durationSeconds || 0)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(a.createdAt + 'Z').toLocaleString('km-KH')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className={`rounded-2xl border px-4 py-2 text-center ${scoreColor}`}>
                    <div className="text-lg font-extrabold">{pct}%</div>
                    <div className="text-xs font-semibold">
                      {a.score} / {a.total}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
