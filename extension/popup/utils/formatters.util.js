/**
 * JobVision CV Sync Pro — Formatters and Sanitization Utilities
 */

/**
 * Converts English digits to Persian digits.
 * @param {number|string} num 
 * @returns {string}
 */
export function toPersianDigits(num) {
  if (num === null || num === undefined) return '';
  const idMap = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(num).replace(/[0-9]/g, w => idMap[+w]);
}

/**
 * Formats a chronological date range (e.g., "1399 – تاکنون" or "2020 – Present").
 * @param {string|number} start 
 * @param {string|number} finish 
 * @param {boolean} isCurrent 
 * @param {string} lang 
 * @returns {string}
 */
export function formatChronologicalDateRange(start, finish, isCurrent, lang = 'fa') {
  const presentText = lang === 'fa' ? 'تاکنون' : 'Present';
  const startStr = start ? (lang === 'fa' ? toPersianDigits(start) : String(start)) : '';
  const finishStr = isCurrent 
    ? presentText 
    : finish 
      ? (lang === 'fa' ? toPersianDigits(finish) : String(finish)) 
      : presentText;

  if (!startStr && !finishStr) return '';
  return `${startStr} – ${finishStr}`;
}

/**
 * Formats relative time elapsed since a timestamp.
 * @param {number|string|Date} timestamp 
 * @param {string} lang 
 * @returns {string}
 */
export function formatTimeAgo(timestamp, lang = 'fa') {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (diffSec < 60) return lang === 'fa' ? 'همین الان' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'fa' ? `${toPersianDigits(diffMin)} دقیقه پیش` : `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return lang === 'fa' ? `${toPersianDigits(diffHour)} ساعت پیش` : `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  return lang === 'fa' ? `${toPersianDigits(diffDay)} روز پیش` : `${diffDay}d ago`;
}

/**
 * Delays execution for specified milliseconds.
 * @param {number} ms 
 * @returns {Promise<void>}
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Safely escapes HTML special characters.
 * @param {string} str 
 * @returns {string}
 */
export function escapeHtml(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
