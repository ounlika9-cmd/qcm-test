import { useEffect, useState } from 'react';
import {
  ScanLine,
  FileText,
  Layers,
  Volume2,
  Settings,
  ShieldCheck,
  ExternalLink,
  LogOut,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../api/client';
import AdminScanner from './AdminScanner';
import AdminExams from './AdminExams';
import AdminMajors from './AdminMajors';
import AdminVoiceStudio from './AdminVoiceStudio';
import AdminSettings from './AdminSettings';

export default function AdminDashboard({
  adminUser,
  voiceConfig,
  onVoiceConfigChange,
  onRefreshPublicData,
  onLogoutAdmin,
}) {
  const [tab, setTab] = useState('scanner');
  const [overview, setOverview] = useState(null);
  const [adminMajors, setAdminMajors] = useState([]);

  async function loadAdminData() {
    try {
      const [ov, majs] = await Promise.all([api.getAdminOverview(), api.getAdminMajors()]);
      setOverview(ov);
      setAdminMajors(majs);
      if (ov.voiceConfig) onVoiceConfigChange(ov.voiceConfig);
    } catch {
      // handled by unauthorized interceptor if token expired
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  function handleDataChanged() {
    loadAdminData();
    if (onRefreshPublicData) onRefreshPublicData();
  }

  const tabs = [
    { key: 'scanner', label: 'ស្កេនវិញ្ញាសារ', icon: ScanLine },
    { key: 'exams', label: 'គ្រប់គ្រងវិញ្ញាសារ', icon: FileText },
    { key: 'majors', label: 'គ្រប់គ្រងជំនាញ', icon: Layers },
    { key: 'voice', label: 'ស្ទូឌីយ៉ូសម្លេង', icon: Volume2 },
    { key: 'settings', label: 'ការកំណត់', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Dedicated Admin Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold sm:text-base">
                ផ្ទាំងគ្រប់គ្រងអេតមីន — QCM
              </div>
              <div className="text-[11px] text-indigo-300">
                Admin Portal • គណនី៖ {adminUser?.username}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
            >
              <ExternalLink className="h-4 w-4" />
              <span>មើលផ្ទាំងអ្នកប្រើប្រាស់</span>
            </a>
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">ចាកចេញ</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-up">
        {/* Header Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-white/10">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>តំបន់អេតមីនដាច់ដោយឡែក (/admin)</span>
          </div>
          <h1 className="mt-2.5 text-xl font-bold sm:text-2xl">
            គ្រប់គ្រង និងស្កេនវិញ្ញាសារ QCM
          </h1>
          <p className="mt-1 text-xs text-indigo-200/80 sm:text-sm">
            រាល់ការបន្ថែមជំនាញ ស្កេនវិញ្ញាសារ និងកំណត់សម្លេងនៅទីនេះ នឹងបង្ហាញលើទំព័រអ្នកប្រើប្រាស់ភ្លាមៗ
          </p>
        </div>

      {/* Storage persistence notice on Vercel without Postgres */}
      {overview?.storageStatus && !overview.storageStatus.persistent && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 sm:text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <div className="font-bold text-amber-900">
              កំពុងប្រើមូលដ្ឋានទិន្នន័យបណ្តោះអាសន្នលើ Vercel (Temporary SQLite)
            </div>
            <p className="mt-0.5 leading-relaxed">
              ជំនាញទាំង ៨ និងវិញ្ញាសារគំរូដំណើរការធម្មតា ប៉ុន្តែដើម្បីឱ្យវិញ្ញាសារថ្មីដែលអេតមីនស្កេនបន្ថែម
              រក្សាទុកជាអចិន្ត្រៃយ៍មិនបាត់ពេល Vercel ចាប់ផ្តើមឡើងវិញ សូមភ្ជាប់{' '}
              <span className="font-bold">Supabase ឬ Neon PostgreSQL</span> ដោយបន្ថែម{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">DATABASE_URL</code>{' '}
              ក្នុង Vercel Project Settings → Environment Variables រួច Redeploy។
            </p>
          </div>
        </div>
      )}

      {overview?.storageStatus?.mode === 'postgres' && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
          <Database className="h-3.5 w-3.5 text-emerald-600" />
          <span>{overview.storageStatus.labelKm}</span>
        </div>
      )}

      {/* KPI Strip */}
      {overview && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">ជំនាញសរុប</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">{overview.totalMajors}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">វិញ្ញាសារសរុប</div>
            <div className="mt-1 text-2xl font-extrabold text-indigo-700">{overview.totalExams}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">សំណួរ QCM សរុប</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700">
              {overview.totalQuestions}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">ការធ្វើតេស្តសរុប</div>
            <div className="mt-1 text-2xl font-extrabold text-amber-600">
              {overview.totalAttempts}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="mt-5">
        {tab === 'scanner' && (
          <AdminScanner
            majors={adminMajors}
            hasGeminiKey={Boolean(overview?.hasGeminiKey)}
            onExamSaved={handleDataChanged}
            onGoToSettings={() => setTab('settings')}
          />
        )}
        {tab === 'exams' && (
          <AdminExams majors={adminMajors} onDataChanged={handleDataChanged} />
        )}
        {tab === 'majors' && (
          <AdminMajors majors={adminMajors} onDataChanged={handleDataChanged} />
        )}
        {tab === 'voice' && (
          <AdminVoiceStudio
            voiceConfig={voiceConfig}
            onVoiceConfigChange={onVoiceConfigChange}
          />
        )}
        {tab === 'settings' && <AdminSettings onSettingsUpdated={loadAdminData} />}
      </div>
      </div>
    </div>
  );
}
