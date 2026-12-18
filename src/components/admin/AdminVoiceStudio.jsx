import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Mic,
  Square,
  Upload,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Play,
  Save,
} from 'lucide-react';
import { api } from '../../api/client';
import { playAnswerVoice, playAudioPreviewUrl } from '../../utils/audioPlayer';

function VoiceRecorderCard({ type, title, subtitle, hasCustom, currentUrl, onUploaded, onReset }) {
  const isCorrect = type === 'correct';
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  async function startRecording() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError('មិនអាចបើកមីក្រូហ្វូនបានទេ សូមអនុញ្ញាតសិទ្ធិ Microphone ឬផ្ទុកឯកសារសម្លេងជំនួស។');
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function saveRecording() {
    if (!recordedBlob) return;
    setUploading(true);
    setError('');
    try {
      const updated = await api.uploadCustomVoice(type, recordedBlob, `${type}-voice.webm`);
      setRecordedBlob(null);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl('');
      onUploaded(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const updated = await api.uploadCustomVoice(type, file, file.name);
      onUploaded(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className={`rounded-3xl border bg-white p-5 shadow-xs ${
        isCorrect ? 'border-emerald-200/90' : 'border-rose-200/90'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
              isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isCorrect ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
          </div>
          <div>
            <h3 className="font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => playAudioPreviewUrl(currentUrl)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
            isCorrect
              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
          }`}
        >
          <Volume2 className="h-3.5 w-3.5" />
          ស្តាប់បច្ចុប្បន្ន
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Recorder Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Mic className="h-4 w-4" />
            ថតសម្លេងផ្ទាល់
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white animate-pulse"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            ឈប់ថត (00:{String(seconds).padStart(2, '0')})
          </button>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Upload className="h-4 w-4" />
          ផ្ទុកឯកសារ (MP3/WAV)
          <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
        </label>

        {hasCustom && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ប្រើសម្លេងដើមវិញ
          </button>
        )}
      </div>

      {/* Recorded Preview Ready to Save */}
      {recordedUrl && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => playAudioPreviewUrl(recordedUrl)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              ស្តាប់សម្លេងដែលទើបថត
            </button>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={saveRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {uploading ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកសម្លេងនេះ'}
          </button>
        </div>
      )}

      <div className="mt-3 text-[11px] text-slate-400">
        ស្ថានភាព៖ {hasCustom ? 'កំពុងមានសម្លេងថតផ្ទាល់របស់អេតមីន' : 'ប្រើសម្លេងខ្មែរដើមរបស់កម្មវិធី'}
      </div>
    </div>
  );
}

export default function AdminVoiceStudio({ voiceConfig, onVoiceConfigChange }) {
  const [saving, setSaving] = useState(false);

  async function updateSettings(patch) {
    setSaving(true);
    try {
      const updated = await api.updateVoiceSettings(patch);
      onVoiceConfigChange(updated);
    } finally {
      setSaving(false);
    }
  }

  async function handleResetCustom(type) {
    const updated = await api.deleteCustomVoice(type);
    onVoiceConfigChange(updated);
  }

  const presets = [
    {
      key: 'female',
      label: 'សម្លេងខ្មែរស្រី (Sreymom Neural)',
      desc: 'សម្លេងខ្មែរច្បាស់លាស់ ធម្មជាតិ ភ្ជាប់មកជាស្រេចក្នុងកម្មវិធី',
      correct: voiceConfig?.defaultUrls?.female?.correct || '/audio/default-correct-female.mp3',
      wrong: voiceConfig?.defaultUrls?.female?.wrong || '/audio/default-wrong-female.mp3',
    },
    {
      key: 'male',
      label: 'សម្លេងខ្មែរប្រុស (Piseth Neural)',
      desc: 'សម្លេងខ្មែរបុរស ច្បាស់ ធ្ងន់ធ្ងរ ភ្ជាប់មកជាស្រេចក្នុងកម្មវិធី',
      correct: voiceConfig?.defaultUrls?.male?.correct || '/audio/default-correct-male.mp3',
      wrong: voiceConfig?.defaultUrls?.male?.wrong || '/audio/default-wrong-male.mp3',
    },
    {
      key: 'custom',
      label: 'សម្លេងថតផ្ទាល់ដោយអេតមីន (Custom)',
      desc: 'ប្រើសម្លេងដែលអេតមីនបានថត ឬផ្ទុកឡើងខាងក្រោម (បើមិនទាន់ថត នឹងប្រើសម្លេងស្រីជំនួស)',
      correct: voiceConfig?.correctUrl,
      wrong: voiceConfig?.wrongUrl,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Preset Selection */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ជ្រើសរើសសម្លេងនិយាយ «ត្រឹមត្រូវ» និង «ខុសហើយ»
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              កំណត់សម្លេងដែលឮនៅពេលសិស្សចុចជ្រើសរើសចម្លើយក្នុងកម្មវិធី QCM
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => playAnswerVoice(true, voiceConfig)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Volume2 className="h-4 w-4" />
              សាក «ត្រឹមត្រូវ»
            </button>
            <button
              type="button"
              onClick={() => playAnswerVoice(false, voiceConfig)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <Volume2 className="h-4 w-4" />
              សាក «ខុសហើយ»
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {presets.map((p) => {
            const active = voiceConfig?.preset === p.key;
            return (
              <div
                key={p.key}
                onClick={() => !saving && updateSettings({ preset: p.key })}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{p.label}</span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      active ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                    }`}
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{p.desc}</p>
                {p.key !== 'custom' && (
                  <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => playAudioPreviewUrl(p.correct)}
                      className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-200"
                    >
                      ▶ ត្រឹមត្រូវ
                    </button>
                    <button
                      type="button"
                      onClick={() => playAudioPreviewUrl(p.wrong)}
                      className="rounded-lg bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-200"
                    >
                      ▶ ខុសហើយ
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Chime Toggle */}
        <label className="mt-5 inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={voiceConfig?.playChime !== false}
            onChange={(e) => updateSettings({ playChime: e.target.checked })}
            className="h-4 w-4 rounded text-indigo-600"
          />
          បន្ថែមសម្លេងជួងស្រទន់ (Chime) ភ្ជាប់ជាមួយសម្លេងនិយាយខ្មែរ
        </label>
      </div>

      {/* Custom Voice Recorder Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <VoiceRecorderCard
          type="correct"
          title="ថតសម្លេង «ត្រឹមត្រូវ» ផ្ទាល់ខ្លួន"
          subtitle="ឮនៅពេលសិស្សចុចជ្រើសរើសចម្លើយត្រឹមត្រូវ"
          hasCustom={voiceConfig?.hasCustomCorrect}
          currentUrl={voiceConfig?.correctUrl}
          onUploaded={onVoiceConfigChange}
          onReset={() => handleResetCustom('correct')}
        />
        <VoiceRecorderCard
          type="wrong"
          title="ថតសម្លេង «ខុសហើយ» ផ្ទាល់ខ្លួន"
          subtitle="ឮនៅពេលសិស្សចុចជ្រើសរើសចម្លើយខុស"
          hasCustom={voiceConfig?.hasCustomWrong}
          currentUrl={voiceConfig?.wrongUrl}
          onUploaded={onVoiceConfigChange}
          onReset={() => handleResetCustom('wrong')}
        />
      </div>
    </div>
  );
}
