let currentAudio = null;
let audioCtx = null;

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

function speakFallbackKhmer(isCorrect) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(isCorrect ? 'ត្រឹមត្រូវ' : 'ខុសហើយ');
    utter.lang = 'km-KH';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis error
  }
}

export function stopCurrentVoice() {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
}

/**
 * Plays the configured Khmer voice ("ត្រឹមត្រូវ" or "ខុសហើយ") + optional chime.
 */
export function playAnswerVoice(isCorrect, voiceConfig, { muted = false, onEnd } = {}) {
  if (muted) {
    if (onEnd) onEnd();
    return;
  }

  stopCurrentVoice();

  const shouldChime = voiceConfig?.playChime !== false;
  if (shouldChime) {
    playChimeSound(isCorrect);
  }

  const baseUrl = isCorrect
    ? voiceConfig?.correctUrl || '/audio/default-correct-female.mp3'
    : voiceConfig?.wrongUrl || '/audio/default-wrong-female.mp3';

  const url = baseUrl.includes('/api/voice-file/')
    ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}t=${Date.now()}`
    : baseUrl;

  const audio = new Audio(url);
  audio.volume = 1.0;
  currentAudio = audio;

  audio.onended = () => {
    if (currentAudio === audio) currentAudio = null;
    if (onEnd) onEnd();
  };

  audio.onerror = () => {
    if (currentAudio === audio) currentAudio = null;
    speakFallbackKhmer(isCorrect);
    if (onEnd) onEnd();
  };

  // Start voice smoothly right after the initial chime attack (60ms) or immediately
  const delay = shouldChime ? 70 : 0;
  setTimeout(() => {
    if (currentAudio !== audio) return;
    audio.play().catch(() => {
      speakFallbackKhmer(isCorrect);
      if (onEnd) onEnd();
    });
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
