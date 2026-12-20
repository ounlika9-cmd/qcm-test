let currentAudio = null;
let audioCtx = null;
let playbackSeq = 0;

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
    osc.frequency.setValueAtTime(freq, now + idx * 0.065);

    const startTime = now + idx * 0.065;
    const endTime = startTime + (isCorrect ? 0.22 : 0.2);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(isCorrect ? 0.14 : 0.12, startTime + 0.02);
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
    const startTime = now + idx * 0.075;
    const endTime = startTime + (idx === notes.length - 1 ? 0.42 : 0.22);

    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.15, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(endTime + 0.02);
  });
}

function speakFallbackKhmer(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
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

function playSingleClip(url, fallbackText, seq, onFinish) {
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
      speakFallbackKhmer(fallbackText);
      if (onFinish) onFinish();
    }
  };

  audio.play().catch(() => {
    if (currentAudio === audio) currentAudio = null;
    if (seq === playbackSeq) {
      speakFallbackKhmer(fallbackText);
      if (onFinish) onFinish();
    }
  });
}

/**
 * Plays the configured Khmer voice ("ត្រឹមត្រូវ" or "ខុសហើយ") + optional chime.
 * If streak reaches a multiple of 5 (5, 10, 15...), chains the 5-streak praise clip right after!
 */
export function playAnswerVoice(
  isCorrect,
  voiceConfig,
  { muted = false, streak = 0, onStreakStart, onEnd } = {}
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

  const delay = shouldChime ? 70 : 0;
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
        }, shouldChime ? 120 : 40);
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

  const delay = shouldChime ? 160 : 0;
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
