import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  ScanLine,
  FileText,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  Save,
  X,
  RefreshCw,
  FileUp,
  Settings,
} from 'lucide-react';
import { api } from '../../api/client';
import { KHMER_OPTION_LETTERS } from '../../utils/majorTheme';

const SAMPLE_PASTE_TEXT = `វិញ្ញាសារសាកល្បង ចំណេះដឹងទូទៅ និងបច្ចេកវិទ្យា

១. តើទីក្រុងភ្នំពេញស្ថិតនៅត្រង់ចំណុចប្រសព្វនៃទន្លេចំនួនប៉ុន្មាន?
ក. ២ ទន្លេ
ខ. ៣ ទន្លេ
គ. ៤ ទន្លេ (ចតុមុខ) *
ឃ. ៥ ទន្លេ
ពន្យល់៖ រាជធានីភ្នំពេញស្ថិតនៅប្រសព្វទន្លេបួនមុខ (ចតុមុខ) គឺទន្លេមេគង្គលើ ទន្លេមេគង្គក្រោម ទន្លេបាសាក់ និងទន្លេសាប។

២. តើពាក្យកាត់ «CPU» ក្នុងកុំព្យូទ័រមានន័យពេញថាអ្វី?
A. Central Processing Unit *
B. Computer Personal Unit
C. Central Program Utility
D. Control Panel User
ពន្យល់៖ CPU មកពី Central Processing Unit ដែលជាខួរក្បាលគណនាស្នូលរបស់កុំព្យូទ័រ។`;

