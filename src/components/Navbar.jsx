import { GraduationCap, Volume2, VolumeX, History, BookOpen } from 'lucide-react';

export default function Navbar({ view, onNavigate, muted, onToggleMute }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-700/20 transition-transform group-hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              កម្មវិធី QCM វិញ្ញាសារ
            </div>
            <div className="hidden text-xs text-slate-500 sm:block">
              ហ្វឹកហាត់វិញ្ញាសារតាមជំនាញ • មានសម្លេងខ្មែរ
            </div>
          </div>
        </button>

        {/* Student Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              view === 'home' || view === 'major' || view === 'quiz'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">ជំនាញ</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              view === 'history'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">ប្រវត្តិពិន្ទុ</span>
          </button>

          {/* Sound toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'បើកសម្លេងនិយាយខ្មែរ' : 'បិទសម្លេងនិយាយខ្មែរ'}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
              muted
                ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="hidden md:inline">{muted ? 'បិទសម្លេង' : 'សម្លេងបើក'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
