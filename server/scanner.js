import { getSetting } from './db.js';

const GEMINI_SYSTEM_PROMPT = `អ្នកជាជំនួយការជំនាញក្នុងការអាន និងបំប្លែងវិញ្ញាសារ QCM (Multiple Choice Questions) ពីរូបភាព ឬ PDF ភាសាខ្មែរ អង់គ្លេស ឬបារាំង ទៅជាទម្រង់ JSON ត្រឹមត្រូវ។

គោលការណ៍សំខាន់ៗ៖
1. រក្សាអក្ខរាវិរុទ្ធភាសាខ្មែរ (Unicode) អង់គ្លេស និងពាក្យបច្ចេកទេសឱ្យបានត្រឹមត្រូវបំផុត។
2. បំបែកសំណួរនីមួយៗ និងជម្រើសចម្លើយទាំងអស់ (ដូចជា ក/ខ/គ/ឃ ឬ A/B/C/D) ដោយដកអក្សរមុខ (ក., ខ., A., B.) ចេញពីខ្លឹមសារជម្រើស។
3. កំណត់ correctIndex (ចាប់ផ្តើមពី 0)៖
   - បើលើក្រដាសវិញ្ញាសារមានគូសរង្វង់ គូសបន្ទាត់ អក្សរដិត ធីក ឬមានតារាងចម្លើយ -> ប្រើចម្លើយនោះ ហើយដាក់ answerSource: "marked"។
   - បើមិនមានសញ្ញាបញ្ជាក់ចម្លើយលើក្រដាសទេ -> សូមវិភាគ និងជ្រើសរើសចម្លើយត្រឹមត្រូវបំផុតតាមចំណេះដឹងជំនាញ ហើយដាក់ answerSource: "inferred" រួមទាំងសរសេរការពន្យល់ខ្លីៗជាភាសាខ្មែរក្នុង explanation។
4. ប្រសិនបើមានចំណងជើងវិញ្ញាសារលើទំព័រ សូមដាក់ក្នុង suggestedTitle។
5. ត្រឡប់តែ JSON object តែប៉ុណ្ណោះតាមទម្រង់ខាងក្រោម៖
{
  "suggestedTitle": "ចំណងជើងវិញ្ញាសារ (បើមាន)",
  "questions": [
    {
      "questionText": "ខ្លឹមសារសំណួរ...",
      "options": ["ជម្រើសទី១", "ជម្រើសទី២", "ជម្រើសទី៣", "ជម្រើសទី៤"],
      "correctIndex": 0,
      "explanation": "ការពន្យល់ខ្លីៗជាភាសាខ្មែរ",
      "answerSource": "marked ឬ inferred"
    }
  ]
}`;

export async function getEffectiveGeminiKey() {
  const saved = (await getSetting('gemini_api_key', '')).trim();
  const envKey = (process.env.GEMINI_API_KEY || '').trim();
  return saved || envKey;
}

export async function scanFilesWithGemini(files, hint = '') {
  const apiKey = await getEffectiveGeminiKey();
  if (!apiKey) {
    throw new Error(
      'មិនទាន់មាន Gemini API Key ទេ។ សូមបញ្ចូល API Key នៅក្នុង «ការកំណត់» ឬប្រើមុខងារស្កេន OCR ក្រៅបណ្តាញ (Offline OCR)។'
    );
  }

  const preferredModel = (await getSetting('gemini_model', 'gemini-2.5-flash')) || 'gemini-2.5-flash';
  const modelsToTry = [preferredModel, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(
    (v, i, a) => Boolean(v) && a.indexOf(v) === i
  );

  const parts = [];
  for (const file of files) {
    parts.push({
      inline_data: {
        mime_type: file.mimetype || 'image/jpeg',
        data: file.buffer.toString('base64'),
      },
    });
  }

  const userPrompt = hint
    ? `សូមស្កេន និងស្រង់សំណួរ QCM ទាំងអស់ចេញពីឯកសារនេះ។ កំណត់ចំណាំបន្ថែមពីអេតមីន៖ ${hint}`
    : 'សូមស្កេន និងស្រង់សំណួរ QCM ទាំងអស់ចេញពីរូបភាព ឬ PDF វិញ្ញាសារនេះឱ្យបានពេញលេញ និងត្រឹមត្រូវ។';

  parts.push({ text: userPrompt });

  let lastError = null;

  for (const model of modelsToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: GEMINI_SYSTEM_PROMPT }],
          },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const msg = data?.error?.message || `Gemini API HTTP ${response.status}`;
        if (response.status === 404 || response.status === 400) {
          lastError = new Error(msg);
          continue;
        }
        throw new Error(msg);
      }

      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';

      if (!rawText) {
        throw new Error('AI មិនបានត្រឡប់ទិន្នន័យសំណួរទេ សូមសាកល្បងរូបភាពច្បាស់ជាងនេះ');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      const normalized = normalizeExtractedPayload(parsed);
      return { ...normalized, modelUsed: model };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('មិនអាចភ្ជាប់ទៅ Gemini API បានទេ');
}

function normalizeExtractedPayload(parsed) {
  const rawQuestions = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.questions)
    ? parsed.questions
    : [];

  const questions = rawQuestions
    .map((q) => {
      const questionText = String(q.questionText || q.question || '').trim();
      const options = Array.isArray(q.options)
        ? q.options.map((o) => String(o || '').trim()).filter(Boolean)
        : [];
      let correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : 0;
      if (correctIndex < 0 || correctIndex >= options.length) correctIndex = 0;

      return {
        questionText,
        options: options.length >= 2 ? options : ['ជម្រើស ក', 'ជម្រើស ខ', 'ជម្រើស គ', 'ជម្រើស ឃ'],
        correctIndex,
        explanation: String(q.explanation || '').trim(),
        answerSource: q.answerSource === 'marked' ? 'marked' : 'inferred',
      };
    })
    .filter((q) => q.questionText.length > 0);

  return {
    suggestedTitle: String(parsed?.suggestedTitle || '').trim(),
    questions,
  };
}

