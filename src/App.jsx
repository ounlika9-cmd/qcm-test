import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import MajorGrid from './components/MajorGrid';
import ExamList from './components/ExamList';
import QuizPlayer from './components/QuizPlayer';
import StudentHistory from './components/StudentHistory';
import AdminLoginPage from './components/admin/AdminLoginPage';
import AdminDashboard from './components/admin/AdminDashboard';
import { api, getAdminToken, setAdminToken, setOnUnauthorized } from './api/client';

function getInitialRoute() {
  const path = window.location.pathname.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/history') return 'history';
  return 'home';
}

export default function App() {
  const [view, setView] = useState(getInitialRoute); // 'home' | 'major' | 'quiz' | 'history' | 'admin'
  const [majors, setMajors] = useState([]);
  const [loadingMajors, setLoadingMajors] = useState(true);

  const [selectedMajor, setSelectedMajor] = useState(null);
  const [majorExams, setMajorExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);

  const [activeExam, setActiveExam] = useState(null);
  const [shuffleQuiz, setShuffleQuiz] = useState(false);

  const [voiceConfig, setVoiceConfig] = useState({
    preset: 'female',
    playChime: true,
    correctUrl: '/audio/default-correct-female.mp3',
    wrongUrl: '/audio/default-wrong-female.mp3',
  });
  const [muted, setMuted] = useState(() => localStorage.getItem('qcm_muted') === '1');
  const [studentName, setStudentName] = useState(
    () => localStorage.getItem('qcm_student_name') || ''
  );

  // Admin auth state (only used on /admin portal)
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAdmin, setCheckingAdmin] = useState(() => Boolean(getAdminToken()));

  const isAdminRoute = view === 'admin';

  const loadPublicData = useCallback(async () => {
    setLoadingMajors(true);
    try {
      const [majs, vCfg] = await Promise.all([api.getMajors(), api.getVoiceConfig()]);
      setMajors(majs);
      setVoiceConfig(vCfg);
    } catch {
      // handled gracefully
    } finally {
      setLoadingMajors(false);
    }
  }, []);

  // Update browser tab title cleanly per portal
  useEffect(() => {
    document.title = isAdminRoute
      ? 'ផ្ទាំងគ្រប់គ្រងអេតមីន — QCM'
      : 'កម្មវិធី QCM វិញ្ញាសារតាមជំនាញ — Khmer QCM Mastery';
  }, [isAdminRoute]);

  // Sync browser back/forward button
  useEffect(() => {
    function handlePopState() {
      const next = getInitialRoute();
      setView(next);
      if (next === 'home') loadPublicData();
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loadPublicData]);

  useEffect(() => {
    loadPublicData();

    if (getAdminToken()) {
      api
        .checkAdminMe()
        .then((res) => setAdminUser(res.admin))
        .catch(() => setAdminToken(''))
        .finally(() => setCheckingAdmin(false));
    } else {
      setCheckingAdmin(false);
    }

    setOnUnauthorized(() => {
      setAdminUser(null);
    });
  }, [loadPublicData]);

  function pushRoute(path, targetView) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setView(targetView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleMute() {
    setMuted((prev) => {
      const next = !prev;
      localStorage.setItem('qcm_muted', next ? '1' : '0');
      return next;
    });
  }

  function handleStudentNameChange(val) {
    setStudentName(val);
    localStorage.setItem('qcm_student_name', val);
  }

  async function handleSelectMajor(major) {
    setSelectedMajor(major);
    setView('major');
    setLoadingExams(true);
    try {
      const res = await api.getMajorExams(major.id);
      setSelectedMajor(res.major);
      setMajorExams(res.exams);
    } catch {
      setMajorExams([]);
    } finally {
      setLoadingExams(false);
    }
  }

  async function handleStartExam(examId, { shuffleQuestions = false } = {}) {
    try {
      const fullExam = await api.getExam(examId);
      setActiveExam(fullExam);
      setShuffleQuiz(shuffleQuestions);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert(err.message || 'មិនអាចផ្ទុកវិញ្ញាសារបានទេ');
    }
  }

  function handleNavigate(target) {
    if (target === 'home') {
      loadPublicData();
      pushRoute('/', 'home');
      return;
    }
    if (target === 'history') {
      pushRoute('/history', 'history');
      return;
    }
    if (target === 'admin') {
      pushRoute('/admin', 'admin');
    }
  }

  function handleLogoutAdmin() {
    setAdminToken('');
    setAdminUser(null);
  }

  // ==============================================================
  // 1. DEDICATED ADMIN PORTAL (/admin) — Completely Separate Layout
  // ==============================================================
  if (isAdminRoute) {
    if (checkingAdmin) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm font-medium text-indigo-200">
          កំពុងផ្ទៀងផ្ទាត់គណនីអេតមីន...
        </div>
      );
    }

    if (!adminUser) {
      return (
        <AdminLoginPage
          onSuccess={(admin) => setAdminUser(admin)}
          onGoStudent={() => handleNavigate('home')}
        />
      );
    }

    return (
      <AdminDashboard
        adminUser={adminUser}
        voiceConfig={voiceConfig}
        onVoiceConfigChange={setVoiceConfig}
        onRefreshPublicData={loadPublicData}
        onLogoutAdmin={handleLogoutAdmin}
      />
    );
  }

  // ==============================================================
  // 2. DEDICATED STUDENT PORTAL (/) — Clean, No Admin UI Shown
  // ==============================================================
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FC] text-slate-900">
      <Navbar
        view={view}
        onNavigate={handleNavigate}
        muted={muted}
        onToggleMute={handleToggleMute}
      />

      <main className="flex-1 pb-12">
        {view === 'home' && (
          <MajorGrid
            majors={majors}
            loading={loadingMajors}
            onSelectMajor={handleSelectMajor}
            voiceConfig={voiceConfig}
            muted={muted}
          />
        )}

        {view === 'major' && selectedMajor && (
          <ExamList
            major={selectedMajor}
            exams={majorExams}
            loading={loadingExams}
            onBack={() => handleNavigate('home')}
            onStartExam={handleStartExam}
            studentName={studentName}
            onChangeStudentName={handleStudentNameChange}
          />
        )}

        {view === 'quiz' && activeExam && (
          <QuizPlayer
            exam={activeExam}
            shuffleQuestions={shuffleQuiz}
            studentName={studentName}
            voiceConfig={voiceConfig}
            muted={muted}
            onToggleMute={handleToggleMute}
            onGoHome={() => handleNavigate('home')}
            onExit={() => {
              if (selectedMajor) {
                handleSelectMajor(selectedMajor);
              } else {
                handleNavigate('home');
              }
            }}
          />
        )}

        {view === 'history' && <StudentHistory onGoHome={() => handleNavigate('home')} />}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-center text-xs text-slate-400">
        កម្មវិធី QCM វិញ្ញាសារតាមជំនាញ • រៀន និងហ្វឹកហាត់គ្រប់ពេលវេលា
      </footer>
    </div>
  );
}
