import { KHMER_OPTION_LETTERS } from './majorTheme';

let currentAudio = null;
let audioCtx = null;
let playbackSeq = 0;
const prefetchedTtsUrls = new Set();

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a gentle, crisp chime right alongside the Khmer voice.
 */
export function playChimeSound(isCorrect) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = isCorrect ? [523.25, 659.25, 783.99] : [311.13, 246.94];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCorrect ? 'sine' : 'triangle';
    const startTime = now + idx * 0.05;
    const endTime = startTime + 0.14;

    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(isCorrect ? 0.1 : 0.08, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(endTime + 0.02);
  });
}

/**
 * Plays an uplifting fanfare chime for 5-in-a-row streak or passing quiz results.
 */
export function playCelebrationFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startTime = now + idx * 0.06;
    const endTime = startTime + (idx === notes.length - 1 ? 0.26 : 0.15);

    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(endTime + 0.02);
  });
}

function speakFallbackKhmer(text) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'km-KH';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis error
  }
}

export function stopCurrentVoice() {
  playbackSeq += 1;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function cleanSpeechPunctuation(str) {
  return String(str || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[។!?]+$/g, '');
}

/**
 * Formats a QCM question + options + closing prompt into natural Khmer speech text.
 */
export function formatQuestionSpeechText(questionText, options = []) {
  const qPart = cleanSpeechPunctuation(questionText);
  const optionParts = (options || []).map((opt, idx) => {
    const letter = KHMER_OPTION_LETTERS[idx] || String.fromCharCode(65 + idx);
    return `${letter}៖ ${cleanSpeechPunctuation(opt)}`;
  });

  if (!qPart && optionParts.length === 0) return '';
  const body = [qPart, ...optionParts].filter(Boolean).join('។ ');
  return `${body}។ សូមជ្រើសរើសចម្លើយ`;
}

/**
 * Formats the wrong-answer correction speech: "ចម្លើយគឺ <letter>។ <correctOption>"
 */
export function formatCorrectionSpeechText(correctIndex, options = []) {
  const letter = KHMER_OPTION_LETTERS[correctIndex] || String.fromCharCode(65 + correctIndex);
  const answerText = cleanSpeechPunctuation(options?.[correctIndex] || '');
  if (!answerText) return `ចម្លើយគឺ ${letter}`;
  return `ចម្លើយគឺ ${letter}។ ${answerText}`;
}

export function buildTtsUrl(text, voiceConfig) {
  const voice = voiceConfig?.preset === 'male' ? 'male' : 'female';
  return `/api/tts?voice=${voice}&text=${encodeURIComponent(String(text || '').trim())}`;
}

export function prefetchTts(text, voiceConfig) {
  if (typeof window === 'undefined' || !text) return;
  const url = buildTtsUrl(text, voiceConfig);
  if (prefetchedTtsUrls.has(url)) return;
  if (prefetchedTtsUrls.size > 60) {
    const first = prefetchedTtsUrls.values().next().value;
    prefetchedTtsUrls.delete(first);
  }
  prefetchedTtsUrls.add(url);
  fetch(url).catch(() => {});
}

function playSingleClip(
  url,
  fallbackText,
  seq,
  onFinish,
  { allowSpeechFallback = true, onBlocked } = {}
) {
  if (seq !== playbackSeq) return;
  const finalUrl = url.includes('/api/voice-file/')
    ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`
    : url;

  const audio = new Audio(finalUrl);
  audio.volume = 1.0;
  currentAudio = audio;

  audio.onended = () => {
    if (currentAudio === audio) currentAudio = null;
    if (seq === playbackSeq && onFinish) onFinish();
  };

  audio.onerror = () => {
    if (currentAudio === audio) currentAudio = null;
    if (seq === playbackSeq) {
      if (allowSpeechFallback && fallbackText) {
        speakFallbackKhmer(fallbackText);
      }
      if (onFinish) onFinish();
    }
  };

  audio.play().catch((err) => {
    if (currentAudio === audio) currentAudio = null;
    if (seq !== playbackSeq) return;
    if (err?.name === 'NotAllowedError' && onBlocked) {
      onBlocked();
      return;
    }
    if (allowSpeechFallback && fallbackText) {
      speakFallbackKhmer(fallbackText);
    }
    if (onFinish) onFinish();
  });
}

/**
 * Speaks the question + choices + "សូមជ្រើសរើសចម្លើយ" via the Khmer TTS endpoint.
 */
export function playQuestionVoice(
  questionText,
  options,
  voiceConfig,
  { muted = false, onStart, onEnd, onBlocked } = {}
) {
  if (muted) {
    stopCurrentVoice();
    if (onEnd) onEnd();
    return;
  }

  const speechText = formatQuestionSpeechText(questionText, options);
  if (!speechText) {
    if (onEnd) onEnd();
    return;
  }

  stopCurrentVoice();
  const seq = playbackSeq;
  if (onStart) onStart();

  const ttsUrl = buildTtsUrl(speechText, voiceConfig);
  playSingleClip(ttsUrl, '', seq, onEnd, {
    allowSpeechFallback: false,
    onBlocked,
  });
}

/**
 * Plays the configured Khmer voice ("ត្រឹមត្រូវ" or "ខុសហើយ") + optional chime.
 * - On wrong answers with correctionText: chains "ចម្លើយគឺ ..." right after "ខុសហើយ!".
 * - On 5-in-a-row streak: chains the 5-streak praise clip right after "ត្រឹមត្រូវ!".
 */
export function playAnswerVoice(
  isCorrect,
  voiceConfig,
  {
    muted = false,
    streak = 0,
    correctionText = '',
    onStreakStart,
    onCorrectionStart,
    onEnd,
  } = {}
) {
  if (muted) {
    if (onEnd) onEnd();
    return;
  }

  stopCurrentVoice();
  const seq = playbackSeq;

  const shouldChime = voiceConfig?.playChime !== false;
  if (shouldChime) {
    playChimeSound(isCorrect);
  }

  const baseUrl = isCorrect
    ? voiceConfig?.correctUrl || '/audio/default-correct-female.mp3'
    : voiceConfig?.wrongUrl || '/audio/default-wrong-female.mp3';

  const fallbackText = isCorrect ? 'ត្រឹមត្រូវ' : 'ខុសហើយ';
  const hasFiveStreak = isCorrect && streak > 0 && streak % 5 === 0;
  const streak5Url = voiceConfig?.streak5Url || '/audio/streak5-female.mp3';
  const hasCorrection = !isCorrect && Boolean(correctionText);

  if (hasCorrection) {
    prefetchTts(correctionText, voiceConfig);
  }

  const delay = shouldChime ? 200 : 0;
  setTimeout(() => {
    if (seq !== playbackSeq) return;
    playSingleClip(baseUrl, fallbackText, seq, () => {
      if (hasFiveStreak && seq === playbackSeq) {
        if (shouldChime) playCelebrationFanfare();
        if (onStreakStart) onStreakStart();
        setTimeout(() => {
          playSingleClip(
            streak5Url,
            'អស្ចារ្យណាស់! ធ្វើបានល្អជាប់គ្នាប្រាំដង!',
            seq,
            onEnd
          );
        }, shouldChime ? 280 : 60);
      } else if (hasCorrection && seq === playbackSeq) {
        if (onCorrectionStart) onCorrectionStart();
        const correctionUrl = buildTtsUrl(correctionText, voiceConfig);
        setTimeout(() => {
          playSingleClip(correctionUrl, '', seq, onEnd, {
            allowSpeechFallback: false,
          });
        }, 120);
      } else if (onEnd) {
        onEnd();
      }
    });
  }, delay);
}

/**
 * Plays spoken Khmer analysis at the end of a quiz based on percentage score.
 */
export function playResultAnalysisVoice(percent, voiceConfig, { muted = false, onEnd } = {}) {
  if (muted) {
    if (onEnd) onEnd();
    return;
  }

  stopCurrentVoice();
  const seq = playbackSeq;

  const shouldChime = voiceConfig?.playChime !== false;
  let clipUrl;
  let fallbackText;

  if (percent < 60) {
    clipUrl = voiceConfig?.resultEncourageUrl || '/audio/result-encourage-female.mp3';
    fallbackText =
      'លទ្ធផលរបស់អ្នកនៅក្រោមហុកសិបភាគរយ។ សូមប្រឹងប្រែងសិក្សា និងហ្វឹកហាត់បន្ថែមទៀត!';
    if (shouldChime) playChimeSound(false);
  } else if (percent >= 85) {
    clipUrl = voiceConfig?.resultExcellentUrl || '/audio/result-excellent-female.mp3';
    fallbackText =
      'អស្ចារ្យបំផុត! សូមអបអរសាទរ និងត្រេកអរយ៉ាងខ្លាំងជាមួយនឹងសមិទ្ធិផលដ៏ឆ្នើមរបស់អ្នក។';
    if (shouldChime) playCelebrationFanfare();
  } else {
    clipUrl = voiceConfig?.resultPraiseUrl || '/audio/result-praise-female.mp3';
    fallbackText =
      'សូមអបអរសាទរ! លទ្ធផលរបស់អ្នកលើសហុកសិបភាគរយហើយ។ ពិតជាគួរឱ្យសរសើរ និងត្រេកអរជាមួយនឹងសមិទ្ធិផលដ៏ល្អរបស់អ្នកណាស់!';
    if (shouldChime) playCelebrationFanfare();
  }

  const delay = shouldChime ? 260 : 0;
  setTimeout(() => {
    if (seq !== playbackSeq) return;
    playSingleClip(clipUrl, fallbackText, seq, onEnd);
  }, delay);
}

export function playAudioPreviewUrl(url) {
  stopCurrentVoice();
  const finalUrl = url.includes('/api/voice-file/')
    ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`
    : url;
  const audio = new Audio(finalUrl);
  audio.volume = 1.0;
  currentAudio = audio;
  audio.play().catch(() => {});
  return audio;
}
