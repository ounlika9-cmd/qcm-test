import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
  Clock,
  Lightbulb,
  Check,
  X,
} from 'lucide-react';
import { KHMER_OPTION_LETTERS } from '../utils/majorTheme';
import { playAnswerVoice, stopCurrentVoice } from '../utils/audioPlayer';
import { api } from '../api/client';

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function QuizPlayer({
  exam,
  shuffleQuestions = false,
  studentName,
  voiceConfig,
  muted,
  onToggleMute,
  onExit,
}) {
  const questions = useMemo(() => {
    const list = [...(exam?.questions || [])];
    if (shuffleQuestions) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }
    return list;
  }, [exam, shuffleQuestions]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [speakingState, setSpeakingState] = useState(null); // 'correct' | 'wrong' | null
  const [finished, setFinished] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const savedAttemptRef = useRef(false);

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedIndex !== null;
  const isCurrentCorrect =
    isAnswered && currentQuestion && selectedIndex === currentQuestion.correctIndex;

  // Timer
  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [finished]);

  useEffect(() => {
    return () => stopCurrentVoice();
  }, []);

  // Keyboard shortcuts (1-4 / A-D to answer, Enter to advance)
  useEffect(() => {
    if (finished) return;
    function onKeyDown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (!isAnswered && currentQuestion) {
        const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const idx = map[e.key.toLowerCase()];
        if (idx !== undefined && idx < currentQuestion.options.length) {
          handleSelectOption(idx);
        }
      } else if (isAnswered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        handleNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function triggerVoice(isCorrect) {
    setSpeakingState(isCorrect ? 'correct' : 'wrong');
    playAnswerVoice(isCorrect, voiceConfig, {
      muted,
      onEnd: () => setSpeakingState(null),
    });
  }

  function handleSelectOption(optionIdx) {
    if (isAnswered || !currentQuestion) return;
    const correct = optionIdx === currentQuestion.correctIndex;
    setSelectedIndex(optionIdx);

    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        questionText: currentQuestion.questionText,
        options: currentQuestion.options,
        selectedIndex: optionIdx,
        correctIndex: currentQuestion.correctIndex,
        explanation: currentQuestion.explanation,
        isCorrect: correct,
      },
    ]);

    triggerVoice(correct);
  }

  function handleNext() {
    stopCurrentVoice();
    setSpeakingState(null);
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedIndex(null);
    } else {
      setFinished(true);
    }
  }

  // Save attempt once finished
  useEffect(() => {
    if (!finished || savedAttemptRef.current || questions.length === 0) return;
    savedAttemptRef.current = true;
    const totalCorrect = answers.filter((a) => a.isCorrect).length;
    api
      .saveAttempt({
        examId: exam.id,
        studentName: studentName || 'សិស្ស',
        score: totalCorrect,
        total: questions.length,
        durationSeconds: elapsedSeconds,
      })
      .catch(() => {});
  }, [finished, answers, exam?.id, questions.length, studentName, elapsedSeconds]);

  function handleRestart() {
    stopCurrentVoice();
    savedAttemptRef.current = false;
    setCurrentIndex(0);
    setSelectedIndex(null);
    setAnswers([]);
    setSpeakingState(null);
    setElapsedSeconds(0);
    setFinished(false);
  }

  const liveScore = answers.filter((a) => a.isCorrect).length;

  if (!questions.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-slate-600">វិញ្ញាសារនេះមិនមានសំណួរទេ</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          ត្រឡប់ក្រោយ
        </button>
      </div>
    );
  }

  // ========================================================
  // FINISHED RESULT SCREEN
  // ========================================================
  if (finished) {
    const score = answers.filter((a) => a.isCorrect).length;
    const wrongCount = answers.length - score;
    const percent = Math.round((score / questions.length) * 100);

    let gradeLabel = 'ព្យាយាមហ្វឹកហាត់បន្ថែមទៀត!';
    let gradeColor = 'text-rose-600 bg-rose-50 border-rose-200';
    if (percent >= 85) {
      gradeLabel = 'ល្អប្រសើរណាស់! ពូកែមែនទែន';
      gradeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    } else if (percent >= 60) {
      gradeLabel = 'ល្អណាស់! បន្តព្យាយាមទៀត';
      gradeColor = 'text-blue-700 bg-blue-50 border-blue-200';
    }

    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-up">
        {/* Summary Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
          <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-6 py-8 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30">
              <Trophy className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-bold">លទ្ធផលវិញ្ញាសារ</h2>
            <p className="mt-1 text-sm text-blue-200">{exam.title}</p>

            <div className="mt-6 flex items-baseline justify-center gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-white">{percent}%</span>
            </div>
            <div className="mt-3 inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-1 text-sm font-medium text-blue-100">
              ពិន្ទុ៖ {score} / {questions.length} សំណួរ
            </div>
          </div>

          <div className="p-6">
            <div className={`rounded-2xl border px-4 py-3 text-center text-sm font-semibold ${gradeColor}`}>
              {gradeLabel}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-emerald-50 p-3.5">
                <div className="text-xl font-bold text-emerald-700">{score}</div>
                <div className="text-xs font-medium text-emerald-600">ត្រឹមត្រូវ</div>
              </div>
              <div className="rounded-2xl bg-rose-50 p-3.5">
                <div className="text-xl font-bold text-rose-700">{wrongCount}</div>
                <div className="text-xs font-medium text-rose-600">ខុស</div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3.5">
                <div className="text-xl font-bold text-slate-800">
                  {formatDuration(elapsedSeconds)}
                </div>
                <div className="text-xs font-medium text-slate-500">រយៈពេល</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <RotateCcw className="h-4 w-4" />
                ធ្វើវិញ្ញាសារម្តងទៀត
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                ត្រឡប់ទៅបញ្ជីវិញ្ញាសារ
              </button>
            </div>
          </div>
        </div>

        {/* Review Answers */}
        <div className="mt-8">
          <h3 className="text-lg font-bold text-slate-900">ពិនិត្យចម្លើយលម្អិត</h3>
          <div className="mt-4 space-y-4">
            {answers.map((ans, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                  ans.isCorrect ? 'border-emerald-200/80' : 'border-rose-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm font-bold text-slate-900 sm:text-base">
                    <span className="mr-2 text-blue-600">សំណួរទី {idx + 1}.</span>
                    {ans.questionText}
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      ans.isCorrect
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {ans.isCorrect ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> ត្រឹមត្រូវ
                      </>
                    ) : (
                      <>
                        <X className="h-3.5 w-3.5" /> ខុស
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-sm">
                  {ans.options.map((opt, oIdx) => {
                    const isRightOpt = oIdx === ans.correctIndex;
                    const isPickedWrong = oIdx === ans.selectedIndex && !ans.isCorrect;
                    let cls = 'border-slate-100 bg-slate-50/70 text-slate-600';
                    if (isRightOpt) cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium';
                    else if (isPickedWrong) cls = 'border-rose-300 bg-rose-50 text-rose-900 line-through';

                    return (
                      <div key={oIdx} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${cls}`}>
                        <span className="font-bold">
                          {KHMER_OPTION_LETTERS[oIdx] || String.fromCharCode(65 + oIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isRightOpt && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                        {isPickedWrong && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                      </div>
                    );
                  })}
                </div>

                {ans.explanation && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 sm:text-sm">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <span className="font-semibold">ការពន្យល់៖ </span>
                      {ans.explanation}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ========================================================
  // ACTIVE QUIZ SCREEN
  // ========================================================
  const progressPercent = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Top Quiz Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopCurrentVoice();
            onExit();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          ចាកចេញ
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200/80">
            <Clock className="h-3.5 w-3.5 text-blue-600" />
            {formatDuration(elapsedSeconds)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            ពិន្ទុ៖ {liveScore}/{questions.length}
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition ${
              muted
                ? 'border-slate-200 bg-slate-100 text-slate-400'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
            title={muted ? 'បើកសម្លេង' : 'បិទសម្លេង'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="truncate font-semibold text-slate-700">{exam.title}</span>
          <span className="shrink-0">
            សំណួរទី {currentIndex + 1} / {questions.length}
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div
        key={currentQuestion.id || currentIndex}
        className="mt-5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-md shadow-slate-200/40 sm:p-7 animate-fade-up"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
          <span>សំណួរទី {currentIndex + 1}</span>
          <span className="text-blue-300">•</span>
          <span>{exam.majorNameKm}</span>
        </div>

        <h2 className="mt-4 text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
          {currentQuestion.questionText}
        </h2>

        {/* Answer Options */}
        <div className="mt-6 space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const letter = KHMER_OPTION_LETTERS[idx] || String.fromCharCode(65 + idx);
            const isSelected = selectedIndex === idx;
            const isCorrectOpt = idx === currentQuestion.correctIndex;

            let cardStyle =
              'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800 cursor-pointer';
            let letterStyle = 'bg-slate-100 text-slate-700 group-hover:bg-blue-600 group-hover:text-white';
            let animClass = '';

            if (isAnswered) {
              if (isCorrectOpt) {
                cardStyle =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20 cursor-default';
                letterStyle = 'bg-emerald-600 text-white';
                if (isSelected) animClass = 'animate-answer-pop';
              } else if (isSelected && !isCorrectOpt) {
                cardStyle =
                  'border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-500/20 cursor-default';
                letterStyle = 'bg-rose-600 text-white';
                animClass = 'animate-answer-shake';
              } else {
                cardStyle = 'border-slate-200/70 bg-slate-50/50 text-slate-400 cursor-default';
                letterStyle = 'bg-slate-200/70 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`group flex w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-150 ${cardStyle} ${animClass}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors ${letterStyle}`}
                >
                  {letter}
                </span>
                <span className="flex-1 text-sm font-medium leading-relaxed sm:text-base">
                  {opt}
                </span>
                {isAnswered && isCorrectOpt && (
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                )}
                {isAnswered && isSelected && !isCorrectOpt && (
                  <XCircle className="h-6 w-6 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Voice Feedback Banner + Explanation */}
        {isAnswered && (
          <div className="mt-6 space-y-4 animate-fade-up">
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 ${
                isCurrentCorrect
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-3">
                {isCurrentCorrect ? (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white">
                    <XCircle className="h-6 w-6" />
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 text-base font-extrabold sm:text-lg">
                    <span>{isCurrentCorrect ? 'ត្រឹមត្រូវ!' : 'ខុសហើយ!'}</span>
                    {speakingState && (
                      <span className="inline-flex h-4 items-end gap-0.5">
                        <span
                          className={`sound-bar w-1 h-4 rounded-full ${
                            isCurrentCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        <span
                          className={`sound-bar-2 w-1 h-4 rounded-full ${
                            isCurrentCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        <span
                          className={`sound-bar-3 w-1 h-4 rounded-full ${
                            isCurrentCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                      </span>
                    )}
                  </div>
                  {!isCurrentCorrect && (
                    <div className="text-xs font-medium text-rose-700 sm:text-sm">
                      ចម្លើយដែលត្រឹមត្រូវគឺជម្រើស{' '}
                      <span className="font-bold">
                        {KHMER_OPTION_LETTERS[currentQuestion.correctIndex] ||
                          String.fromCharCode(65 + currentQuestion.correctIndex)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerVoice(isCurrentCorrect)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isCurrentCorrect
                    ? 'bg-emerald-600/15 text-emerald-800 hover:bg-emerald-600/25'
                    : 'bg-rose-600/15 text-rose-800 hover:bg-rose-600/25'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                ស្តាប់ម្តងទៀត
              </button>
            </div>

            {currentQuestion.explanation && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-950">
                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <div className="font-bold text-amber-900">ការពន្យល់បន្ថែម</div>
                  <p className="mt-0.5 leading-relaxed">{currentQuestion.explanation}</p>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
              >
                <span>
                  {currentIndex + 1 < questions.length ? 'សំណួរបន្ទាប់' : 'មើលលទ្ធផលសរុប'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
