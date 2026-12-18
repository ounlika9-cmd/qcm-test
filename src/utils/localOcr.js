import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function renderPdfToImageBlobs(file, onStatus) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const maxPages = Math.min(pdf.numPages, 8);
  const blobs = [];

  for (let p = 1; p <= maxPages; p++) {
    if (onStatus) onStatus(`កំពុងបំប្លែងទំព័រ PDF ទី ${p}/${maxPages}...`, Math.round((p / maxPages) * 20));
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob) blobs.push(blob);
  }

  return blobs;
}

/**
 * Runs client-side Tesseract OCR (Khmer + English) across uploaded images/PDFs.
 */
export async function runOfflineOcr(files, { lang = 'khm+eng', onProgress } = {}) {
  const imageSources = [];

  for (const file of files) {
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const pdfBlobs = await renderPdfToImageBlobs(file, onProgress);
      imageSources.push(...pdfBlobs);
    } else {
      imageSources.push(file);
    }
  }

  if (imageSources.length === 0) {
    throw new Error('មិនមានទំព័ររូបភាពសម្រាប់ស្កេន OCR ទេ');
  }

  if (onProgress) onProgress('កំពុងផ្ទុកម៉ាស៊ីនអានអក្សរខ្មែរ-អង់គ្លេស (OCR)...', 10);

  const worker = await Tesseract.createWorker(lang, 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress('កំពុងអានអក្សរពីរូបភាព...', Math.round(20 + m.progress * 75));
      }
    },
  });

  try {
    const pageTexts = [];
    for (let i = 0; i < imageSources.length; i++) {
      if (onProgress) {
        onProgress(
          `កំពុងស្កេនទំព័រទី ${i + 1} / ${imageSources.length}...`,
          Math.round(20 + (i / imageSources.length) * 75)
        );
      }
      const {
        data: { text },
      } = await worker.recognize(imageSources[i]);
      if (text && text.trim()) {
        pageTexts.push(text.trim());
      }
    }
    if (onProgress) onProgress('ការអានអក្សរបានបញ្ចប់!', 100);
    return pageTexts.join('\n\n');
  } finally {
    await worker.terminate();
  }
}