const KHMER_OPTION_MAP = {
  ក: 0,
  ខ: 1,
  គ: 2,
  ឃ: 3,
  ង: 4,
  ច: 5,
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  e: 4,
  f: 5,
};

/**
 * Smart offline parser for raw Khmer / English / French QCM text (from OCR or paste).
 */
export function parseQcmText(rawText) {
  if (!rawText || !rawText.trim()) {
    return { suggestedTitle: '', questions: [] };
  }

  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const questions = [];
  let current = null;
  let suggestedTitle = '';

  const questionStartRe =
    /^(?:សំណួរ(?:ទី)?\s*)?(?:[0-9០-៩]{1,3})\s*[\.\)\-៖:]\s*(.+)$|^Q\s*[0-9]{1,3}\s*[\.\)\-:]\s*(.+)$/i;
  const optionSingleRe = /^[\(\[]?\s*([កខគឃងចA-Fa-f])\s*[\.\)\]\-៖:]\s*(.+)$/;
  const answerLineRe =
    /^(?:ចម្លើយ(?:ត្រឹមត្រូវ)?|Answer|Ans|Key)\s*[:៖\-]?\s*[\(\[]?([កខគឃងចA-Fa-f])[\.\)\]]?/i;
  const explanationRe = /^(?:ពន្យល់|ការពន្យល់|Explanation|Note)\s*[:៖\-]\s*(.+)$/i;

  function pushCurrent() {
    if (!current) return;
    if (current.questionText && current.options.length >= 2) {
      if (current.correctIndex < 0 || current.correctIndex >= current.options.length) {
        current.correctIndex = 0;
      }
      questions.push(current);
    }
    current = null;
  }

  // Split inline options like "ក. ភ្នំពេញ   ខ. សៀមរាប   គ. បាត់ដំបង   ឃ. កំពត"
  function splitInlineOptions(line) {
    const markerRe = /(?:^|\s{2,}|\t)[\(\[]?([កខគឃងចA-Da-d])[\.\)\]\-៖:]\s+/g;
    const matches = [...line.matchAll(markerRe)];
    if (matches.length < 2) return null;

    const result = [];
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const key = m[1];
      const start = m.index + m[0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index : line.length;
      const val = line.slice(start, end).trim();
      if (val) result.push({ key, val });
    }
    return result.length >= 2 ? result : null;
  }

  function cleanOptionAndDetectCorrect(text) {
    let isMarked = false;
    let cleaned = text.trim();
    if (
      cleaned.startsWith('*') ||
      cleaned.endsWith('*') ||
      /(\(ត្រូវ\)|\[ត្រូវ\]|✓|✔|✅|\(correct\))/i.test(cleaned)
    ) {
      isMarked = true;
      cleaned = cleaned
        .replace(/^\*+|\*+$/g, '')
        .replace(/(\(ត្រូវ\)|\[ត្រូវ\]|✓|✔|✅|\(correct\))/gi, '')
        .trim();
    }
    return { cleaned, isMarked };
  }

  for (const line of lines) {
    // Check answer line
    const ansMatch = line.match(answerLineRe);
    if (ansMatch && current) {
      const letter = ansMatch[1].toLowerCase();
      const idx = KHMER_OPTION_MAP[letter] ?? KHMER_OPTION_MAP[ansMatch[1]];
      if (idx !== undefined) {
        current.correctIndex = idx;
        current.answerSource = 'marked';
      }
      continue;
    }

    // Check explanation line
    const expMatch = line.match(explanationRe);
    if (expMatch && current) {
      current.explanation = expMatch[1].trim();
      continue;
    }

    // Check inline multiple options on one line
    const inlineOpts = current ? splitInlineOptions(line) : null;
    if (inlineOpts && current) {
      for (const item of inlineOpts) {
        const { cleaned, isMarked } = cleanOptionAndDetectCorrect(item.val);
        if (isMarked) {
          current.correctIndex = current.options.length;
          current.answerSource = 'marked';
        }
        current.options.push(cleaned);
      }
      continue;
    }

    // Check single option line
    const optMatch = line.match(optionSingleRe);
    if (optMatch && current) {
      const { cleaned, isMarked } = cleanOptionAndDetectCorrect(optMatch[2]);
      if (isMarked) {
        current.correctIndex = current.options.length;
        current.answerSource = 'marked';
      }
      current.options.push(cleaned);
      continue;
    }

    // Check question start
    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      pushCurrent();
      const text = (qMatch[1] || qMatch[2] || '').trim();
      current = {
        questionText: text,
        options: [],
        correctIndex: 0,
        explanation: '',
        answerSource: 'inferred',
      };
      continue;
    }

    // Otherwise: title before first question, or continuation of current question
    if (!current) {
      if (!suggestedTitle && line.length >= 4 && line.length <= 120) {
        suggestedTitle = line;
      }
    } else if (current.options.length === 0) {
      current.questionText += ' ' + line;
    } else if (line.endsWith('?') || line.endsWith('？')) {
      // Unnumbered new question
      pushCurrent();
      current = {
        questionText: line,
        options: [],
        correctIndex: 0,
        explanation: '',
        answerSource: 'inferred',
      };
    }
  }

  pushCurrent();
  return { suggestedTitle, questions };
}
