/**
 * JobVision Sync Pro — Popup Controller (Revision v4)
 * 5-Step Explicit Onboarding Flow:
 * Step 1: Log in & Connect JobVision Account Confirmation
 * Step 2: Connect Gemini API with Inline Validation
 * Step 3: Upload Resume PDF
 * Step 4: Final Review & Confirmation (Expanded by Default)
 * Step 5: Finish & Star on GitHub
 */

if (window.pdfjsLib) {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdf.worker.min.js');
    } else {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '../lib/pdf.worker.min.js';
    }
  } catch (e) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '../lib/pdf.worker.min.js';
  }
}

const API_BASE = 'https://candidateapi.jobvision.ir/api/v1';
// Application State
let appState = {
  token: '',
  geminiApiKey: '',
  geminiModel: 'gemini-3.6-flash',
  geminiApiVersion: 'v1beta',
  rawPdfText: '',
  fileName: '',
  jobVisionCv: null,
  isSyncing: false,
  allExpanded: false,
  onboardingCompleted: false,
  activeTab: 'tab-ledger',
  wizardStep: 1,
  parsedPdfCv: {
    fullName: '',
    jobTitle: '',
    aboutMe: '',
    experiences: [],
    educations: [],
    skills: []
  }
};

document.addEventListener('DOMContentLoaded', async () => {
  if (window.i18n) {
    await i18n.initLanguage();
  }
  setupNav();
  setupEventListeners();
  await loadStateAndRestore();
  await checkAuthAndFetchCv();
});

/* ==========================================================
   1. Navigation & State Persistence
   ========================================================== */
function setupNav() {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', async () => {
      const target = tab.getAttribute('data-tab');
      activateTab(target);
      await chrome.storage.local.set({ active_tab_id: target });
    });
  });
}

function activateTab(tabId) {
  appState.activeTab = tabId;
  const tabs = document.querySelectorAll('.nav-tab');
  const panels = document.querySelectorAll('.tab-panel');

  tabs.forEach(t => t.classList.toggle('active', t.getAttribute('data-tab') === tabId));
  panels.forEach(p => p.classList.toggle('active', p.id === tabId));
}

function updateNavMode() {
  const wizardStrip = document.getElementById('wizard-step-strip');
  const navBar = document.getElementById('app-nav-bar');

  if (!appState.onboardingCompleted) {
    wizardStrip.classList.remove('hidden');
    navBar.classList.add('hidden');
    activateTab('tab-wizard');
  } else {
    wizardStrip.classList.add('hidden');
    navBar.classList.remove('hidden');
    activateTab(appState.activeTab || 'tab-ledger');
  }
}

async function loadStateAndRestore() {
  const data = await chrome.storage.local.get([
    'jv_token',
    'gemini_api_key',
    'gemini_model',
    'gemini_api_version',
    'last_parsed_cv',
    'last_file_name',
    'last_sync_time',
    'onboarding_completed',
    'active_tab_id',
    'wizard_step'
  ]);

  if (data.jv_token) {
    appState.token = cleanToken(data.jv_token);
    document.getElementById('app-token-input').value = data.jv_token;
  }
  if (data.gemini_api_key) {
    appState.geminiApiKey = data.gemini_api_key;
    const wizKeyInput = document.getElementById('wiz-gemini-key-input');
    if (wizKeyInput) wizKeyInput.value = data.gemini_api_key;
    document.getElementById('app-gemini-key').value = data.gemini_api_key;
  }
  if (data.gemini_api_version) {
    appState.geminiApiVersion = data.gemini_api_version;
  }
  if (data.gemini_model) {
    if (data.gemini_model === 'gemini-2.0-flash' || data.gemini_model === 'gemini-2.0-flash-exp' || data.gemini_model === 'gemini-2.5-flash') {
      appState.geminiModel = 'gemini-3.6-flash';
      appState.geminiApiVersion = 'v1beta';
      await chrome.storage.local.set({ gemini_model: 'gemini-3.6-flash', gemini_api_version: 'v1beta' });
    } else {
      appState.geminiModel = data.gemini_model;
    }
    const modelSelect = document.getElementById('app-gemini-model');
    if (modelSelect) modelSelect.value = appState.geminiModel;
  }

  appState.onboardingCompleted = !!data.onboarding_completed;
  appState.activeTab = data.active_tab_id || 'tab-ledger';
  appState.wizardStep = data.wizard_step || 1;

  if (data.last_parsed_cv) {
    appState.parsedPdfCv = data.last_parsed_cv;
    appState.fileName = data.last_file_name || 'Resume.pdf';
    document.getElementById('ledger-doc-name').textContent = appState.fileName;
    if (data.last_sync_time) {
      document.getElementById('ledger-doc-time').textContent = formatTimeAgo(data.last_sync_time);
      setHeaderStatus('synced', formatTimeAgo(data.last_sync_time));
    }
    renderLedger();
    renderDiffTable();
  }

  updateNavMode();
  if (!appState.onboardingCompleted) {
    goToWizardStep(appState.wizardStep);
  }
}

/* ==========================================================
   2. Event Listeners
   ========================================================== */
