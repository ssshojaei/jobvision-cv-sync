/**
 * JobVision CV Sync Pro — UI Utilities and Feedback Helpers
 */

/**
 * Updates button loading state with spinner and label changes.
 * @param {HTMLElement|string} btnOrId 
 * @param {boolean} isLoading 
 * @param {string} loadingText 
 */
export function setButtonLoading(btnOrId, isLoading, loadingText = '') {
  const btn = typeof btnOrId === 'string' ? document.getElementById(btnOrId) : btnOrId;
  if (!btn) return;

  btn.disabled = isLoading;
  const label = btn.querySelector('.btn-label') || btn;
  const spinner = btn.querySelector('.btn-spinner');

  if (isLoading) {
    if (!btn._originalText) btn._originalText = label.textContent;
    if (loadingText) label.textContent = loadingText;
    if (spinner) spinner.classList.remove('hidden');
  } else {
    if (btn._originalText) {
      label.textContent = btn._originalText;
      delete btn._originalText;
    }
    if (spinner) spinner.classList.add('hidden');
  }
}

/**
 * Updates the global header status pill and dot indicator.
 * @param {'idle'|'connected'|'parsing'|'syncing'|'success'|'error'|'disconnected'} status 
 * @param {string} [text] 
 */
export function setHeaderStatus(status, text = '') {
  const pill = document.getElementById('header-status-pill');
  const dot = document.getElementById('header-status-dot');
  if (!pill || !dot) return;

  pill.className = 'status-pill';
  dot.className = 'wordmark-dot';

  const defaultTexts = {
    idle: window.i18n ? window.i18n.t('app.statusIdle') : 'آماده',
    connected: window.i18n ? window.i18n.t('app.statusConnected') : 'متصل',
    disconnected: window.i18n ? window.i18n.t('app.statusDisconnected') : 'عدم اتصال',
    parsing: window.i18n ? window.i18n.t('app.statusParsing') : 'درحال تحلیل…',
    syncing: window.i18n ? window.i18n.t('app.statusSyncing') : 'درحال همگام‌سازی…',
    success: window.i18n ? window.i18n.t('app.statusSuccess') : 'همگام‌سازی شد',
    error: window.i18n ? window.i18n.t('app.statusError') : 'خطا'
  };

  pill.classList.add(`status-${status}`);
  dot.classList.add(`dot-${status}`);
  pill.textContent = text || defaultTexts[status] || status;
}

/**
 * Updates the dropzone loading state.
 * @param {boolean} isLoading 
 * @param {string} fileName 
 */
export function setDropzoneLoading(isLoading, fileName = '') {
  const idleBox = document.getElementById('wiz-dropzone-idle');
  const loadingBox = document.getElementById('wiz-dropzone-loading');

  if (isLoading) {
    if (idleBox) idleBox.classList.add('hidden');
    if (loadingBox) loadingBox.classList.remove('hidden');
    const nameEl = document.getElementById('wiz-parsing-filename') || document.getElementById('dropzone-file-name');
    if (nameEl && fileName) nameEl.textContent = fileName;
  } else {
    if (idleBox) idleBox.classList.remove('hidden');
    if (loadingBox) loadingBox.classList.add('hidden');
  }
}

/**
 * Updates the parsing progress stage in the dropzone.
 * @param {number} stageNum 
 * @param {string} messageText 
 * @param {number} percent 
 */
export function setDropzoneStage(stageNum, messageText, percent = 30) {
  const stageEl = document.getElementById('wiz-parsing-stage') || document.getElementById('dropzone-stage-text');
  const msgEl = document.getElementById('wiz-parsing-msg');
  const barEl = document.getElementById('wiz-parsing-progress') || document.getElementById('dropzone-progress-bar');

  if (stageEl) stageEl.textContent = `گام ${stageNum} از ۳`;
  if (msgEl && messageText) msgEl.textContent = messageText;
  if (barEl) barEl.style.width = `${percent}%`;
}
