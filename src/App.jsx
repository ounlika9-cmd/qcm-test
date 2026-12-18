import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import MajorGrid from './components/MajorGrid';
import ExamList from './components/ExamList';
import QuizPlayer from './components/QuizPlayer';
import StudentHistory from './components/StudentHistory';
import AdminLoginModal from './components/AdminLoginModal';
import AdminDashboard from './components/admin/AdminDashboard';
import { api, getAdminToken, setAdminToken, setOnUnauthorized } from './api/client';

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'major' | 'quiz' | 'history' | 'admin'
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

  // Admin auth state
  const [adminUser, setAdminUser] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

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

  useEffect(() => {
    loadPublicData();

    // Restore admin session if token exists
    if (getAdminToken()) {
      api
        .checkAdminMe()
        .then((res) => setAdminUser(res.admin))
        .catch(() => setAdminToken(''));
    }

    setOnUnauthorized(() => {
      setAdminUser(null);
      setView((prev) => (prev === 'admin' ? 'home' : prev));
      setLoginModalOpen(true);
    });
  }, [loadPublicData]);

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
    if (target === 'admin') {
      if (adminUser) {
        setView('admin');
      } else {
        setLoginModalOpen(true);
      }
      return;
    }
    if (target === 'home') {
      loadPublicData();
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogoutAdmin() {
    setAdminToken('');
    setAdminUser(null);
    if (view === 'admin') {
      setView('home');
      loadPublicData();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FC] text-slate-900">
      <Navbar
        view={view}
        onNavigate={handleNavigate}
        muted={muted}
        onToggleMute={handleToggleMute}
        adminUser={adminUser}
        onOpenAdminLogin={() => setLoginModalOpen(true)}
        onLogoutAdmin={handleLogoutAdmin}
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

        {view === 'admin' && adminUser && (
          <AdminDashboard
            adminUser={adminUser}
            voiceConfig={voiceConfig}
            onVoiceConfigChange={setVoiceConfig}
            onRefreshPublicData={loadPublicData}
            onBackToStudent={() => handleNavigate('home')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-center text-xs text-slate-400">
        កម្មវិធី QCM វិញ្ញាសារតាមជំនាញ • រក្សាសិទ្ធិ និងដំណើរការផ្ទាល់លើម៉ាស៊ីនរបស់អ្នក
      </footer>

      <AdminLoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={(admin) => {
          setAdminUser(admin);
          setLoginModalOpen(false);
          setView('admin');
        }}
      />
    </div>
  );
}