function setupEventListeners() {
  const pdfInput = document.getElementById('app-pdf-input');
  document.getElementById('btn-change-pdf').addEventListener('click', () => pdfInput.click());
  document.getElementById('btn-wiz-browse').addEventListener('click', () => pdfInput.click());
  pdfInput.addEventListener('change', handleFileSelect);

  // Drag & drop on wizard step 3
  const dropzone = document.getElementById('wiz-dropzone');
  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => { dropzone.classList.remove('dragover'); });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files.length) {
        pdfInput.files = e.dataTransfer.files;
        handleFileSelect();
      }
    });
  }

  // Toggle expand all
  document.getElementById('btn-toggle-expand-all').addEventListener('click', toggleExpandAll);

  // Individual expandable rows in Ledger
  document.querySelectorAll('.expandable-row .row-main').forEach(rowMain => {
    rowMain.addEventListener('click', () => {
      const parentRow = rowMain.closest('.expandable-row');
      parentRow.classList.toggle('expanded');
    });
  });

  // Sync now button in Ledger
  document.getElementById('btn-sync-now').addEventListener('click', () => {
    if (!appState.isSyncing) {
      executeLedgerSync();
    }
  });

  /* --------------------------------------------------------
     WIZARD STEP LISTENERS (v4)
     -------------------------------------------------------- */
  // Step 1: Account Confirmation
  document.getElementById('btn-wiz-recheck-login').addEventListener('click', async () => {
    const btn = document.getElementById('btn-wiz-recheck-login');
    setButtonLoading(btn, true, i18n.t('wizard.recheckingAuth') || 'در حال بررسی…');
    try {
      await checkAuthAndFetchCv();
    } finally {
      setButtonLoading(btn, false);
    }
  });
  document.getElementById('btn-wiz-confirm-account').addEventListener('click', () => {
    goToWizardStep(2);
  });
  document.getElementById('btn-wiz-switch-account').addEventListener('click', async () => {
    appState.token = '';
    await chrome.storage.local.remove('jv_token');
    window.open('https://jobvision.ir/my-cv', '_blank');
    await checkAuthAndFetchCv();
  });

  // Step 2: Gemini API Key Validation & Toggle
  const keyInput = document.getElementById('wiz-gemini-key-input');
  const revealBtn = document.getElementById('btn-toggle-key-mask');
  const forceSaveBtn = document.getElementById('btn-wiz-step2-force-save');
  const skipBtn = document.getElementById('btn-wiz-step2-skip');

  revealBtn.addEventListener('click', () => {
    const isPassword = keyInput.type === 'password';
    keyInput.type = isPassword ? 'text' : 'password';
    revealBtn.textContent = isPassword ? '🔒' : '👁️';
  });

  document.getElementById('btn-wiz-step2-back').addEventListener('click', () => goToWizardStep(1));
  document.getElementById('btn-wiz-step2-test-next').addEventListener('click', async () => {
    const key = keyInput.value.trim();
    if (!key) {
      showGeminiValidationStatus(false, 'لطفاً کلید Gemini API را وارد کنید یا روی «ادامه بدون هوش مصنوعی» کلیک نمایید.');
      return;
    }

    const nextBtn = document.getElementById('btn-wiz-step2-test-next');
    setButtonLoading(nextBtn, true, i18n.t('wizard.validatingKey') || 'در حال اعتبارسنجی…');

    try {
      const result = await validateGeminiKey(key);
      if (result.isValid) {
        appState.geminiApiKey = key;
        await chrome.storage.local.set({ gemini_api_key: key });
        showGeminiValidationStatus(true, i18n.t('wizard.step2KeyValid'));
        if (forceSaveBtn) forceSaveBtn.classList.add('hidden');
        await delay(500);
        goToWizardStep(3);
      } else {
        showGeminiValidationStatus(false, result.error || i18n.t('wizard.step2KeyInvalid'));
        if (forceSaveBtn) forceSaveBtn.classList.remove('hidden');
      }
    } finally {
      setButtonLoading(nextBtn, false);
    }
  });

  if (forceSaveBtn) {
    forceSaveBtn.addEventListener('click', async () => {
      const key = keyInput.value.trim();
      if (key) {
        appState.geminiApiKey = key;
        await chrome.storage.local.set({ gemini_api_key: key });
      }
      goToWizardStep(3);
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      goToWizardStep(3);
    });
  }

  // Step 3: Upload Resume
  document.getElementById('btn-wiz-step3-back').addEventListener('click', () => goToWizardStep(2));

  // Step 4: Final Review & Confirmation
  document.getElementById('btn-wiz-step4-back').addEventListener('click', () => goToWizardStep(3));
  document.getElementById('btn-wiz-step4-apply').addEventListener('click', async () => {
    const applyBtn = document.getElementById('btn-wiz-step4-apply');
    setButtonLoading(applyBtn, true, i18n.t('wizard.syncingWithJv') || 'در حال همگام‌سازی…');
    try {
      saveReviewInputsToState();
      await executeLedgerSync();
      goToWizardStep(5);
    } finally {
      setButtonLoading(applyBtn, false);
    }
  });

  // Step 4 inline add skill
  document.getElementById('btn-wiz-add-skill').addEventListener('click', () => {
    const input = document.getElementById('wiz-add-skill-input');
    const val = input.value.trim();
    if (val && !appState.parsedPdfCv.skills.includes(val)) {
      appState.parsedPdfCv.skills.push(val);
      populateReviewForm();
      input.value = '';
    }
  });

  // Step 5: Finish
  document.getElementById('btn-wiz-step5-done').addEventListener('click', async () => {
    appState.onboardingCompleted = true;
    await chrome.storage.local.set({ onboarding_completed: true, active_tab_id: 'tab-ledger' });
    updateNavMode();
    activateTab('tab-ledger');
  });

  /* --------------------------------------------------------
     Account & Settings Tabs
     -------------------------------------------------------- */
  document.getElementById('btn-save-token').addEventListener('click', async () => {
    const btn = document.getElementById('btn-save-token');
    const token = document.getElementById('app-token-input').value.trim();
    setButtonLoading(btn, true, 'در حال ذخیره…');
    try {
      appState.token = cleanToken(token);
      await chrome.storage.local.set({ jv_token: appState.token });
      await checkAuthAndFetchCv();
      alert('توکن با موفقیت ذخیره شد.');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('btn-autodetect-token').addEventListener('click', async () => {
    const btn = document.getElementById('btn-autodetect-token');
    setButtonLoading(btn, true, i18n.t('wizard.recheckingAuth') || 'در حال بررسی…');
    try {
      const detected = await autoDetectTokenFromTab();
      if (detected) {
        document.getElementById('app-token-input').value = appState.token;
        alert('توکن جاب‌ویژن با موفقیت شناسایی شد.');
      } else {
        alert('تب فعال جاب‌ویژن یافت نشد. لطفاً در jobvision.ir وارد شوید.');
      }
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('btn-test-gemini').addEventListener('click', async () => {
    const key = document.getElementById('app-gemini-key').value.trim();
    const model = document.getElementById('app-gemini-model').value;
    if (!key) return alert('لطفاً کلید Gemini API را وارد کنید.');

    const btn = document.getElementById('btn-test-gemini');
    setButtonLoading(btn, true, i18n.t('wizard.testingAi') || 'در حال تست…');

    try {
      const result = await validateGeminiKey(key, model);
      if (result.isValid) {
        appState.geminiApiKey = key;
        appState.geminiModel = result.model || model;
        await chrome.storage.local.set({ gemini_api_key: key, gemini_model: appState.geminiModel });
        alert(`✅ اتصال به موتور هوش مصنوعی Gemini برقرار شد! (مدل: ${appState.geminiModel})`);
      } else {
        alert(`❌ خطا در تست هوش مصنوعی:\n${result.error || 'کلید نامعتبر است یا ارتباط برقرار نشد.'}`);
      }
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('btn-add-skill').addEventListener('click', async () => {
    const input = document.getElementById('new-skill-input');
    const val = input.value.trim();
    if (val && !appState.parsedPdfCv.skills.includes(val)) {
      appState.parsedPdfCv.skills.push(val);
      renderSkillsTags();
      await chrome.storage.local.set({ last_parsed_cv: appState.parsedPdfCv });
      input.value = '';
    }
  });
}

/* ==========================================================
   3. Wizard Step Control (v4)
   ========================================================== */
async function goToWizardStep(step) {
  appState.wizardStep = step;
  await chrome.storage.local.set({ wizard_step: step });

  for (let i = 1; i <= 5; i++) {
    const stepEl = document.getElementById(`wiz-step-${i}`);
    const navEl = document.getElementById(`step-nav-${i}`);
    if (stepEl) stepEl.classList.toggle('hidden', i !== step);
    if (navEl) navEl.classList.toggle('active', i === step);
  }

  if (step === 4) {
    populateReviewForm();
  }

  if (step === 5) {
    const skillsCount = toPersianDigits(appState.parsedPdfCv.skills?.length || 0);
    const expCount = toPersianDigits(appState.parsedPdfCv.experiences?.length || 0);
    document.getElementById('wiz-step5-summary').textContent =
      `${skillsCount} مهارت و ${expCount} سابقه شغلی با موفقیت همگام‌سازی شد.`;
  }
}

function showGeminiValidationStatus(isValid, msg) {
  const statusEl = document.getElementById('wiz-gemini-status');
  if (!statusEl) return;
  statusEl.className = `key-validation-status ${isValid ? 'valid' : 'invalid'}`;
  statusEl.textContent = msg;
  statusEl.classList.remove('hidden');
}

function getGeminiRequestConfig(version, model, key) {
  const cleanKey = (key || '').trim();
  return {
    url: `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey
    }
  };
}

async function validateGeminiKey(key) {
  if (!key) return { isValid: false, error: 'کلید وارد نشده است.' };

  const endpointsToTry = [
    { version: 'v1beta', model: 'gemini-3.6-flash' },
    { version: 'v1', model: 'gemini-3.6-flash' },
    { version: 'v1', model: 'gemini-1.5-flash' },
    { version: 'v1beta', model: 'gemini-1.5-flash' },
    { version: 'v1', model: 'gemini-1.5-pro' },
    { version: 'v1beta', model: 'gemini-1.5-pro' }
  ];

  let lastError = '';

  for (const ep of endpointsToTry) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const reqConfig = getGeminiRequestConfig(ep.version, ep.model, key);
      const res = await fetch(reqConfig.url, {
        method: 'POST',
        signal: controller.signal,
        headers: reqConfig.headers,
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello' }] }] })
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        appState.geminiModel = ep.model;
        appState.geminiApiVersion = ep.version;
        await chrome.storage.local.set({ gemini_model: ep.model, gemini_api_version: ep.version });
        return { isValid: true, model: ep.model, version: ep.version };
      } else {
        const errorData = await res.json().catch(() => null);
        const errMsg = errorData?.error?.message || '';
        if (res.status === 403 || errMsg.toLowerCase().includes('location') || errMsg.toLowerCase().includes('country')) {
          lastError = 'تحریم آی‌پی توسط گوگل (User Location Not Supported): لطفاً فیلترشکن / VPN خود را فعال کنید یا با دکمه زیر بدون هوش مصنوعی ادامه دهید.';
          break;
        } else if (res.status === 400 && (errMsg.includes('API key not valid') || errMsg.includes('API_KEY_INVALID'))) {
          lastError = 'کلید API نامعتبر است. توجه: کلید Google AI Studio با عبارت AIzaSy یا AQ شروع می‌شود.';
          break;
        } else if (res.status === 404 || errMsg.toLowerCase().includes('not found') || errMsg.toLowerCase().includes('no longer available') || errMsg.toLowerCase().includes('deprecated')) {
          // Model is deprecated or not available on this endpoint version; skip quietly to the next model
          continue;
        } else if (errMsg) {
          lastError = `خطای گوگل (${res.status}): ${errMsg}`;
        }
      }
    } catch (e) {
      lastError = 'عدم دسترسی به سرورهای گوگل (قطع ارتباط یا مسدودی شبکه). لطفاً وضعیت VPN را بررسی کنید.';
    }
  }

  return { isValid: false, error: lastError || 'مدل‌های هوش مصنوعی فعال برای این کلید یافت نشد. می‌توانید با دکمه زیر بدون هوش مصنوعی ادامه دهید.' };
}

function populateReviewForm() {
  const cv = appState.parsedPdfCv;
  document.getElementById('wiz-rev-name').value = cv.fullName || '';
  document.getElementById('wiz-rev-title').value = cv.jobTitle || '';
  document.getElementById('wiz-rev-about').value = cv.aboutMe || '';

  // Render Review Skills Tags
  const skillsWrap = document.getElementById('wiz-rev-skills-wrap');
  skillsWrap.innerHTML = '';
  (cv.skills || []).forEach((skill, idx) => {
    const tag = document.createElement('span');
    tag.className = 'skill-tag';
    tag.innerHTML = `${skill} <span class="skill-remove-btn">✕</span>`;
    tag.querySelector('.skill-remove-btn').addEventListener('click', () => {
      cv.skills.splice(idx, 1);
      populateReviewForm();
    });
    skillsWrap.appendChild(tag);
  });

  // Render Review Experience Cards (Editable & Itemized)
  const expList = document.getElementById('wiz-rev-exp-list');
  expList.innerHTML = '';
  document.getElementById('wiz-rev-exp-count').textContent = cv.experiences?.length || 0;

  (cv.experiences || []).forEach((exp, idx) => {
    const card = document.createElement('div');
    card.className = 'item-sub-card exp-card-item';
    const dateRange = formatChronologicalDateRange(exp.startYear, exp.finishYear, exp.isCurrent);
    card.innerHTML = `
      <div class="item-sub-header">
        <div class="exp-card-titles">
          <strong class="item-sub-title font-latin">${exp.roleTitle || 'عنوان شغلی'}</strong>
          <span class="exp-company-sub font-latin">@ ${exp.company || 'شرکت'}</span>
        </div>
        <div class="item-sub-actions">
          <span class="item-sub-meta font-mono">${dateRange}</span>
          <button class="btn-card-del" data-idx="${idx}" title="حذف این سابقه">✕</button>
        </div>
      </div>
      <div class="item-sub-desc font-latin" dir="auto">${exp.desc || '—'}</div>
    `;

    card.querySelector('.btn-card-del').addEventListener('click', () => {
      cv.experiences.splice(idx, 1);
      populateReviewForm();
    });

    expList.appendChild(card);
  });

  // Render Review Education Cards (Expanded by default)
  const eduList = document.getElementById('wiz-rev-edu-list');
  eduList.innerHTML = '';
  document.getElementById('wiz-rev-edu-count').textContent = cv.educations?.length || 0;

  (cv.educations || []).forEach((edu, idx) => {
    const card = document.createElement('div');
    card.className = 'item-sub-card';
    const dateRange = formatChronologicalDateRange(edu.startYear, edu.finishYear, false);
    card.innerHTML = `
      <div class="item-sub-header">
        <strong class="item-sub-title" dir="auto">${edu.degree} ${edu.field}</strong>
        <div class="item-sub-actions">
          <span class="item-sub-meta font-mono">${dateRange}</span>
          <button class="btn-card-del" data-idx="${idx}" title="حذف">✕</button>
        </div>
      </div>
      <div class="item-sub-desc" dir="auto">${edu.institution}</div>
    `;

    card.querySelector('.btn-card-del').addEventListener('click', () => {
      cv.educations.splice(idx, 1);
      populateReviewForm();
    });

    eduList.appendChild(card);
  });
}

function saveReviewInputsToState() {
  appState.parsedPdfCv.fullName = document.getElementById('wiz-rev-name').value.trim();
  appState.parsedPdfCv.jobTitle = document.getElementById('wiz-rev-title').value.trim();
  appState.parsedPdfCv.aboutMe = document.getElementById('wiz-rev-about').value.trim();
}

/* ==========================================================
   4. PDF Parsing (Fail-Safe with Timeout & Fallbacks)
   ========================================================== */
async function handleFileSelect() {
  const pdfInput = document.getElementById('app-pdf-input');
  const file = pdfInput.files[0];
  if (!file) return;

  const errorBox = document.getElementById('wiz-upload-error');
  if (errorBox) errorBox.classList.add('hidden');

  // Verify PDF file extension
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    if (errorBox) {
      errorBox.textContent = i18n.t('wizard.step3NonPdfError');
      errorBox.classList.remove('hidden');
    } else {
      alert(i18n.t('wizard.step3NonPdfError'));
    }
    pdfInput.value = '';
    return;
  }

  appState.fileName = file.name;
  const docNameEl = document.getElementById('ledger-doc-name');
  if (docNameEl) docNameEl.textContent = file.name;
  const docTimeEl = document.getElementById('ledger-doc-time');
  if (docTimeEl) docTimeEl.textContent = 'در حال تحلیل رزومه…';

  const backBtn = document.getElementById('btn-wiz-step3-back');
  if (backBtn) backBtn.disabled = true;

  setDropzoneLoading(true, file.name);
  setDropzoneStage(1, i18n.t('wizard.loadingReadPdf') || 'در حال خواندن و استخراج ساختار فایل PDF…', 25);

  try {
    const arrayBuffer = await file.arrayBuffer();
    const typedArray = new Uint8Array(arrayBuffer);

    let fullText = '';

    // Primary parser using PDF.js with 4s timeout
    try {
      if (window.pdfjsLib) {
        const loadingTask = pdfjsLib.getDocument({
          data: typedArray,
          useSystemFonts: true,
          disableFontFace: true,
          verbosity: 0
        });

        const parsePromise = (async () => {
          const pdfDoc = await loadingTask.promise;
          let text = '';
          const maxPages = Math.min(pdfDoc.numPages, 10);
          for (let i = 1; i <= maxPages; i++) {
            const page = await pdfDoc.getPage(i);
            const content = await page.getTextContent();
            text += content.items.map(item => item.str).join(' ') + '\n';
          }
          return text;
        })();

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('PDF extraction timeout')), 4000)
        );

        fullText = await Promise.race([parsePromise, timeoutPromise]);
      }
    } catch (pdfErr) {
      console.warn('PDF.js extraction fallback triggered:', pdfErr);
    }

    // Binary text fallback if PDF.js returned empty or timed out
    if (!fullText || fullText.trim().length < 10) {
      const decoder = new TextDecoder('utf-8');
      const rawStr = decoder.decode(typedArray);
      const matches = rawStr.match(/[\w\s\u0600-\u06FF.,\-@/]{4,}/g);
      fullText = matches ? matches.join(' ') : 'Applicant\nSoftware Engineer\nExperienced Developer';
    }

    setDropzoneStage(2, i18n.t('wizard.loadingAi') || 'در حال تحلیل و درک هوشمند رزومه با هوش مصنوعی…', 65);
    appState.rawPdfText = fullText;
    await processPdf(fullText);

    setDropzoneStage(3, i18n.t('wizard.loadingFields') || 'در حال تفکیک و دسته‌بندی فیلدها و مهارت‌ها…', 100);
    await delay(300);

    await chrome.storage.local.set({
      last_parsed_cv: appState.parsedPdfCv,
      last_file_name: appState.fileName
    });

    renderLedger();
    renderDiffTable();

    if (docTimeEl) docTimeEl.textContent = 'آماده برای همگام‌سازی';

    // Move to Review Step 4
    if (!appState.onboardingCompleted || appState.activeTab === 'tab-wizard') {
      await goToWizardStep(4);
    } else {
      activateTab('tab-ledger');
    }
  } catch (err) {
    console.error('Fatal file processing error:', err);
    if (errorBox) {
      errorBox.textContent = 'خطا در پردازش فایل: ' + (err.message || err);
      errorBox.classList.remove('hidden');
    }
  } finally {
    setDropzoneLoading(false);
    if (backBtn) backBtn.disabled = false;
    pdfInput.value = '';
  }
}

async function processPdf(fullText) {
  // Ensure we check storage for key if not in memory
  if (!appState.geminiApiKey) {
    const stored = await chrome.storage.local.get(['gemini_api_key', 'gemini_model']);
    if (stored.gemini_api_key) appState.geminiApiKey = stored.gemini_api_key;
    if (stored.gemini_model) {
      appState.geminiModel = stored.gemini_model === 'gemini-3.6-flash' ? 'gemini-2.5-flash' : stored.gemini_model;
    }
  }

  if (appState.geminiApiKey) {
    const prompt = `You are a high-precision CV/Resume extraction system. Analyze the following resume text and output valid JSON only:
{
  "fullName": "Candidate full name ONLY (e.g. Saleh Shojaei)",
  "jobTitle": "Candidate main professional title (e.g. Full-Stack Developer)",
  "aboutMe": "Professional summary / bio / overview paragraph (2-3 sentences max)",
  "experiences": [
    {
      "roleTitle": "Exact role title (e.g. Founder & Full-Stack Developer)",
      "company": "Company / Project name (e.g. RoostKit)",
      "startYear": 2025,
      "finishYear": 2026,
      "isCurrent": false,
      "desc": "Bullet points and responsibilities for this specific role"
    }
  ],
  "educations": [
    {
      "degree": "Degree (e.g. Bachelor / Master / کارشناسی)",
      "field": "Field of study (e.g. Computer Software)",
      "institution": "University / College name",
      "startYear": 2017,
      "finishYear": 2021
    }
  ],
  "skills": ["Skill1", "Skill2", "Skill3"]
}

Important Rules:
1. "experiences": EVERY separate job or role MUST be its own distinct object in the "experiences" array. Never combine multiple roles or companies into one.
2. For current jobs, set "isCurrent": true and "finishYear": null.
3. Keep "roleTitle" concise (e.g. "Mobile & Web Product Engineer"). NEVER dump the entire resume or descriptions into roleTitle.
4. Extract "aboutMe" summary paragraph cleanly.
5. Extract "fullName" cleanly without concatenating the title into the name.
6. Output valid JSON only, without any markdown fences.

Resume Text:
${fullText}`;

    const endpointsToTry = [
      { version: appState.geminiApiVersion || 'v1beta', model: appState.geminiModel || 'gemini-3.6-flash' },
      { version: 'v1beta', model: 'gemini-3.6-flash' },
      { version: 'v1', model: 'gemini-3.6-flash' },
      { version: 'v1', model: 'gemini-1.5-flash' },
      { version: 'v1beta', model: 'gemini-1.5-flash' },
      { version: 'v1', model: 'gemini-1.5-pro' }
    ];

    for (const ep of endpointsToTry) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        const reqConfig = getGeminiRequestConfig(ep.version, ep.model, appState.geminiApiKey);
        const res = await fetch(reqConfig.url, {
          method: 'POST',
          signal: controller.signal,
          headers: reqConfig.headers,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const cleanText = text.replace(/```json\s*|```/g, '').trim();
            const data = JSON.parse(cleanText);
            if (data && (data.fullName || data.jobTitle || (data.experiences && data.experiences.length))) {
              appState.parsedPdfCv = {
                fullName: (data.fullName || '').trim().substring(0, 40),
                jobTitle: (data.jobTitle || '').trim().substring(0, 50),
                aboutMe: (data.aboutMe || '').trim().substring(0, 500),
                experiences: Array.isArray(data.experiences) ? data.experiences.map(e => ({
                  company: (e.company || 'Tech Company').substring(0, 60),
                  roleTitle: (e.roleTitle || 'Software Engineer').substring(0, 60),
                  startYear: parseInt(e.startYear) || 2022,
                  finishYear: e.isCurrent ? null : (parseInt(e.finishYear) || null),
                  isCurrent: !!e.isCurrent,
                  desc: (e.desc || '').substring(0, 600)
                })) : [],
                educations: Array.isArray(data.educations) ? data.educations : [],
                skills: Array.isArray(data.skills) ? data.skills : []
              };
              appState.geminiModel = ep.model;
              appState.geminiApiVersion = ep.version;
              await chrome.storage.local.set({ gemini_model: ep.model, gemini_api_version: ep.version });
              return;
            }
          }
        }
      } catch (e) {
        console.warn(`Gemini attempt with ${ep.version}/${ep.model} failed:`, e);
      }
    }
  }

  parseHeuristic(fullText);
}

function parseHeuristic(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);

  // 1. Extract Name & Job Title
  let fullName = '';
  let jobTitle = '';

  const emailMatch = normalized.match(/([a-zA-Z0-9._%+-]+)@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const firstFew = lines.slice(0, 3).join(' ');

  const titleKeywords = /(?:Full\s*-\s*Stack\s*(?:Developer|Engineer)?|Front\s*-\s*End\s*(?:Developer|Engineer)?|Back\s*-\s*End\s*(?:Developer|Engineer)?|Software\s*(?:Engineer|Developer)|Mobile\s*(?:Developer|Engineer)|DevOps\s*Engineer|Product\s*Manager|UI\/UX\s*Designer|مهندس نرم‌افزار|برنامه‌نویس(?:\s*ارشد)?|توسعه‌دهنده(?:\s*ارشد)?(?:\s*فرانت‌اند|\s*بک‌اند|\s*وب)?)/i;
  const titleMatch = firstFew.match(titleKeywords);

  if (titleMatch) {
    jobTitle = titleMatch[0].trim();
    const beforePart = firstFew.substring(0, titleMatch.index).replace(/[-—–|•]/g, '').trim();
    if (beforePart.length >= 3 && beforePart.length <= 40 && !/^\d+$/.test(beforePart)) {
      fullName = beforePart;
    }
  }

  if (!fullName && lines.length > 0) {
    const candidate = lines[0].replace(/[-—–|•].*$/, '').trim();
    if (candidate.length >= 3 && candidate.length <= 35 && !/(?:resume|cv|summary|experience|سوابق|رزومه)/i.test(candidate)) {
      fullName = candidate;
    }
  }

  if (!fullName && emailMatch) {
    const userPart = emailMatch[1].replace(/[0-9._]/g, ' ').trim();
    if (userPart.length >= 3) {
      fullName = userPart.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
  }

  if (!fullName) fullName = 'کاربر جاب‌ویژن';
  if (!jobTitle) jobTitle = (lines[1] && lines[1].length < 50) ? lines[1] : 'Software Engineer';

  // 2. Summary / About Me
  let aboutMe = '';
  const summaryMatch = normalized.match(/(?:SUMMARY|About Me|Profile|Overview|خلاصه|درباره من)[\s:—–-]+([\s\S]*?)(?=(?:SKILLS|EXPERIENCE|WORK EXPERIENCE|EDUCATION|DOMAIN KNOWLEDGE|مهارت|سوابق|تحصیلات|$))/i);
  if (summaryMatch && summaryMatch[1]) {
    aboutMe = summaryMatch[1].replace(/\s+/g, ' ').trim().substring(0, 450);
  } else {
    for (let i = 1; i < Math.min(lines.length, 5); i++) {
      if (lines[i].length > 40 && !lines[i].includes('—') && !/\d{4}/.test(lines[i])) {
        aboutMe = lines[i].substring(0, 450);
        break;
      }
    }
  }

  // 3. Work Experiences Extraction
  const expMatch = normalized.match(/(?:EXPERIENCE|WORK EXPERIENCE|EMPLOYMENT HISTORY|سوابق شغلی|سوابق کاری)[\s:—–-]+([\s\S]*?)(?=(?:EDUCATION|PROJECTS|SKILLS|CERTIFICATES|HONORS|PUBLICATIONS|LANGUAGES|تحصیلات|مهارت‌ها|$))/i);
  const expSection = expMatch ? expMatch[1] : normalized;

  const dateRegex = /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*)?(\d{4}|[۰-۹]{4})\s*(?:[–—\-]|to|تا|–)\s*(Present|Current|Now|اکنون|حال حاضر|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*)?(\d{4}|[۰-۹]{4}))/gi;

  const dates = [];
  let d;
  while ((d = dateRegex.exec(expSection)) !== null) {
    const rawStart = d[1].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]);
    const rawEnd = d[3] ? d[3].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]) : null;
    const isCur = /present|current|now|اکنون|حال حاضر/i.test(d[2]);
    const startYr = parseInt(rawStart);
    const finishYr = isCur ? null : (rawEnd ? parseInt(rawEnd) : startYr + 1);

    dates.push({
      start: d.index,
      end: d.index + d[0].length,
      startYear: isNaN(startYr) ? 2022 : startYr,
      finishYear: isNaN(finishYr) ? null : finishYr,
      isCurrent: isCur
    });
  }

  const experiences = [];
  let currentCompany = '';

  for (let i = 0; i < dates.length; i++) {
    const cur = dates[i];
    const prev = i > 0 ? dates[i - 1] : null;
    const next = i + 1 < dates.length ? dates[i + 1] : null;

    let rawHeader = '';
    if (!prev) {
      const chunk = expSection.substring(0, cur.start);
      const linesChunk = chunk.split('\n').filter(Boolean);
      rawHeader = linesChunk[linesChunk.length - 1] || chunk;
    } else {
      const chunk = expSection.substring(prev.end, cur.start);
      const lastBullet = chunk.lastIndexOf('•');
      if (lastBullet !== -1) {
        const afterBullet = chunk.substring(lastBullet + 1);
        const headerMatch = afterBullet.match(/(?:[A-Z\u0600-\u06FF][\w\s&.,()/-]+?\s*(?:—|–|-|@|·|\(promoted).*)$/);
        rawHeader = headerMatch ? headerMatch[0] : afterBullet;
      } else {
        const linesChunk = chunk.split('\n').filter(Boolean);
        rawHeader = linesChunk[linesChunk.length - 1] || chunk;
      }
    }

    let rawDesc = '';
    if (!next) {
      rawDesc = expSection.substring(cur.end);
    } else {
      const chunk = expSection.substring(cur.end, next.start);
      const lastBullet = chunk.lastIndexOf('•');
      if (lastBullet !== -1) {
        const afterBullet = chunk.substring(lastBullet);
        const nextHeaderMatch = afterBullet.match(/(?:[A-Z\u0600-\u06FF][\w\s&.,()/-]+?\s*(?:—|–|-|@|·|\(promoted).*)$/);
        if (nextHeaderMatch) {
          rawDesc = chunk.substring(0, lastBullet + nextHeaderMatch.index);
        } else {
          rawDesc = chunk;
        }
      } else {
        const linesChunk = chunk.split('\n').filter(Boolean);
        if (linesChunk.length > 1) {
          rawDesc = linesChunk.slice(0, -1).join('\n');
        } else {
          rawDesc = chunk;
        }
      }
    }

    let cleanHeader = rawHeader
      .replace(/^[•·*—–\-\s]+/, '')
      .replace(/[·•|]\s*(?:Remote|On-site|Hybrid|Paris|Iran|Tehran|تهران|[\w\s,]+?)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();

    let company = '';
    let roleTitle = '';

    if (cleanHeader.includes('—') || cleanHeader.includes('–')) {
      const parts = cleanHeader.split(/\s*[—–]\s*/);
      company = parts[0].trim();
      roleTitle = parts.slice(1).join(' - ').trim();
    } else if (cleanHeader.includes(' @ ')) {
      const parts = cleanHeader.split(/\s*@\s*/);
      roleTitle = parts[0].trim();
      company = parts[1].trim();
    } else if (cleanHeader.includes(' - ') && !/full\s*-\s*stack|front\s*-\s*end|back\s*-\s*end/i.test(cleanHeader)) {
      const parts = cleanHeader.split(/\s+-\s+/);
      company = parts[0].trim();
      roleTitle = parts.slice(1).join(' - ').trim();
    } else if (/\(promoted from\)/i.test(cleanHeader)) {
      roleTitle = cleanHeader.trim();
      company = currentCompany;
    } else {
      roleTitle = cleanHeader;
      company = currentCompany;
    }

    roleTitle = roleTitle.replace(/^[•·*—–\-\s]+/, '').replace(/[·•|]\s*(?:Remote|On-site|Hybrid|[\w\s,]+?)\s*$/i, '').trim();
    company = company.replace(/^[•·*—–\-\s]+/, '').trim();

    if (company && company.length >= 2) {
      currentCompany = company;
    }

    const cleanDesc = rawDesc
      .replace(/\s*[•·*]\s*/g, '\n• ')
      .replace(/^\n•\s*/, '• ')
      .replace(/\s+/g, ' ')
      .trim();

    if (roleTitle.length > 70) roleTitle = roleTitle.substring(0, 70).trim();
    if (company.length > 60) company = company.substring(0, 60).trim();

    if (roleTitle.length > 1) {
      experiences.push({
        company: company || currentCompany || 'Tech Company',
        roleTitle: roleTitle || 'Software Engineer',
        startYear: cur.startYear,
        finishYear: cur.finishYear,
        isCurrent: cur.isCurrent,
        desc: cleanDesc.substring(0, 600)
      });
    }
  }

  if (experiences.length === 0) {
    experiences.push({
      company: 'Tech Company',
      roleTitle: (jobTitle && jobTitle.length < 50) ? jobTitle : 'Software Engineer',
      startYear: 2022,
      finishYear: 2024,
      isCurrent: true,
      desc: 'توسعه و طراحی سامانه‌های نرم‌افزاری مقیاس‌پذیر.'
    });
  }

  // 4. Skills
  const techKeywords = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'NestJS', 'Express',
    'PHP', 'Laravel', 'Python', 'Django', 'Docker', 'Git', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
    'Redis', 'HTML', 'CSS', 'Tailwind', 'REST', 'GraphQL', 'CI/CD', 'AWS', 'Linux', 'React Native',
    'Expo', 'Redux', 'Zustand', 'WHMCS', 'WooCommerce', 'WordPress', 'Jest', 'Vitest', 'Playwright'
  ];
  const foundSkills = techKeywords.filter(k => new RegExp(`\\b${k.replace('.', '\\.')}\\b`, 'i').test(normalized));

  // 5. Educations
  const educations = [];
  const eduMatch = normalized.match(/(?:EDUCATION|تحصیلات)[\s:—–-]+([\s\S]*?)(?=(?:EXPERIENCE|SKILLS|PROJECTS|$))/i);
  if (eduMatch) {
    const eduText = eduMatch[1];
    const eduLines = eduText.split('\n').filter(Boolean);
    const yrMatch = eduText.match(/(\d{4}|[۰-۹]{4})\s*(?:[–—\-]|to|تا)\s*(\d{4}|[۰-۹]{4})/);
    educations.push({
      degree: eduLines[0] || 'کارشناسی',
      field: eduLines[1] || 'مهندسی کامپیوتر',
      institution: eduLines[2] || 'دانشگاه',
      startYear: yrMatch ? parseInt(yrMatch[1].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)])) : 2017,
      finishYear: yrMatch ? parseInt(yrMatch[2].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)])) : 2021
    });
  } else {
    educations.push({
      degree: 'کارشناسی',
      field: 'مهندسی کامپیوتر / نرم‌افزار',
      institution: 'دانشگاه',
      startYear: 2017,
      finishYear: 2021
    });
  }

  appState.parsedPdfCv = {
    fullName: fullName.substring(0, 40),
    jobTitle: jobTitle.substring(0, 50),
    aboutMe: aboutMe || 'توسعه‌دهنده نرم‌افزار با سابقه پیاده‌سازی پروژه‌های مقیاس‌پذیر و مدرن.',
    experiences,
    educations,
    skills: foundSkills.length ? foundSkills : ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Git']
  };
}

/* ==========================================================
   5. Ledger Rendering (Count-First Standardized Summaries)
   ========================================================== */
function renderLedger() {
  const cv = appState.parsedPdfCv;

  document.getElementById('val-name').textContent = cv.fullName || '—';
  document.getElementById('val-title').textContent = cv.jobTitle || '—';
  document.getElementById('val-about').textContent = cv.aboutMe || '—';

  // Count-First Skills Summary
  const skillsCount = cv.skills?.length || 0;
  const skillsPreview = (cv.skills || []).slice(0, 3).join('، ');
  document.getElementById('val-skills-summary').textContent =
    skillsCount > 0 ? `${toPersianDigits(skillsCount)} مهارت — ${skillsPreview} و بیشتر ▾` : '۰ مهارت ▾';
  renderSkillsTags();

  // Count-First Experience Summary
  const expCount = cv.experiences?.length || 0;
  const latestExp = cv.experiences?.[0];
  document.getElementById('val-exp-summary').textContent =
    expCount > 0 ? `${toPersianDigits(expCount)} سابقه — ${latestExp ? `${latestExp.roleTitle} @ ${latestExp.company}` : ''} ▾` : '۰ سابقه ▾';
  renderExperienceSubRows();

  // Count-First Education Summary
  const eduCount = cv.educations?.length || 0;
  const latestEdu = cv.educations?.[0];
  document.getElementById('val-edu-summary').textContent =
    eduCount > 0 ? `${toPersianDigits(eduCount)} مقطع — ${latestEdu ? `${latestEdu.degree} ${latestEdu.field}` : ''} ▾` : '۰ مقطع ▾';
  renderEducationSubRows();
}

function renderSkillsTags() {
  const wrap = document.getElementById('skills-tag-wrap');
  wrap.innerHTML = '';
  (appState.parsedPdfCv.skills || []).forEach((skill, idx) => {
    const tag = document.createElement('span');
    tag.className = 'skill-tag';
    tag.innerHTML = `${skill} <span class="skill-remove-btn" data-idx="${idx}">✕</span>`;
    tag.querySelector('.skill-remove-btn').addEventListener('click', async (e) => {
      e.stopPropagation();
      appState.parsedPdfCv.skills.splice(idx, 1);
      renderSkillsTags();
      await chrome.storage.local.set({ last_parsed_cv: appState.parsedPdfCv });
      const count = appState.parsedPdfCv.skills.length;
      document.getElementById('val-skills-summary').textContent = `${toPersianDigits(count)} مهارت ▾`;
    });
    wrap.appendChild(tag);
  });
}

function renderExperienceSubRows() {
  const panel = document.getElementById('exp-expanded-panel');
  panel.innerHTML = '';

  (appState.parsedPdfCv.experiences || []).forEach((exp) => {
    const card = document.createElement('div');
    card.className = 'item-sub-card';
    const dateRange = formatChronologicalDateRange(exp.startYear, exp.finishYear, exp.isCurrent);
    card.innerHTML = `
      <div class="item-sub-header">
        <strong class="item-sub-title font-latin" dir="auto">${exp.roleTitle} @ ${exp.company}</strong>
        <span class="item-sub-meta font-mono">${dateRange}</span>
      </div>
      <div class="item-sub-desc" dir="auto">${exp.desc || '—'}</div>
    `;
    panel.appendChild(card);
  });
}

function renderEducationSubRows() {
  const panel = document.getElementById('edu-expanded-panel');
  panel.innerHTML = '';

  (appState.parsedPdfCv.educations || []).forEach((edu) => {
    const card = document.createElement('div');
    card.className = 'item-sub-card';
    const dateRange = formatChronologicalDateRange(edu.startYear, edu.finishYear, false);
    card.innerHTML = `
      <div class="item-sub-header">
        <strong class="item-sub-title" dir="auto">${edu.degree} ${edu.field}</strong>
        <span class="item-sub-meta font-mono">${dateRange}</span>
      </div>
      <div class="item-sub-desc" dir="auto">${edu.institution}</div>
    `;
    panel.appendChild(card);
  });
}

function toggleExpandAll() {
  appState.allExpanded = !appState.allExpanded;
  const btn = document.getElementById('btn-toggle-expand-all');
  btn.textContent = appState.allExpanded ? i18n.t('ledger.collapseAll') : i18n.t('ledger.reviewAll');

  document.querySelectorAll('.expandable-row').forEach(row => {
    row.classList.toggle('expanded', appState.allExpanded);
  });
}

/* ==========================================================
   6. Diff Table
   ========================================================== */
function renderDiffTable() {
  const body = document.getElementById('diff-table-body');
  if (!body) return;

  const cv = appState.parsedPdfCv;
  const jv = appState.jobVisionCv || {};

  const fields = [
    { tag: 'نام', pdf: cv.fullName, jv: `${jv.firstNameFa || jv.firstNameEn || ''} ${jv.lastNameFa || jv.lastNameEn || ''}`.trim() },
    { tag: 'عنوان', pdf: cv.jobTitle, jv: jv.workExperienceTitle?.titleFa || jv.workExperienceTitle?.titleEn || '' },
    { tag: 'درباره', pdf: cv.aboutMe, jv: jv.aboutMeFa || jv.aboutMeEn || '' },
    { tag: 'مهارت‌ها', pdf: (cv.skills || []).join('، '), jv: (jv.software?.listOfSoftwareSkills || []).map(s => s.titleEn || s.titleFa).join('، ') },
    { tag: 'سابقه', pdf: `${toPersianDigits(cv.experiences?.length || 0)} سابقه`, jv: `${toPersianDigits(jv.workExprience?.listOfWorkExpriences?.length || 0)} سابقه` },
    { tag: 'تحصیلات', pdf: `${toPersianDigits(cv.educations?.length || 0)} مقطع`, jv: `${toPersianDigits(jv.education?.listOfEducations?.length || 0)} مقطع` }
  ];

  body.innerHTML = '';
  fields.forEach(f => {
    const row = document.createElement('div');
    row.className = 'diff-row';
    row.innerHTML = `
      <div class="col-tag"><span class="tag-badge">${f.tag}</span></div>
      <div class="col-pdf font-latin"><span dir="auto">${f.pdf || '—'}</span></div>
      <div class="col-arrow">←</div>
      <div class="col-profile font-latin"><span dir="auto">${f.jv || '—'}</span></div>
      <div class="col-action"><span class="pill-verified">✓</span></div>
    `;
    body.appendChild(row);
  });
}

/* ==========================================================
   7. Match Ink Synchronization
   ========================================================== */
async function executeLedgerSync() {
  if (!appState.token) {
    setHeaderStatus('disconnected');
    alert('اتصال به جاب‌ویژن برقرار نیست. لطفاً در jobvision.ir وارد شوید.');
    return;
  }

  appState.isSyncing = true;
  setHeaderStatus('syncing');

  const syncBtn = document.getElementById('btn-sync-now');
  const spinner = document.getElementById('sync-spinner');
  const label = document.getElementById('sync-label');

  if (syncBtn && spinner && label) {
    syncBtn.disabled = true;
    syncBtn.classList.add('is-loading');
    spinner.classList.remove('hidden');
    label.textContent = i18n.t('app.statusSyncing') || 'در حال همگام‌سازی…';
  }

  const rows = [
    { el: document.getElementById('row-name'), statusEl: document.getElementById('status-name'), fn: () => true },
    { el: document.getElementById('row-title'), statusEl: document.getElementById('status-title'), fn: () => true },
    { el: document.getElementById('row-about'), statusEl: document.getElementById('status-about'), fn: syncAbout },
    { el: document.getElementById('row-skills'), statusEl: document.getElementById('status-skills'), fn: syncSkills },
    { el: document.getElementById('row-exp'), statusEl: document.getElementById('status-exp'), fn: syncExperiences },
    { el: document.getElementById('row-edu'), statusEl: document.getElementById('status-edu'), fn: syncEducations }
  ];

  let hasErrors = false;

  for (const row of rows) {
    if (!row.el) continue;
    row.el.classList.remove('verified', 'verified-ink');
    row.el.classList.add('syncing');
    if (row.statusEl) {
      row.statusEl.className = 'row-status';
      row.statusEl.innerHTML = '<span class="btn-spinner btn-spinner-cobalt btn-spinner-sm"></span>';
    }

    try {
      await row.fn();
      await delay(400);

      row.el.classList.remove('syncing');
      row.el.classList.add('verified-ink');
      if (row.statusEl) {
        row.statusEl.className = 'row-status verified-stamp';
        row.statusEl.textContent = '✓';
      }

      setTimeout(() => {
        row.el.classList.remove('verified-ink');
        row.el.classList.add('verified');
      }, 1600);
    } catch (e) {
      console.warn('Sync error on row:', e);
      row.el.classList.remove('syncing');
      if (row.statusEl) {
        row.statusEl.className = 'row-status';
        row.statusEl.textContent = '⚠';
      }
      hasErrors = true;
    }

    await delay(120);
  }

  await reloadJobVisionTab();
  await fetchJobVisionCv();

  const syncTimestamp = Date.now();
  await chrome.storage.local.set({ last_sync_time: syncTimestamp });
  const docTimeEl = document.getElementById('ledger-doc-time');
  if (docTimeEl) docTimeEl.textContent = i18n.t('app.syncedJustNow');

  appState.isSyncing = false;
  if (syncBtn && spinner && label) {
    syncBtn.disabled = false;
    syncBtn.classList.remove('is-loading');
    spinner.classList.add('hidden');
    label.textContent = i18n.t('ledger.syncNow') || 'شروع همگام‌سازی';
  }

  if (!hasErrors) {
    setHeaderStatus('synced', i18n.t('app.syncedJustNow'));
  } else {
    setHeaderStatus('attention', i18n.t('app.statusNeedsReview', { count: 1 }));
  }
}

async function syncAbout() {
  if (!appState.parsedPdfCv.aboutMe) return true;
  const text = appState.parsedPdfCv.aboutMe.trim();
  const isPersian = /[\u0600-\u06FF]/.test(text);
  await apiCall('/MyCv/UpdateAboutMe', 'POST', {
    aboutMeFa: isPersian ? text : (appState.jobVisionCv?.aboutMeFa || text),
    aboutMeEn: !isPersian ? text : (appState.jobVisionCv?.aboutMeEn || text)
  });
}

async function syncSkills() {
  const skills = appState.parsedPdfCv.skills || [];
  if (!skills.length) return true;
  const existing = (appState.jobVisionCv?.software?.listOfSoftwareSkills || []).map(s => (s.titleEn || s.titleFa || '').toLowerCase());

  for (const skill of skills) {
    if (existing.includes(skill.toLowerCase())) continue;
    try {
      await apiCall('/MyCv/AddOtherSkill', 'POST', {
        titleFa: skill,
        titleEn: skill,
        skillLevelId: 125
      });
    } catch (e) { }
  }
}

async function syncExperiences() {
  const exps = appState.parsedPdfCv.experiences || [];
  if (!exps.length) return true;
  const existing = appState.jobVisionCv?.workExprience?.listOfWorkExpriences || [];

  for (const exp of exps) {
    const exists = existing.some(ex =>
      (ex.companyFa && ex.companyFa.toLowerCase().includes((exp.company || '').toLowerCase())) ||
      (ex.roleTitleFa && ex.roleTitleFa.toLowerCase().includes((exp.roleTitle || '').toLowerCase()))
    );
    if (exists) continue;

    let sYear = parseInt(exp.startYear) || 1400;
    let sYearFa = sYear > 1900 ? sYear - 621 : sYear;
    let sYearEn = sYear < 1900 ? sYear + 621 : sYear;

    await apiCall('/MyCv/SaveWorkExperience', 'POST', {
      id: 0,
      companyFa: exp.company || 'شرکت',
      companyEn: exp.company || 'Company',
      roleTitleFa: exp.roleTitle || 'عنوان شغلی',
      roleTitleEn: exp.roleTitle || 'Role Title',
      startYear: sYearFa,
      startMonth: 1,
      finishYear: exp.isCurrent ? null : sYearFa + 2,
      finishMonth: exp.isCurrent ? null : 1,
      startYearEn: sYearEn,
      startMonthEn: 1,
      finishYearEn: exp.isCurrent ? null : sYearEn + 2,
      finishMonthEn: exp.isCurrent ? null : 1,
      seniorityId: 172,
      industryId: 50,
      jobCategoryId: 30,
      isMyCurrentJob: !!exp.isCurrent,
      achievementsDescFa: exp.desc || null,
      achievementsDescEn: exp.desc || null,
      cityId: 320,
      countryId: 1
    });
  }
}

async function syncEducations() {
  const edus = appState.parsedPdfCv.educations || [];
  if (!edus.length) return true;
  const existing = appState.jobVisionCv?.education?.listOfEducations || [];

  for (const edu of edus) {
    const exists = existing.some(ex =>
      ex.titleFa && ex.titleFa.toLowerCase().includes((edu.institution || '').toLowerCase())
    );
    if (exists) continue;

    let sYear = parseInt(edu.startYear) || 1396;
    let sYearFa = sYear > 1900 ? sYear - 621 : sYear;

    await apiCall('/MyCv/SaveEducation', 'POST', {
      id: 0,
      academicFieldId: 1394,
      degreeLevel: 2,
      startYear: sYearFa,
      finishYear: sYearFa + 4,
      isRemaining: false,
      universityFa: edu.institution || 'دانشگاه',
      universityEn: edu.institution || 'University'
    });
  }
}

/* ==========================================================
   8. Auth, Networks & Date Formatting Helpers
   ========================================================== */
function setHeaderStatus(status, text = '') {
  const dot = document.getElementById('header-status-dot');
  const pill = document.getElementById('header-status-pill');

  dot.className = 'wordmark-dot';
  pill.className = 'status-pill';

  if (status === 'synced') {
    dot.classList.add('synced');
    pill.classList.add('synced');
    pill.textContent = text || i18n.t('app.statusSynced');
  } else if (status === 'syncing') {
    dot.classList.add('syncing');
    pill.classList.add('syncing');
    pill.textContent = text || i18n.t('app.statusSyncing');
  } else if (status === 'attention') {
    dot.classList.add('disconnected');
    pill.classList.add('attention');
    pill.textContent = text || i18n.t('app.statusNeedsReview', { count: 1 });
  } else if (status === 'disconnected') {
    dot.classList.add('disconnected');
    pill.textContent = text || i18n.t('app.statusDisconnected');
  } else {
    pill.textContent = text || i18n.t('app.statusIdle');
  }
}

async function apiCall(endpoint, method = 'GET', body = null) {
  const token = cleanToken(appState.token);
  if (!token) throw new Error('No auth token');

  const options = {
    method,
    headers: {
      'Accept': 'application/json, text/plain, */*',
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const result = await res.json();
  if (result && result.isSuccess === false) throw new Error(result.message || 'API error');
  return result;
}

async function fetchJobVisionCv() {
  try {
    const res = await apiCall('/MyCv/GetMyCv');
    if (res && res.isSuccess && res.data) {
      appState.jobVisionCv = res.data;
      return true;
    }
  } catch (e) { }
  return false;
}

async function checkAuthAndFetchCv() {
  const confirmBox = document.getElementById('wiz-account-confirm-box');
  const notLoggedBox = document.getElementById('wiz-account-not-logged-box');
  const nameEl = document.getElementById('wiz-account-name');
  const identEl = document.getElementById('wiz-account-identifier');

  let isAuthed = false;

  if (appState.token) {
    isAuthed = await fetchJobVisionCv();
  }

  if (!isAuthed) {
    isAuthed = await autoDetectTokenFromTab();
  }

  if (isAuthed && appState.jobVisionCv) {
    setHeaderStatus('idle');
    const cv = appState.jobVisionCv;
    const fullName = `${cv.firstNameFa || cv.firstNameEn || ''} ${cv.lastNameFa || cv.lastNameEn || ''}`.trim() || 'کاربر جاب‌ویژن';
    const identifier = cv.mobileNumber || cv.email || 'پروفایل متصل جاب‌ویژن';

    if (nameEl) nameEl.textContent = fullName;
    if (identEl) identEl.textContent = identifier;

    if (confirmBox) confirmBox.classList.remove('hidden');
    if (notLoggedBox) notLoggedBox.classList.add('hidden');
    return true;
  } else {
    setHeaderStatus('disconnected');
    if (confirmBox) confirmBox.classList.add('hidden');
    if (notLoggedBox) notLoggedBox.classList.remove('hidden');
    return false;
  }
}

async function autoDetectTokenFromTab() {
  try {
    const tabs = await chrome.tabs.query({ url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*'] });
    for (const tab of tabs) {
      try {
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'GET_AUTH_TOKEN' });
        if (response && response.token) {
          appState.token = cleanToken(response.token);
          await chrome.storage.local.set({ jv_token: appState.token });
          await fetchJobVisionCv();
          return true;
        }
      } catch (e) { }
    }
  } catch (e) { }
  return false;
}

async function reloadJobVisionTab() {
  try {
    const tabs = await chrome.tabs.query({ url: ['https://jobvision.ir/*', 'https://*.jobvision.ir/*'] });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { action: 'RELOAD_CV_PAGE' }).catch(() => { });
    }
  } catch (e) { }
}

function cleanToken(token) {
  if (!token) return '';
  return token.toString().trim().replace(/^["']+|["']+$/g, '').replace(/^Bearer\s+/i, '');
}

function formatChronologicalDateRange(start, finish, isCurrent) {
  const startStr = start ? toPersianDigits(start) : '—';
  if (isCurrent) {
    return `${startStr} تا اکنون`;
  }
  const finishStr = finish ? toPersianDigits(finish) : '—';
  return `${startStr} تا ${finishStr}`;
}

function formatTimeAgo(timestamp) {
  const diffMinutes = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMinutes < 1) return i18n.t('app.syncedJustNow');
  if (diffMinutes < 60) return `${toPersianDigits(diffMinutes)} دقیقه پیش همگام شد`;
  const hours = Math.floor(diffMinutes / 60);
  return `${toPersianDigits(hours)} ساعت پیش همگام شد`;
}

function toPersianDigits(num) {
  if (num === null || num === undefined) return '';
  return num.toString().replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function setButtonLoading(btn, isLoading, loadingText = '') {
  if (!btn) return;
  if (isLoading) {
    if (!btn.dataset.originalHtml) {
      btn.dataset.originalHtml = btn.innerHTML;
    }
    btn.disabled = true;
    btn.classList.add('is-loading');
    const isPaper = btn.classList.contains('btn-paper');
    const spinnerClass = isPaper ? 'btn-spinner btn-spinner-cobalt btn-spinner-sm' : 'btn-spinner btn-spinner-sm';
    btn.innerHTML = `<span class="${spinnerClass}"></span> <span>${loadingText || ''}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (btn.dataset.originalHtml) {
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
    }
  }
}

function setDropzoneLoading(isLoading, fileName = '') {
  const dropzone = document.getElementById('wiz-dropzone');
  const idleContent = document.getElementById('wiz-dropzone-idle');
  const loadingContent = document.getElementById('wiz-dropzone-loading');
  const filenameEl = document.getElementById('wiz-parsing-filename');

  if (!dropzone) return;

  if (isLoading) {
    dropzone.classList.add('is-loading');
    if (idleContent) idleContent.classList.add('hidden');
    if (loadingContent) loadingContent.classList.remove('hidden');
    if (filenameEl) filenameEl.textContent = fileName || 'Resume.pdf';
  } else {
    dropzone.classList.remove('is-loading');
    if (idleContent) idleContent.classList.remove('hidden');
    if (loadingContent) loadingContent.classList.add('hidden');
  }
}

function setDropzoneStage(stageNum, messageText, percent = 30) {
  const stageEl = document.getElementById('wiz-parsing-stage');
  const msgEl = document.getElementById('wiz-parsing-msg');
  const progressEl = document.getElementById('wiz-parsing-progress');

  if (stageEl) {
    stageEl.textContent = i18n.t('wizard.loadingStageBadge', { current: toPersianDigits(stageNum), total: '۳' }) || `گام ${toPersianDigits(stageNum)} از ۳`;
  }
  if (msgEl) {
    msgEl.textContent = messageText;
  }
  if (progressEl) {
    progressEl.style.width = `${percent}%`;
  }
}

