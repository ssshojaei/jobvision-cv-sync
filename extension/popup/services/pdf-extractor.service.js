/**
 * JobVision CV Sync Pro — PDF Extractor Service
 * High-performance PDF.js wrapper for text stream extraction
 */

export class PdfExtractorService {
  constructor() {
    this.initWorker();
  }

  initWorker() {
    if (typeof window !== 'undefined' && window.pdfjsLib) {
      try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdf.worker.min.js');
        } else {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../lib/pdf.worker.min.js';
        }
      } catch (e) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../lib/pdf.worker.min.js';
      }
    }
  }

  /**
   * Reads a File object and extracts clean multiline text from all pages
   * @param {File} file 
   * @param {function(current: number, total: number)} [onProgress] 
   * @returns {Promise<string>}
   */
  async extractTextFromFile(file, onProgress) {
    if (!window.pdfjsLib) {
      throw new Error('PDF.js library is not available.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDoc = await loadingTask.promise;

    let fullText = '';
    const totalPages = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();

      let lastY = null;
      let pageText = '';

      for (const item of textContent.items) {
        if (!item.str) continue;

        // Detect newlines based on Y coordinate transformation
        if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        } else if (pageText.length > 0 && !pageText.endsWith(' ') && !pageText.endsWith('\n')) {
          pageText += ' ';
        }

        pageText += item.str;
        lastY = item.transform[5];
      }

      fullText += pageText + '\n\n';

      if (onProgress && typeof onProgress === 'function') {
        onProgress(pageNum, totalPages);
      }
    }

    return this.cleanExtractedText(fullText);
  }

  /**
   * Normalizes unicode, linebreaks, and non-printable characters
   * @param {string} text 
   * @returns {string}
   */
  cleanExtractedText(text) {
    if (!text) return '';
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[\u200B-\u200D\uFEFF]/g, '') // Zero-width spaces
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}

export const pdfExtractorService = new PdfExtractorService();