async function compressImageForUpload(file, maxDim = 1600, quality = 0.85) {
  if (!file || !file.type.startsWith('image/') || file.size < 900 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
          } else {
            resolve(
              new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' })
            );
          }
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function AdminScanner({
  majors,
  hasGeminiKey,
  onExamSaved,
  onGoToSettings,
}) {
  const [mode, setMode] = useState(hasGeminiKey ? 'ai' : 'ocr'); // 'ai' | 'ocr' | 'paste'
  const [files, setFiles] = useState([]); // { file, previewUrl, isPdf, name }
  const [hint, setHint] = useState('');
  const [ocrLang, setOcrLang] = useState('khm+eng');
  const [rawText, setRawText] = useState('');

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Scan execution state
  const [scanning, setScanning] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [scanError, setScanError] = useState('');
  const [scanSuccessMsg, setScanSuccessMsg] = useState('');

  // Staging exam editor state
  const [selectedMajorId, setSelectedMajorId] = useState(majors[0]?.id || '');
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [difficulty, setDifficulty] = useState('មធ្យម');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [published, setPublished] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);

  useEffect(() => {
    if (!selectedMajorId && majors.length > 0) {
      setSelectedMajorId(majors[0].id);
    }
  }, [majors, selectedMajorId]);

  useEffect(() => {
    return () => {
      stopCamera();
      files.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    };
  }, []);

  function addFiles(fileList) {
    const arr = Array.from(fileList || []);
    const next = arr.map((file) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      return {
        file,
        name: file.name,
        isPdf,
        previewUrl: isPdf ? '' : URL.createObjectURL(file),
      };
    });
    setFiles((prev) => [...prev, ...next].slice(0, 10));
    setScanError('');
  }

  function removeFile(idx) {
    setFiles((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(idx, 1);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return copy;
    });
    if (activePreviewIdx >= idx && activePreviewIdx > 0) {
      setActivePreviewIdx((i) => i - 1);
    }
  }

  async function startCamera(nextFacing = facingMode) {
    setCameraError('');
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err) {
      setCameraError(
        'មិនអាចបើកកាមេរ៉ាបានទេ សូមអនុញ្ញាតសិទ្ធិកាមេរ៉ាលើ Browser ឬប្រើប៊ូតុង Upload រូបភាពជំនួស។'
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `scan-camera-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        addFiles([captured]);
      },
      'image/jpeg',
      0.92
    );
  }

  async function handleRunScan() {
    setScanError('');
    setScanSuccessMsg('');

    if (mode === 'paste') {
      if (!rawText.trim()) {
        setScanError('សូមបញ្ចូល ឬបិទភ្ជាប់អត្ថបទវិញ្ញាសារជាមុនសិន');
        return;
      }
      setScanning(true);
      try {
        const res = await api.parseRawText(rawText);
        if (!res.questions?.length) {
          setScanError(
            'រកមិនឃើញទម្រង់សំណួរ QCM ទេ។ សូមពិនិត្យថាមានលេខសំណួរ (ឧ. ១. ឬ 1.) និងជម្រើស (ក. ខ. គ. ឃ. ឬ A. B. C. D.)។'
          );
        } else {
          if (res.suggestedTitle && !examTitle) setExamTitle(res.suggestedTitle);
          setQuestions(res.questions);
          setScanSuccessMsg(`បំប្លែងបាន ${res.questions.length} សំណួរដោយជោគជ័យ! សូមពិនិត្យមុនរក្សាទុក។`);
        }
      } catch (err) {
        setScanError(err.message);
      } finally {
        setScanning(false);
      }
      return;
    }

    if (files.length === 0) {
      setScanError('សូមថតរូប ឬជ្រើសរើសរូបភាព/PDF វិញ្ញាសារជាមុនសិន');
      return;
    }

    if (mode === 'ai') {
      setScanning(true);
      setProgressText('កំពុងរៀបចំរូបភាព និងផ្ញើទៅ Gemini AI ដើម្បីអាន និងស្រង់សំណួរ QCM...');
      setProgressPct(45);
      try {
        const preparedFiles = await Promise.all(
          files.map((f) => (f.isPdf ? f.file : compressImageForUpload(f.file)))
        );
        const res = await api.scanWithAi(preparedFiles, hint);
        if (!res.questions?.length) {
          setScanError('AI មិនរកឃើញសំណួរ QCM ក្នុងឯកសារនេះទេ សូមសាកល្បងរូបភាពច្បាស់ជាងនេះ');
        } else {
          if (res.suggestedTitle) setExamTitle(res.suggestedTitle);
          setQuestions(res.questions);
          setScanSuccessMsg(
            `ស្កេនដោយ AI (${res.modelUsed}) សម្រេចបាន ${res.questions.length} សំណួរ! សូមផ្ទៀងផ្ទាត់មុនរក្សាទុក។`
          );
        }
      } catch (err) {
        setScanError(err.message);
      } finally {
        setScanning(false);
        setProgressPct(0);
      }
      return;
    }

    // Offline Tesseract OCR mode
    setScanning(true);
    setProgressText('កំពុងចាប់ផ្តើមស្កេន OCR...');
    setProgressPct(5);
    try {
      const { runOfflineOcr } = await import('../../utils/localOcr');
      const extractedText = await runOfflineOcr(
        files.map((f) => f.file),
        {
          lang: ocrLang,
          onProgress: (txt, pct) => {
            setProgressText(txt);
            setProgressPct(pct);
          },
        }
      );
      setRawText(extractedText);
      const parsed = await api.parseRawText(extractedText);
      if (parsed.suggestedTitle && !examTitle) setExamTitle(parsed.suggestedTitle);
      if (parsed.questions?.length) {
        setQuestions(parsed.questions);
        setScanSuccessMsg(
          `OCR អាន និងបំប្លែងបាន ${parsed.questions.length} សំណួរ! អ្នកអាចកែសម្រួលអក្សរ និងជ្រើសចម្លើយត្រឹមត្រូវខាងក្រោម។`
        );
      } else {
        setScanError(
          'OCR បានអានអក្សររួចហើយ ប៉ុន្តែមិនអាចបំបែកជាសំណួរស្វ័យប្រវត្តិបានពេញលេញ។ សូមពិនិត្យអត្ថបទ OCR ខាងក្រោម ហើយកែសម្រួលរួចចុចបំប្លែងម្តងទៀត ឬប្រើ AI Gemini។'
        );
      }
    } catch (err) {
      setScanError(err.message || 'ការស្កេន OCR មានបញ្ហា');
    } finally {
      setScanning(false);
    }
  }

  // Question editing helpers
  function updateQuestion(idx, patch) {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function updateOption(qIdx, oIdx, value) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const options = [...q.options];
        options[oIdx] = value;
        return { ...q, options };
      })
    );
  }

  function addOption(qIdx) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx && q.options.length < 6 ? { ...q, options: [...q.options, ''] } : q))
    );
  }

  function removeOption(qIdx, oIdx) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const options = q.options.filter((_, idx) => idx !== oIdx);
        let correctIndex = q.correctIndex;
        if (correctIndex === oIdx) correctIndex = 0;
        else if (correctIndex > oIdx) correctIndex -= 1;
        return { ...q, options, correctIndex };
      })
    );
  }

  function addBlankQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        questionText: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: '',
        answerSource: 'marked',
      },
    ]);
  }

  function removeQuestion(idx) {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveExam() {
    setScanError('');
    if (!selectedMajorId) {
      setScanError('សូមជ្រើសរើសជំនាញសម្រាប់វិញ្ញាសារនេះ');
      return;
    }
    if (!examTitle.trim()) {
      setScanError('សូមបញ្ចូលចំណងជើងវិញ្ញាសារ');
      return;
    }
    if (questions.length === 0) {
      setScanError('មិនទាន់មានសំណួរសម្រាប់រក្សាទុកទេ');
      return;
    }

    setSaving(true);
    try {
      const sourceType = mode === 'ai' ? 'ai_scan' : mode === 'ocr' ? 'ocr_scan' : 'text_import';
      await api.createExam({
        majorId: Number(selectedMajorId),
        title: examTitle.trim(),
        description: examDesc.trim(),
        difficulty,
        timeLimitMinutes: Number(timeLimitMinutes || 0),
        sourceType,
        published,
        questions,
      });

      setScanSuccessMsg('រក្សាទុកវិញ្ញាសារចូលក្នុងកម្មវិធីបានជោគជ័យ! សិស្សអាចចូលធ្វើតេស្តបានភ្លាមៗ។');
      setQuestions([]);
      setExamTitle('');
      setExamDesc('');
      setFiles([]);
      setRawText('');
      if (onExamSaved) onExamSaved();
    } catch (err) {
      setScanError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const previewableFiles = files.filter((f) => !f.isPdf && f.previewUrl);

  return (
    <div className="space-y-6">
      {/* Scanner Mode Selector Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ស្កេនដាក់វិញ្ញាសារ QCM ចូលកម្មវិធី
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              ថតរូបក្រដាសវិញ្ញាសារ, ផ្ទុកឡើងរូបភាព/PDF ឬបិទភ្ជាប់អត្ថបទ ដើម្បីបំប្លែងជាសំណួរ QCM ស្វ័យប្រវត្តិ
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('ai')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                mode === 'ai'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              ស្កេន AI (ច្បាស់បំផុត)
            </button>
            <button
              type="button"
              onClick={() => setMode('ocr')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                mode === 'ocr'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScanLine className="h-4 w-4" />
              OCR ក្រៅបណ្តាញ
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                mode === 'paste'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-4 w-4" />
              បិទភ្ជាប់អត្ថបទ
            </button>
          </div>
        </div>

        {/* Warning if AI mode without API key */}
        {mode === 'ai' && !hasGeminiKey && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <span className="font-bold">មិនទាន់បានបញ្ចូល Gemini API Key ទេ!</span>{' '}
                សូមបញ្ចូល API Key នៅក្នុង «ការកំណត់» ដើម្បីស្កេនរូបភាព/PDF ខ្មែរដោយ AI ឬប្តូរទៅប្រើ{' '}
                <button
                  type="button"
                  onClick={() => setMode('ocr')}
                  className="font-bold underline"
                >
                  OCR ក្រៅបណ្តាញ
                </button>{' '}
                ដែលមិនបាច់ប្រើ API Key។
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToSettings}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <Settings className="h-3.5 w-3.5" />
              ដាក់ API Key
            </button>
          </div>
        )}

        {/* FILE / CAMERA INPUT AREA (AI & OCR modes) */}
        {mode !== 'paste' ? (
          <div className="mt-5 space-y-4">
            {/* Live Camera Panel */}
            {cameraOpen && (
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-3">
                <div className="relative mx-auto max-w-xl overflow-hidden rounded-xl bg-black">
                  <video
                    ref={videoRef}
                    playsInline
                    autoPlay
                    muted
                    className="max-h-96 w-full object-contain"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-600"
                  >
                    <Camera className="h-4 w-4" />
                    ថតយកទំព័រនេះ ({files.length} រូប)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = facingMode === 'environment' ? 'user' : 'environment';
                      setFacingMode(next);
                      startCamera(next);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    ប្តូរកាមេរ៉ា
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <X className="h-4 w-4" />
                    បិទកាមេរ៉ា
                  </button>
                </div>
              </div>
            )}

            {cameraError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                {cameraError}
              </div>
            )}

            {/* Upload Dropzone & Camera Trigger */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 sm:col-span-2">
                <Upload className="h-8 w-8 text-indigo-500 transition group-hover:scale-110" />
                <div className="mt-2 text-sm font-bold text-slate-800">
                  ចុចជ្រើសរើសរូបភាព ឬឯកសារ PDF វិញ្ញាសារ
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  គាំទ្រ JPG, PNG, WEBP, PDF (អាចជ្រើសបានដល់ ១០ ទំព័រក្នុងម្តង)
                </div>
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => (cameraOpen ? stopCamera() : startCamera())}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-slate-200 bg-white p-6 text-center transition hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <Camera className="h-6 w-6" />
                </div>
                <div className="mt-2.5 text-sm font-bold text-slate-800">
                  {cameraOpen ? 'បិទកាមេរ៉ា' : 'បើកកាមេរ៉ាថតផ្ទាល់'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">ថតក្រដាសវិញ្ញាសារដោយផ្ទាល់</div>
              </button>
            </div>

            {/* Uploaded Files Queue */}
            {files.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1">
                {files.map((item, idx) => (
                  <div
                    key={idx}
                    className="group relative flex h-24 w-24 flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                  >
                    {item.isPdf ? (
                      <div className="flex flex-col items-center p-2 text-center">
                        <FileUp className="h-7 w-7 text-rose-500" />
                        <span className="mt-1 line-clamp-2 text-[10px] font-medium text-slate-600">
                          {item.name}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-1 text-white opacity-90 hover:bg-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <span className="absolute bottom-1 left-1 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Extra options per scan mode */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              {mode === 'ai' ? (
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    កំណត់ចំណាំជំនួយដល់ AI (ស្រេចចិត្ត)
                  </label>
                  <input
                    type="text"
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                    placeholder="ឧ. ចម្លើយត្រឹមត្រូវមានគូសរង្វង់ ឬជាវិញ្ញាសារជំនាញពេទ្យ..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    ភាសាសម្រាប់ OCR
                  </label>
                  <select
                    value={ocrLang}
                    onChange={(e) => setOcrLang(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="khm+eng">ភាសាខ្មែរ + អង់គ្លេស (khm+eng)</option>
                    <option value="khm">ភាសាខ្មែរសុទ្ធ (khm)</option>
                    <option value="eng">ភាសាអង់គ្លេស (eng)</option>
                    <option value="fra+eng">បារាំង + អង់គ្លេស (fra+eng)</option>
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={scanning || files.length === 0}
                onClick={handleRunScan}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mode === 'ai' ? <Sparkles className="h-4 w-4" /> : <ScanLine className="h-4 w-4" />}
                {scanning ? 'កំពុងស្កេន...' : mode === 'ai' ? 'ចាប់ផ្តើមស្កេនដោយ AI' : 'ចាប់ផ្តើមស្កេន OCR'}
              </button>
            </div>
          </div>
        ) : (
          /* PASTE TEXT MODE */
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                បិទភ្ជាប់អត្ថបទវិញ្ញាសារ QCM (ដាក់សញ្ញា * ឬ (ត្រូវ) នៅជម្រើសត្រឹមត្រូវ)
              </label>
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_PASTE_TEXT)}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                បញ្ចូលគំរូសាកល្បង
              </button>
            </div>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`១. សំណួរទីមួយ...\nក. ជម្រើសទី ១\nខ. ជម្រើសទី ២ *\nគ. ជម្រើសទី ៣\nឃ. ជម្រើសទី ៤`}
              className="w-full rounded-2xl border border-slate-200 p-4 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={scanning || !rawText.trim()}
                onClick={handleRunScan}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {scanning ? 'កំពុងបំប្លែង...' : 'បំប្លែងជាសំណួរ QCM'}
              </button>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        {scanning && (
          <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-800">
              <span>{progressText || 'កំពុងដំណើរការ...'}</span>
              {progressPct > 0 && <span>{progressPct}%</span>}
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-200">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${Math.max(15, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        {/* Feedback Banners */}
        {scanError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{scanError}</span>
          </div>
        )}

        {scanSuccessMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <span>{scanSuccessMsg}</span>
          </div>
        )}

        {/* Editable raw OCR text fallback if OCR ran */}
        {mode === 'ocr' && rawText && (
          <details className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <summary className="cursor-pointer text-xs font-bold text-slate-700">
              មើល និងកែអត្ថបទដើមដែល OCR អានបាន (រួចបំប្លែងម្តងទៀត)
            </summary>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await api.parseRawText(rawText);
                if (res.questions?.length) {
                  setQuestions(res.questions);
                  setScanError('');
                  setScanSuccessMsg(`បំប្លែងឡើងវិញបាន ${res.questions.length} សំណួរ!`);
                }
              }}
              className="mt-2 rounded-xl bg-slate-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              បំប្លែងពីអត្ថបទនេះឡើងវិញ
            </button>
          </details>
        )}
      </div>

      {/* ========================================================= */}
      {/* STAGING REVIEW & EDIT QUEUE BEFORE SAVING TO APP          */}
      {/* ========================================================= */}
      {questions.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-fade-up">
          {/* Left Sticky Image Reference if images exist */}
          {previewableFiles.length > 0 && (
            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    រូបភាពវិញ្ញាសារដើមសម្រាប់ផ្ទៀងផ្ទាត់
                  </span>
                  <span className="text-xs text-slate-400">
                    {activePreviewIdx + 1}/{previewableFiles.length}
                  </span>
                </div>
                <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-100 bg-slate-900">
                  <img
                    src={previewableFiles[activePreviewIdx]?.previewUrl}
                    alt="Scanned page"
                    className="max-h-[460px] w-full object-contain"
                  />
                </div>
                {previewableFiles.length > 1 && (
                  <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                    {previewableFiles.map((pf, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActivePreviewIdx(i)}
                        className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 ${
                          i === activePreviewIdx ? 'border-indigo-600' : 'border-transparent opacity-60'
                        }`}
                      >
                        <img src={pf.previewUrl} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Right Question Editor + Save Bar */}
          <div className={previewableFiles.length > 0 ? 'lg:col-span-8 space-y-5' : 'lg:col-span-12 space-y-5'}>
            {/* Exam Metadata */}
            <div className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-bold text-slate-900">
                ព័ត៌មានវិញ្ញាសារ (ពិនិត្យមុនរក្សាទុក)
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    ជ្រើសរើសជំនាញ *
                  </label>
                  <select
                    value={selectedMajorId}
                    onChange={(e) => setSelectedMajorId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                  >
                    {majors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nameKm}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    ចំណងជើងវិញ្ញាសារ *
                  </label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="ឧ. វិញ្ញាសារប្រឡងឆមាសទី ១..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    ពិពណ៌នាសង្ខេប (ស្រេចចិត្ត)
                  </label>
                  <input
                    type="text"
                    value={examDesc}
                    onChange={(e) => setExamDesc(e.target.value)}
                    placeholder="ពិពណ៌នាខ្លីអំពីខ្លឹមសារវិញ្ញាសារ..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-600">កម្រិត</label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="ងាយ">ងាយ</option>
                      <option value="មធ្យម">មធ្យម</option>
                      <option value="ពិបាក">ពិបាក</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      រយៈពេល (នាទី)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={timeLimitMinutes}
                      onChange={(e) => setTimeLimitMinutes(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={published}
                      onChange={(e) => setPublished(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    បង្ហាញឱ្យសិស្សធ្វើភ្លាមៗ (Published)
                  </label>
                </div>
              </div>
            </div>

            {/* Extracted Questions List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  សំណួរដែលស្កេនបាន ({questions.length} សំណួរ)
                </h3>
                <button
                  type="button"
                  onClick={addBlankQuestion}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  បន្ថែមសំណួរ
                </button>
              </div>

              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        សំណួរទី {qIdx + 1}
                      </span>
                      {q.answerSource === 'marked' ? (
                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          មានសម្គាល់ចម្លើយ
                        </span>
                      ) : (
                        <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          សូមផ្ទៀងផ្ទាត់ចម្លើយត្រឹមត្រូវ
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="លុបសំណួរនេះ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={q.questionText}
                    onChange={(e) => updateQuestion(qIdx, { questionText: e.target.value })}
                    placeholder="ខ្លឹមសារសំណួរ..."
                    className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />

                  <div className="mt-3 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-500">
                      ជម្រើសចម្លើយ (ចុចលើអក្សរជម្រើស ដើម្បីកំណត់ជាចម្លើយត្រឹមត្រូវ)៖
                    </div>
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = q.correctIndex === oIdx;
                      return (
                        <div key={oIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(qIdx, { correctIndex: oIdx, answerSource: 'marked' })
                            }
                            title="កំណត់ជាចម្លើយត្រឹមត្រូវ"
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold transition ${
                              isCorrect
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-400 hover:bg-emerald-50'
                            }`}
                          >
                            {KHMER_OPTION_LETTERS[oIdx] || String.fromCharCode(65 + oIdx)}
                          </button>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                            className={`flex-1 rounded-xl border px-3 py-2 text-sm focus:outline-none ${
                              isCorrect
                                ? 'border-emerald-300 bg-emerald-50/40 font-medium text-emerald-950'
                                : 'border-slate-200 text-slate-800 focus:border-indigo-500'
                            }`}
                          />
                          {q.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(qIdx, oIdx)}
                              className="p-1.5 text-slate-400 hover:text-rose-500"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {q.options.length < 6 && (
                      <button
                        type="button"
                        onClick={() => addOption(qIdx)}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        + បន្ថែមជម្រើស
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={q.explanation || ''}
                    onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                    placeholder="ការពន្យល់បន្ថែមពេលសិស្សឆ្លើយរួច (ស្រេចចិត្ត)..."
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-amber-50/30 px-3 py-2 text-xs text-slate-700 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Sticky Save Bar */}
            <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-white/95 p-4 shadow-lg backdrop-blur-md">
              <div className="text-xs text-slate-600 sm:text-sm">
                ត្រៀមរក្សាទុក <span className="font-bold text-slate-900">{questions.length} សំណួរ</span>{' '}
                ចូលកម្មវិធី
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveExam}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកវិញ្ញាសារចូលកម្មវិធី'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
