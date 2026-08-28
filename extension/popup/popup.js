/**
 * JobVision CV Sync Pro - Popup Controller with Gemini AI
 */

// Configure PDF.js Worker
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '../lib/pdf.worker.min.js';
}

const API_BASE = 'https://candidateapi.jobvision.ir/api/v1';

// State
let appState = {
  token: '',
  geminiApiKey: '',
  geminiModel: 'gemini-3.6-flash',
  rawPdfText: '',
  currentUser: null,
  jobVisionCv: null,
  parsedPdfCv: {
    fullName: '',
    jobTitle: '',
    aboutMe: '',
    experiences: [],
    educations: [],
    skills: [],
    languages: []
  },
  diffs: {
    aboutMe: false,
    experiences: [],
    educations: [],
    skills: []
  }
};

// DOM Elements
const elements = {
  // Tabs
  tabBtns: document.querySelectorAll('.tab-btn'),
  tabContents: document.querySelectorAll('.tab-content'),

  // Header Status
  authStatusBadge: document.getElementById('auth-status-badge'),
  authStatusText: document.getElementById('auth-status-text'),

  // Upload Tab
  dropzone: document.getElementById('dropzone'),
  pdfInput: document.getElementById('pdf-input'),
  browseBtn: document.getElementById('browse-btn'),
  fileInfo: document.getElementById('file-info'),
  selectedFileName: document.getElementById('selected-file-name'),
  selectedFileSize: document.getElementById('selected-file-size'),
  clearFileBtn: document.getElementById('clear-file-btn'),
  aiReparseBtn: document.getElementById('ai-reparse-btn'),
  parsedDataSection: document.getElementById('parsed-data-section'),
  parsedFieldsCount: document.getElementById('parsed-fields-count'),

  // Parsed Form Fields
  pdfFullName: document.getElementById('pdf-fullname'),
  pdfJobTitle: document.getElementById('pdf-jobtitle'),
  pdfAboutMe: document.getElementById('pdf-aboutme'),
  aiImproveAboutMeBtn: document.getElementById('ai-improve-aboutme-btn'),
  pdfExpContainer: document.getElementById('pdf-experiences-container'),
  pdfEduContainer: document.getElementById('pdf-education-container'),
  pdfSkillsContainer: document.getElementById('pdf-skills-container'),
  countExp: document.getElementById('count-exp'),
  countEdu: document.getElementById('count-edu'),
  countSkills: document.getElementById('count-skills'),
  newSkillInput: document.getElementById('new-skill-input'),
  addSkillBtn: document.getElementById('add-skill-btn'),
  aiSuggestSkillsBtn: document.getElementById('ai-suggest-skills-btn'),
  goToSyncBtn: document.getElementById('go-to-sync-btn'),

  // Sync Tab
  refreshJvBtn: document.getElementById('refresh-jv-btn'),
  diffCountExp: document.getElementById('diff-count-exp'),
  diffCountEdu: document.getElementById('diff-count-edu'),
  diffCountSkills: document.getElementById('diff-count-skills'),
  jvCurrentAboutMe: document.getElementById('jv-current-aboutme'),
  pdfTargetAboutMe: document.getElementById('pdf-target-aboutme'),
  diffBoxExp: document.getElementById('diff-box-exp'),
  diffBoxEdu: document.getElementById('diff-box-edu'),
  diffBoxSkills: document.getElementById('diff-box-skills'),
  syncAllBtn: document.getElementById('sync-all-btn'),
  syncSectionBtns: document.querySelectorAll('.sync-section-btn'),

  // Settings Tab
  geminiKeyInput: document.getElementById('gemini-key-input'),
  geminiModelSelect: document.getElementById('gemini-model-select'),
  saveGeminiBtn: document.getElementById('save-gemini-btn'),
  aiStatusBadge: document.getElementById('ai-status-badge'),
  tokenInput: document.getElementById('token-input'),
  autoDetectTokenBtn: document.getElementById('auto-detect-token-btn'),
  saveTokenBtn: document.getElementById('save-token-btn'),

  // Overlay & Modal
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingText: document.getElementById('loading-text'),
  githubStarModal: document.getElementById('github-star-modal'),
  modalStarBtn: document.getElementById('modal-star-btn'),
  modalDismissBtn: document.getElementById('modal-dismiss-btn')
};

/* ==========================================================
   Initialization
   ========================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();
  await loadSavedSettings();
  await checkAuthAndFetchCv();
});

function setupEventListeners() {
  // Tabs Navigation
  elements.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  // GitHub Star Modal listeners
  if (elements.modalStarBtn) {
    elements.modalStarBtn.addEventListener('click', async () => {
      await chrome.storage.local.set({ github_starred: true });
      if (elements.githubStarModal) elements.githubStarModal.classList.add('hidden');
    });
  }

  if (elements.modalDismissBtn) {
    elements.modalDismissBtn.addEventListener('click', () => {
      if (elements.githubStarModal) elements.githubStarModal.classList.add('hidden');
    });
  }

  // Dropzone / File Select
  elements.browseBtn.addEventListener('click', () => elements.pdfInput.click());
  elements.pdfInput.addEventListener('change', handleFileSelect);

  elements.dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.dropzone.classList.add('dragover');
  });

  elements.dropzone.addEventListener('dragleave', () => {
    elements.dropzone.classList.remove('dragover');
  });

  elements.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      elements.pdfInput.files = e.dataTransfer.files;
      handleFileSelect();
    }
  });

  elements.clearFileBtn.addEventListener('click', clearFile);

  // AI Actions in Upload tab
  if (elements.aiReparseBtn) {
    elements.aiReparseBtn.addEventListener('click', () => {
      if (appState.rawPdfText) {
        processPdfWithBestEngine(appState.rawPdfText, true);
      } else {
        alert('لطفاً ابتدا یک فایل PDF رزومه انتخاب کنید.');
      }
    });
  }

  if (elements.aiImproveAboutMeBtn) {
    elements.aiImproveAboutMeBtn.addEventListener('click', aiImproveAboutMe);
  }

  if (elements.aiSuggestSkillsBtn) {
    elements.aiSuggestSkillsBtn.addEventListener('click', aiSuggestSkills);
  }

  // Accordions
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const body = header.nextElementSibling;
      const chevron = header.querySelector('.chevron');
      if (body.style.display === 'none') {
        body.style.display = 'flex';
        if (chevron) chevron.textContent = '▲';
      } else {
        body.style.display = 'none';
        if (chevron) chevron.textContent = '▼';
      }
    });
  });

  // Add Skill Manually
  elements.addSkillBtn.addEventListener('click', () => {
    const skill = elements.newSkillInput.value.trim();
    if (skill && !appState.parsedPdfCv.skills.includes(skill)) {
      appState.parsedPdfCv.skills.push(skill);
      renderSkillsTags();
      elements.newSkillInput.value = '';
    }
  });

  // Go to Sync Tab
  elements.goToSyncBtn.addEventListener('click', () => {
    updateStateFromInputs();
    calculateDiffs();
    switchTab('tab-sync');
  });

  // Sync Actions
  elements.refreshJvBtn.addEventListener('click', async () => {
    showLoading('در حال بارگذاری اطلاعات جاب‌ویژن...');
    await fetchJobVisionCv();
    calculateDiffs();
    hideLoading();
  });

  elements.syncSectionBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const section = btn.getAttribute('data-section');
      await syncSection(section);
    });
  });

  elements.syncAllBtn.addEventListener('click', syncAll);

  // Gemini AI Settings
  if (elements.saveGeminiBtn) {
    elements.saveGeminiBtn.addEventListener('click', saveAndTestGeminiKey);
  }

  if (elements.geminiModelSelect) {
    elements.geminiModelSelect.addEventListener('change', async () => {
      appState.geminiModel = elements.geminiModelSelect.value;
      await chrome.storage.local.set({ gemini_model: appState.geminiModel });
      updateAiBadge(!!appState.geminiApiKey);
    });
  }

  // JobVision Authentication Settings
  elements.saveTokenBtn.addEventListener('click', async () => {
    const rawToken = elements.tokenInput.value;
    const token = cleanToken(rawToken);
    if (!token) return alert('لطفاً توکن را وارد کنید.');
    appState.token = token;
    elements.tokenInput.value = token;
    await chrome.storage.local.set({ jv_token: appState.token });
    showLoading('در حال بررسی اتصال به جاب‌ویژن...');
    const success = await fetchJobVisionCv();
    hideLoading();
    if (success) {
      alert('✅ توکن با موفقیت ذخیره و اتصال به جاب‌ویژن برقرار شد!');
    } else {
      alert('⚠️ توکن ذخیره شد اما دریافت اطلاعات از جاب‌ویژن با خطا مواجه شد. لطفاً از معتبر بودن توکن یا باز بودن تب جاب‌ویژن اطمینان حاصل کنید.');
    }
  });

  elements.autoDetectTokenBtn.addEventListener('click', () => autoDetectTokenFromTab(false));
}

function switchTab(tabId) {
  elements.tabBtns.forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
  });
  elements.tabContents.forEach(c => {
    c.classList.toggle('active', c.id === tabId);
  });
}

function showLoading(text = 'در حال پردازش...') {
  elements.loadingText.textContent = text;
  elements.loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
  elements.loadingOverlay.classList.add('hidden');
}

/* ==========================================================
   Google Gemini AI Client Service
   ========================================================== */
async function callGeminiApi(prompt, systemInstruction = '', isJson = false) {
  if (!appState.geminiApiKey) {
    throw new Error('توکن هوش مصنوعی Gemini تنظیم نشده است. لطفاً ابتدا در تب تنظیمات، API Key خود را وارد کنید.');
  }

  const candidateModels = [
    appState.geminiModel || 'gemini-3.6-flash',
    'gemini-3.6-flash',
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-1.5-pro'
  ];
  // Filter duplicates
  const modelsToTry = [...new Set(candidateModels.filter(Boolean))];

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${appState.geminiApiKey}`;

      const bodyPayload = {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      };

      if (systemInstruction) {
        bodyPayload.systemInstruction = {
          parts: [{ text: systemInstruction }]
        };
      }

      if (isJson) {
        bodyPayload.generationConfig = {
          responseMimeType: 'application/json'
        };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyPayload)
      });

      if (!res.ok) {
        let errData;
        try {
          errData = await res.json();
        } catch (e) {}
        const errMsg = errData?.error?.message || `HTTP ${res.status}: ${res.statusText}`;

        // If model is sunsetted, not available, or not found, try next candidate model
        if (errMsg.includes('not available') || errMsg.includes('not found') || res.status === 404) {
          console.warn(`Model ${model} returned unavailable (${errMsg}). Trying next model fallback...`);
          lastError = new Error(errMsg);
          continue;
        }
        throw new Error(errMsg);
      }

      const data = await res.json();
      const candidate = data?.candidates?.[0];
      const textOutput = candidate?.content?.parts?.[0]?.text;
      if (!textOutput) {
        throw new Error('پاسخی از مدل هوش مصنوعی دریافت نشد.');
      }

      // If we switched to a working fallback model, persist it in state and UI
      if (model !== appState.geminiModel) {
        appState.geminiModel = model;
        if (elements.geminiModelSelect) elements.geminiModelSelect.value = model;
        await chrome.storage.local.set({ gemini_model: model });
        updateAiBadge(true);
      }

      return textOutput;
    } catch (err) {
      lastError = err;
      if (err.message.includes('not available') || err.message.includes('not found')) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('امکان برقراری ارتباط با مدل‌های هوش مصنوعی Gemini وجود ندارد.');
}

async function saveAndTestGeminiKey() {
  const rawKey = elements.geminiKeyInput.value.trim();
  if (!rawKey) {
    alert('لطفاً کلید هوش مصنوعی (Gemini API Key) را وارد کنید.');
    return;
  }
  appState.geminiApiKey = rawKey;
  appState.geminiModel = elements.geminiModelSelect.value;
  showLoading('در حال اعتبارسنجی و تست اتصال به Google Gemini AI...');
  try {
    await callGeminiApi('Respond with "Connection Successful" to test the API key.');
    await chrome.storage.local.set({
      gemini_api_key: appState.geminiApiKey,
      gemini_model: appState.geminiModel
    });
    updateAiBadge(true);
    alert('✅ اتصال به هوش مصنوعی Google Gemini با موفقیت تایید و فعال شد!');
  } catch (err) {
    console.error('Gemini test error:', err);
    updateAiBadge(false);
    alert('❌ خطا در اتصال به Gemini API:\n' + err.message);
  } finally {
    hideLoading();
  }
}

function updateAiBadge(active) {
  if (!elements.aiStatusBadge) return;
  if (active) {
    elements.aiStatusBadge.className = 'badge badge-ai active';
    elements.aiStatusBadge.textContent = `فعال (${appState.geminiModel.replace('gemini-', '')})`;
  } else {
    elements.aiStatusBadge.className = 'badge badge-ai';
    elements.aiStatusBadge.textContent = 'غیرفعال';
  }
}

async function parseResumeWithGemini(fullText) {
  const prompt = `You are an expert Iranian tech CV/resume analyzer for JobVision (جاب‌ویژن).
Extract structured resume data from the following resume text. Return a strict JSON object matching this schema:
{
  "fullName": "Full name of candidate",
  "jobTitle": "Standard professional title in Persian or English (e.g. Senior Frontend Engineer or توسعه‌دهنده فرانت‌اند)",
  "aboutMe": "Professional, well-crafted 2-3 paragraph summary for JobVision 'درباره من' in Persian or English based on resume language",
  "experiences": [
    {
      "roleTitle": "Exact role title",
      "company": "Company name",
      "startYear": 2021,
      "finishYear": 2024,
      "isCurrent": false,
      "desc": "Key responsibilities and achievements in concise bullet points"
    }
  ],
  "educations": [
    {
      "degree": "کارشناسی" or "کارشناسی ارشد" or "دکتری" or "دیپلم",
      "field": "Field of study (e.g. مهندسی کامپیوتر)",
      "institution": "University/Institution name",
      "startYear": 2017,
      "finishYear": 2021
    }
  ],
  "skills": ["Skill1", "Skill2", "Skill3"],
  "languages": ["انگلیسی", "فارسی"]
}

Important Instructions:
- For 'skills', extract standard individual technology and tool names (e.g. React, TypeScript, Docker, PostgreSQL, REST API).
- For 'startYear' and 'finishYear', use 4-digit integer numbers (Solar Hijri like 1399 or Gregorian like 2020). If currently working, set isCurrent: true.
- If certain fields are not mentioned, return empty array [] or empty string "".

Resume Content:
${fullText}`;

  const jsonText = await callGeminiApi(prompt, 'You extract structured resume JSON.', true);
  let cleaned = jsonText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
  }
  return JSON.parse(cleaned);
}

async function aiImproveAboutMe() {
  const currentAbout = elements.pdfAboutMe.value.trim() || appState.parsedPdfCv.aboutMe;
  const jobTitle = elements.pdfJobTitle.value.trim() || appState.parsedPdfCv.jobTitle || 'متخصص';
  const skills = appState.parsedPdfCv.skills.slice(0, 10).join(', ');

  if (!appState.geminiApiKey) {
    alert('لطفاً ابتدا در تب تنظیمات، کلید Google Gemini API خود را ثبت کنید.');
    switchTab('tab-settings');
    return;
  }

  showLoading('در حال بازنویسی و ارتقای حرفه‌ای خلاصه رزومه (About Me) با هوش مصنوعی...');
  try {
    const prompt = `You are a senior Iranian career coach and tech recruiter. Write a compelling, highly professional, ATS-optimized summary ("درباره من") in Persian for JobVision (جاب‌ویژن).
Candidate Title: ${jobTitle}
Top Skills: ${skills}
Current Draft / Context:
${currentAbout || 'No draft provided'}

Guidelines:
- Write 2-3 engaging, professional paragraphs in Persian (فارسی روان و محترمانه).
- Highlight technical competence, problem-solving mindset, and dedication to quality.
- Do NOT use exaggerated clichés; focus on practical value, growth, and team impact.
- Output ONLY the polished Persian text with no extra conversational remarks.`;

    const improved = await callGeminiApi(prompt);
    elements.pdfAboutMe.value = improved.trim();
    appState.parsedPdfCv.aboutMe = improved.trim();
    alert('✨ متن "درباره من" با موفقیت توسط هوش مصنوعی بازنویسی و ارتقا یافت!');
  } catch (err) {
    console.error('About Me AI error:', err);
    alert('خطا در بهبود با هوش مصنوعی: ' + err.message);
  } finally {
    hideLoading();
  }
}

async function aiSuggestSkills() {
  const jobTitle = elements.pdfJobTitle.value.trim() || appState.parsedPdfCv.jobTitle;
  if (!jobTitle) {
    alert('لطفاً ابتدا عنوان شغلی را مشخص کنید.');
    return;
  }

  if (!appState.geminiApiKey) {
    alert('لطفاً ابتدا در تب تنظیمات، کلید Google Gemini API خود را ثبت کنید.');
    switchTab('tab-settings');
    return;
  }

  showLoading('در حال یافتن برترین مهارت‌های ترند بازار کار برای این عنوان شغلی...');
  try {
    const existingSkills = appState.parsedPdfCv.skills || [];
    const prompt = `Suggest 8-12 essential, high-demand technical and domain skills for the job title "${jobTitle}" in the modern Iranian and global job market.
Candidate already has: ${existingSkills.join(', ')}

Return a strict JSON array of strings for NEW relevant skills only, e.g. ["Docker", "GraphQL", "CI/CD", "Next.js"]. Do not include duplicates.`;

    const jsonText = await callGeminiApi(prompt, 'Return JSON array only', true);
    let cleaned = jsonText.trim().replace(/^```json/, '').replace(/```$/, '').trim();
    const suggested = JSON.parse(cleaned);
    if (Array.isArray(suggested)) {
      let added = 0;
      for (const s of suggested) {
        const skillName = typeof s === 'string' ? s.trim() : '';
        if (skillName && !appState.parsedPdfCv.skills.some(es => es.toLowerCase() === skillName.toLowerCase())) {
          appState.parsedPdfCv.skills.push(skillName);
          added++;
        }
      }
      renderSkillsTags();
      alert(`✨ تعداد ${added} مهارت کلیدی و پرتقاضا توسط هوش مصنوعی به لیست اضافه شد.`);
    }
  } catch (err) {
    console.error('Skills AI error:', err);
    alert('خطا در پیشنهاد مهارت‌ها: ' + err.message);
  } finally {
    hideLoading();
  }
}

/* ==========================================================
   Token Helper & Page Extractor
   ========================================================== */
function cleanToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return '';
  let token = rawToken.trim();
  token = token.replace(/^["']|["']$/g, '');
  if (token.startsWith('Bearer ')) {
    token = token.substring(7).trim();
  }
  return token;
}

// Injected extractor function (runs directly in tab context)
function extractJobVisionAuthFromPage() {
  const jwtRegex = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.?[A-Za-z0-9_./+-]*/;

  function tryParseJson(str) {
    if (!str || typeof str !== 'string') return null;
    try {
      return JSON.parse(str);
    } catch (e) {
      return null;
    }
  }

  function extractTokenFromObject(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 5) return null;

    const directKeys = ['access_token', 'accessToken', 'token', 'id_token', 'jwt', 'bearerToken'];
    for (const k of directKeys) {
      if (obj[k] && typeof obj[k] === 'string' && obj[k].length > 20) {
        return obj[k];
      }
    }

    const subKeys = ['authResult', 'authnResult', 'authorization', 'auth', 'oauth', 'data'];
    for (const k of subKeys) {
      if (obj[k]) {
        const nested = typeof obj[k] === 'string' ? tryParseJson(obj[k]) : obj[k];
        const res = extractTokenFromObject(nested, depth + 1);
        if (res) return res;
      }
    }

    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (typeof val === 'string') {
        const match = val.match(jwtRegex);
        if (match) return match[0];
      } else if (typeof val === 'object' && val !== null && depth < 2) {
        const res = extractTokenFromObject(val, depth + 1);
        if (res) return res;
      }
    }

    return null;
  }

  let foundToken = null;
  let foundUser = null;

  const storages = [
    { name: 'localStorage', store: window.localStorage },
    { name: 'sessionStorage', store: window.sessionStorage }
  ];

  for (const { name, store } of storages) {
    if (!store) continue;
    try {
      const priorityKeys = [
        'CandidateClient_v2',
        'CandidateClient_v2_authnResult',
        'CandidateClient_v2_authResult',
        'CandidateClient_v2_userData'
      ];

      for (const pk of priorityKeys) {
        const val = store.getItem(pk);
        if (val) {
          const parsed = tryParseJson(val);
          if (parsed) {
            const t = extractTokenFromObject(parsed);
            if (t) {
              foundToken = t;
              foundUser = parsed.userData || parsed.user || null;
              break;
            }
          } else if (typeof val === 'string' && jwtRegex.test(val)) {
            const match = val.match(jwtRegex);
            if (match) {
              foundToken = match[0];
              break;
            }
          }
        }
      }

      if (foundToken) break;

      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (!key) continue;
        const val = store.getItem(key);
        if (!val) continue;

        const parsed = tryParseJson(val);
        if (parsed) {
          const t = extractTokenFromObject(parsed);
          if (t) {
            foundToken = t;
            foundUser = parsed.userData || parsed.user || null;
            break;
          }
        } else if (typeof val === 'string' && jwtRegex.test(val)) {
          const match = val.match(jwtRegex);
          if (match) {
            foundToken = match[0];
            break;
          }
        }
      }

      if (foundToken) break;
    } catch (e) {}
  }

  if (!foundToken && document.cookie) {
    const match = document.cookie.match(jwtRegex);
    if (match) {
      foundToken = match[0];
    }
  }

  if (foundToken) {
    foundToken = foundToken.trim().replace(/^["']|["']$/g, '');
    if (foundToken.startsWith('Bearer ')) {
      foundToken = foundToken.substring(7).trim();
    }
  }

  return { token: foundToken, user: foundUser };
}

/* ==========================================================
   Storage & Authentication
   ========================================================== */
async function loadSavedSettings() {
  const { jv_token, gemini_api_key, gemini_model } = await chrome.storage.local.get([
    'jv_token',
    'gemini_api_key',
    'gemini_model'
  ]);

  if (jv_token) {
    appState.token = cleanToken(jv_token);
    elements.tokenInput.value = appState.token;
  }

  if (gemini_api_key) {
    appState.geminiApiKey = gemini_api_key;
    if (elements.geminiKeyInput) elements.geminiKeyInput.value = gemini_api_key;
  }

  if (gemini_model) {
    appState.geminiModel = gemini_model;
    if (elements.geminiModelSelect) elements.geminiModelSelect.value = gemini_model;
  }

  updateAiBadge(!!appState.geminiApiKey);
}

async function autoDetectTokenFromTab(silent = false) {
  if (!silent) showLoading('در حال جستجو و اتصال خودکار به جاب‌ویژن...');
  try {
    const activeTabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const allJvTabs = await chrome.tabs.query({ url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*'] });

    const sortedTabs = [];
    if (activeTabs && activeTabs.length > 0 && activeTabs[0].url && activeTabs[0].url.includes('jobvision.ir')) {
      sortedTabs.push(activeTabs[0]);
    }
    for (const t of allJvTabs) {
      if (!sortedTabs.some(st => st.id === t.id)) {
        sortedTabs.push(t);
      }
    }

    let detectedToken = null;

    for (const tab of sortedTabs) {
      // 1. Try messaging content script
      try {
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'GET_AUTH_TOKEN' });
        if (response && response.token) {
          detectedToken = cleanToken(response.token);
        }
      } catch (msgErr) {}

      // 2. Fallback to programmatic script injection
      if (!detectedToken && chrome.scripting) {
        try {
          const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: extractJobVisionAuthFromPage
          });
          if (results && results[0] && results[0].result && results[0].result.token) {
            detectedToken = cleanToken(results[0].result.token);
          }
        } catch (injectErr) {
          console.warn('[JobVision CV Sync] Script injection failed on tab:', tab.id, injectErr);
        }
      }

      if (detectedToken) {
        appState.token = detectedToken;
        elements.tokenInput.value = detectedToken;
        await chrome.storage.local.set({ jv_token: detectedToken });
        const success = await fetchJobVisionCv();
        if (success) {
          if (!silent) alert('✅ اتصال به جاب‌ویژن با موفقیت برقرار شد!');
          return true;
        }
      }
    }

    // 3. Check cookies if available
    if (!detectedToken && chrome.cookies) {
      try {
        const cookies = await chrome.cookies.getAll({ domain: 'jobvision.ir' });
        const jwtRegex = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.?[A-Za-z0-9_./+-]*/;
        for (const cookie of cookies) {
          if (cookie.value && jwtRegex.test(cookie.value)) {
            const match = cookie.value.match(jwtRegex);
            if (match) {
              const candToken = cleanToken(match[0]);
              appState.token = candToken;
              elements.tokenInput.value = candToken;
              await chrome.storage.local.set({ jv_token: candToken });
              const success = await fetchJobVisionCv();
              if (success) {
                if (!silent) alert('✅ اتصال به جاب‌ویژن از طریق کوکی با موفقیت برقرار شد!');
                return true;
              }
            }
          }
        }
      } catch (cookieErr) {
        console.warn('[JobVision CV Sync] Cookie scan failed:', cookieErr);
      }
    }

    if (sortedTabs.length === 0) {
      if (!silent) alert('تب باز جاب‌ویژن پیدا نشد. لطفاً در یک تب وارد سایت jobvision.ir شوید و لاگین کنید.');
      return false;
    }

    if (!silent) {
      alert('کاربر در جاب‌ویژن لاگین نیست یا توکن یافت نشد. لطفاً در سایت jobvision.ir وارد حساب کاربری خود شوید.');
    }
    return false;
  } catch (err) {
    console.error('Error detecting token:', err);
    if (!silent) alert('خطا در تشخیص خودکار توکن: ' + err.message);
    return false;
  } finally {
    if (!silent) hideLoading();
  }
}

async function checkAuthAndFetchCv() {
  let connected = false;
  if (appState.token) {
    connected = await fetchJobVisionCv();
  }
  
  if (!connected) {
    await autoDetectTokenFromTab(true);
  }
}

/* ==========================================================
   JobVision API Operations
   ========================================================= */
async function apiCall(endpoint, method = 'GET', body = null) {
  const token = cleanToken(appState.token);
  if (!token) {
    throw new Error('توکن جاب‌ویژن یافت نشد. لطفاً مجدداً اتصال را برقرار کنید.');
  }

  const headers = {
    'Accept': 'application/json, text/plain, */*',
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  const options = {
    method,
    headers
  };

  if (body) {
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, options);
  if (!response.ok) {
    let errJson;
    try {
      errJson = await response.json();
    } catch (e) {}
    const msg = errJson?.message || `خطای سرور (${response.status}): ${response.statusText}`;
    throw new Error(msg);
  }

  const result = await response.json();
  if (result && result.isSuccess === false) {
    throw new Error(result.message || 'عملیات در سرور جاب‌ویژن با خطا مواجه شد.');
  }
  return result;
}

async function fetchJobVisionCv() {
  if (!appState.token) {
    updateAuthBadge(false);
    return false;
  }

  try {
    const res = await apiCall('/MyCv/GetMyCv');
    if (res.isSuccess && res.data) {
      appState.jobVisionCv = res.data;
      const name = res.data.firstNameFa ? `${res.data.firstNameFa} ${res.data.lastNameFa}` : (res.data.firstNameEn ? `${res.data.firstNameEn} ${res.data.lastNameEn}` : 'کاربر جاب‌ویژن');
      updateAuthBadge(true, name);
      renderCurrentJvData();
      return true;
    } else {
      updateAuthBadge(false);
      return false;
    }
  } catch (err) {
    console.error('Failed to fetch CV:', err);
    updateAuthBadge(false);
    return false;
  }
}

function updateAuthBadge(connected, name = '') {
  const dot = elements.authStatusBadge.querySelector('.status-dot');
  if (connected) {
    dot.className = 'status-dot connected';
    elements.authStatusText.textContent = name || 'متصل به جاب‌ویژن';
  } else {
    dot.className = 'status-dot disconnected';
    elements.authStatusText.textContent = 'عدم اتصال (نیاز به توکن)';
  }
}

/* ==========================================================
   PDF Resume Parsing & Best Engine Execution
   ========================================================== */
async function handleFileSelect() {
  const file = elements.pdfInput.files[0];
  if (!file) return;

  elements.selectedFileName.textContent = file.name;
  elements.selectedFileSize.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
  elements.fileInfo.classList.remove('hidden');

  showLoading('در حال استخراج و تحلیل ساختار متن رزومه PDF...');

  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = '';
    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map(item => item.str);
      fullText += strings.join(' ') + '\n';
    }

    await processPdfWithBestEngine(fullText);
  } catch (err) {
    console.error('PDF parsing failed:', err);
    alert('خطا در خواندن فایل PDF: ' + err.message);
  } finally {
    hideLoading();
  }
}

async function processPdfWithBestEngine(fullText, forceAi = false) {
  appState.rawPdfText = fullText;

  if (appState.geminiApiKey) {
    showLoading('در حال تحلیل هوشمند و استخراج ساختاریافته رزومه با Google Gemini AI...');
    try {
      const aiData = await parseResumeWithGemini(fullText);
      if (aiData && (aiData.fullName || aiData.jobTitle || (aiData.experiences && aiData.experiences.length))) {
        appState.parsedPdfCv = {
          fullName: aiData.fullName || '',
          jobTitle: aiData.jobTitle || '',
          aboutMe: aiData.aboutMe || '',
          experiences: Array.isArray(aiData.experiences) ? aiData.experiences : [],
          educations: Array.isArray(aiData.educations) ? aiData.educations : [],
          skills: Array.isArray(aiData.skills) ? aiData.skills : [],
          languages: Array.isArray(aiData.languages) ? aiData.languages : []
        };
        renderParsedData();
        elements.parsedDataSection.classList.remove('hidden');
        return;
      }
    } catch (aiErr) {
      console.warn('Gemini parsing error, falling back to local parser:', aiErr);
      if (forceAi) {
        alert('خطا در تحلیل با هوش مصنوعی: ' + aiErr.message + '\n\nاز استخراج محلی پیش‌فرض استفاده شد.');
      }
    }
  } else if (forceAi) {
    alert('توکن هوش مصنوعی وارد نشده است. لطفاً ابتدا در تب تنظیمات، کلید Gemini API خود را وارد نمایید.');
  }

  // Local heuristic parser fallback
  showLoading('در حال تحلیل ساختار متن رزومه...');
  parseResumeContent(fullText);
  renderParsedData();
  elements.parsedDataSection.classList.remove('hidden');
}

function clearFile() {
  elements.pdfInput.value = '';
  appState.rawPdfText = '';
  elements.fileInfo.classList.add('hidden');
  elements.parsedDataSection.classList.add('hidden');
}

/**
 * Heuristic section parsing fallback for English & Persian CVs
 */
function parseResumeContent(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  
  // Basic Info Extraction
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+98|0)?9\d{9}/);
  
  // Detect Name (usually top 3 lines)
  let name = lines[0] || '';
  if (name.length > 40) name = name.substring(0, 40);

  // Common Section Keywords
  const sectionKeywords = {
    about: ['about me', 'summary', 'profile', 'خلاصه رزومه', 'درباره من', 'توضیحات'],
    experience: ['experience', 'work experience', 'employment', 'سوابق شغلی', 'سوابق کاری', 'تجربه کاری'],
    education: ['education', 'academic', 'تحصیلات', 'سوابق تحصیلی', 'مدارک تحصیلی'],
    skills: ['skills', 'technical skills', 'tools', 'مهارت‌ها', 'نرم‌افزارها', 'مهارت‌های فردی'],
    languages: ['languages', 'زبان‌ها', 'زبان']
  };

  let currentSection = 'header';
  let aboutLines = [];
  let expLines = [];
  let eduLines = [];
  let skillWords = new Set();

  for (const line of lines) {
    const lower = line.toLowerCase();
    
    // Check if line is a section header
    if (sectionKeywords.about.some(k => lower.includes(k))) {
      currentSection = 'about';
      continue;
    } else if (sectionKeywords.experience.some(k => lower.includes(k))) {
      currentSection = 'experience';
      continue;
    } else if (sectionKeywords.education.some(k => lower.includes(k))) {
      currentSection = 'education';
      continue;
    } else if (sectionKeywords.skills.some(k => lower.includes(k))) {
      currentSection = 'skills';
      continue;
    } else if (sectionKeywords.languages.some(k => lower.includes(k))) {
      currentSection = 'languages';
      continue;
    }

    // Collect per section
    if (currentSection === 'about') {
      aboutLines.push(line);
    } else if (currentSection === 'experience') {
      expLines.push(line);
    } else if (currentSection === 'education') {
      eduLines.push(line);
    } else if (currentSection === 'skills') {
      line.split(/[,|•·\n\t]/).map(s => s.trim()).filter(s => s.length > 1).forEach(s => skillWords.add(s));
    }
  }

  // Fallback skills detection from full text for common technologies
  const techKeywords = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js',
    'PHP', 'Laravel', 'Python', 'Django', 'FastAPI', 'Go', 'Docker', 'Kubernetes',
    'Git', 'GitLab', 'GitHub', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
    'HTML', 'CSS', 'Tailwind', 'Sass', 'REST API', 'GraphQL', 'Linux', 'AWS', 'GCP'
  ];

  techKeywords.forEach(tech => {
    const regex = new RegExp(`\\b${tech.replace('.', '\\.')}\\b`, 'i');
    if (regex.test(text)) {
      skillWords.add(tech);
    }
  });

  const experiences = parseExperiencesFromLines(expLines);
  const educations = parseEducationsFromLines(eduLines);

  appState.parsedPdfCv = {
    fullName: name,
    jobTitle: lines[1] || 'Software Engineer',
    aboutMe: aboutLines.join(' ').substring(0, 800),
    experiences: experiences.length ? experiences : [{
      roleTitle: 'Software Developer',
      company: 'Tech Company',
      startYear: 2021,
      finishYear: 2024,
      isCurrent: false,
      desc: 'Developed scalable web applications.'
    }],
    educations: educations.length ? educations : [{
      degree: 'کارشناسی / Bachelor',
      field: 'مهندسی کامپیوتر / Computer Engineering',
      institution: 'دانشگاه / University',
      startYear: 2017,
      finishYear: 2021
    }],
    skills: Array.from(skillWords),
    languages: ['انگلیسی / English']
  };
}

function parseExperiencesFromLines(lines) {
  const exps = [];
  let current = null;

  for (const line of lines) {
    const yearMatch = line.match(/(\d{4})\s*[-–—toتا]\s*(\d{4}|present|حال|اکنون)/i);
    if (yearMatch) {
      if (current) exps.push(current);
      current = {
        roleTitle: line.split(/[-–—|@]/)[0]?.trim() || 'Software Engineer',
        company: line.split(/[-–—|@]/)[1]?.trim() || 'Company',
        startYear: parseInt(yearMatch[1]),
        finishYear: yearMatch[2].match(/\d{4}/) ? parseInt(yearMatch[2]) : new Date().getFullYear(),
        isCurrent: !yearMatch[2].match(/\d{4}/),
        desc: ''
      };
    } else if (current) {
      current.desc += ' ' + line;
    }
  }
  if (current) exps.push(current);
  return exps;
}

function parseEducationsFromLines(lines) {
  const edus = [];
  for (const line of lines) {
    const yearMatch = line.match(/(\d{4})/);
    if (line.toLowerCase().includes('university') || line.includes('دانشگاه') || line.toLowerCase().includes('bachelor') || line.includes('کارشناسی')) {
      edus.push({
        degree: line.includes('Master') || line.includes('ارشد') ? 'کارشناسی ارشد' : 'کارشناسی',
        field: 'مهندسی کامپیوتر / نرم‌افزار',
        institution: line.split(/[,|-]/)[0]?.trim() || 'University',
        startYear: yearMatch ? parseInt(yearMatch[1]) : 2016,
        finishYear: yearMatch ? parseInt(yearMatch[1]) + 4 : 2020
      });
    }
  }
  return edus;
}

/* ==========================================================
   UI Renderers
   ========================================================== */
function renderParsedData() {
  const cv = appState.parsedPdfCv;
  elements.pdfFullName.value = cv.fullName;
  elements.pdfJobTitle.value = cv.jobTitle;
  elements.pdfAboutMe.value = cv.aboutMe;

  // Counts
  elements.countExp.textContent = cv.experiences.length;
  elements.countEdu.textContent = cv.educations.length;
  elements.countSkills.textContent = cv.skills.length;
  elements.parsedFieldsCount.textContent = `${cv.experiences.length + cv.educations.length + cv.skills.length} فیلد استخراج شد`;

  // Render Experiences
  elements.pdfExpContainer.innerHTML = '';
  cv.experiences.forEach((exp) => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div class="item-card-title">${exp.roleTitle} @ ${exp.company}</div>
      <div class="item-card-subtitle">${exp.startYear} - ${exp.isCurrent ? 'تاکنون' : exp.finishYear}</div>
      <div class="item-card-desc">${exp.desc || 'بدون توضیحات'}</div>
    `;
    elements.pdfExpContainer.appendChild(card);
  });

  // Render Education
  elements.pdfEduContainer.innerHTML = '';
  cv.educations.forEach((edu) => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div class="item-card-title">${edu.degree} - ${edu.field}</div>
      <div class="item-card-subtitle">${edu.institution} (${edu.startYear} - ${edu.finishYear})</div>
    `;
    elements.pdfEduContainer.appendChild(card);
  });

  // Render Skills
  renderSkillsTags();
}

function renderSkillsTags() {
  elements.pdfSkillsContainer.innerHTML = '';
  appState.parsedPdfCv.skills.forEach((skill, idx) => {
    const tag = document.createElement('span');
    tag.className = 'skill-tag';
    tag.innerHTML = `${skill} <span class="remove-skill" data-idx="${idx}">✕</span>`;
    tag.querySelector('.remove-skill').addEventListener('click', () => {
      appState.parsedPdfCv.skills.splice(idx, 1);
      renderSkillsTags();
    });
    elements.pdfSkillsContainer.appendChild(tag);
  });
  elements.countSkills.textContent = appState.parsedPdfCv.skills.length;
}

function updateStateFromInputs() {
  appState.parsedPdfCv.fullName = elements.pdfFullName.value.trim();
  appState.parsedPdfCv.jobTitle = elements.pdfJobTitle.value.trim();
  appState.parsedPdfCv.aboutMe = elements.pdfAboutMe.value.trim();
}

/* ==========================================================
   Diff Engine & Sync Actions
   ========================================================== */
function renderCurrentJvData() {
  if (!appState.jobVisionCv) return;
  const jv = appState.jobVisionCv;
  elements.jvCurrentAboutMe.textContent = jv.aboutMeFa || jv.aboutMeEn || '(خالی)';
}

function calculateDiffs() {
  const jv = appState.jobVisionCv || {};
  const pdf = appState.parsedPdfCv;

  // About Me
  elements.pdfTargetAboutMe.textContent = pdf.aboutMe || '(خالی)';
  const currentAbout = jv.aboutMeFa || jv.aboutMeEn || '';
  const aboutChanged = pdf.aboutMe && pdf.aboutMe !== currentAbout;
  document.getElementById('sync-hint-aboutme').textContent = aboutChanged ? 'تغییر جدید موجود است' : 'همگام است';

  // Work Experience
  const jvExps = jv.workExprience?.listOfWorkExpriences || [];
  elements.diffCountExp.textContent = `${pdf.experiences.length} سابقه`;
  elements.diffBoxExp.innerHTML = '';
  pdf.experiences.forEach(exp => {
    const row = document.createElement('div');
    row.className = 'diff-row';
    row.innerHTML = `
      <div>
        <strong>${exp.roleTitle}</strong> در ${exp.company}
        <div style="color: #94a3b8; font-size: 10px;">${exp.startYear} - ${exp.isCurrent ? 'تاکنون' : exp.finishYear}</div>
      </div>
      <span class="diff-tag-added">جدید از PDF</span>
    `;
    elements.diffBoxExp.appendChild(row);
  });

  // Education
  const jvEdus = jv.education?.listOfEducations || [];
  elements.diffCountEdu.textContent = `${pdf.educations.length} مدرک`;
  elements.diffBoxEdu.innerHTML = '';
  pdf.educations.forEach(edu => {
    const row = document.createElement('div');
    row.className = 'diff-row';
    row.innerHTML = `
      <div>
        <strong>${edu.degree} - ${edu.field}</strong>
        <div style="color: #94a3b8; font-size: 10px;">${edu.institution} (${edu.startYear} - ${edu.finishYear})</div>
      </div>
      <span class="diff-tag-added">جدید از PDF</span>
    `;
    elements.diffBoxEdu.appendChild(row);
  });

  // Skills
  const existingSkills = (jv.software?.listOfSoftwareSkills || []).map(s => s.titleEn || s.titleFa);
  const newSkills = pdf.skills.filter(s => !existingSkills.some(es => es.toLowerCase() === s.toLowerCase()));
  elements.diffCountSkills.textContent = `${newSkills.length} مهارت جدید`;
  elements.diffBoxSkills.innerHTML = '';
  newSkills.forEach(s => {
    const row = document.createElement('div');
    row.className = 'diff-row';
    row.innerHTML = `
      <span>${s}</span>
      <span class="diff-tag-added">+ افزودن</span>
    `;
    elements.diffBoxSkills.appendChild(row);
  });
}

/* ==========================================================
   Full Sync Engine & JobVision API Actions
   ========================================================== */
async function syncAboutMe() {
  if (!appState.parsedPdfCv.aboutMe) {
    throw new Error('متن درباره من در رزومه استخراج شده خالی است.');
  }

  const aboutText = appState.parsedPdfCv.aboutMe.trim();
  const isPersian = /[\u0600-\u06FF]/.test(aboutText);

  const payload = {
    aboutMeFa: isPersian ? aboutText : (appState.jobVisionCv?.aboutMeFa || aboutText),
    aboutMeEn: !isPersian ? aboutText : (appState.jobVisionCv?.aboutMeEn || aboutText)
  };

  const res = await apiCall('/MyCv/UpdateAboutMe', 'POST', payload);
  return res;
}

async function syncExperiences() {
  const experiences = appState.parsedPdfCv.experiences || [];
  if (experiences.length === 0) {
    throw new Error('سابقه شغلی برای همگام‌سازی یافت نشد.');
  }

  const existingExps = appState.jobVisionCv?.workExprience?.listOfWorkExpriences || [];
  let addedCount = 0;

  for (const exp of experiences) {
    // Avoid exact duplicate
    const exists = existingExps.some(ex => {
      const sameComp = (ex.companyFa && ex.companyFa.toLowerCase().includes((exp.company || '').toLowerCase())) ||
                       (ex.companyEn && ex.companyEn.toLowerCase().includes((exp.company || '').toLowerCase()));
      const sameRole = (ex.roleTitleFa && ex.roleTitleFa.toLowerCase().includes((exp.roleTitle || '').toLowerCase())) ||
                       (ex.roleTitleEn && ex.roleTitleEn.toLowerCase().includes((exp.roleTitle || '').toLowerCase()));
      return sameComp && sameRole;
    });

    if (exists) {
      console.log('Skipping existing experience:', exp.roleTitle, '@', exp.company);
      continue;
    }

    let rawStart = parseInt(exp.startYear) || 1400;
    let rawFinish = exp.isCurrent ? null : (parseInt(exp.finishYear) || null);

    let startYearFa = rawStart > 1900 ? (rawStart - 621) : rawStart;
    let startYearEn = rawStart < 1900 ? (rawStart + 621) : rawStart;

    let finishYearFa = rawFinish ? (rawFinish > 1900 ? (rawFinish - 621) : rawFinish) : null;
    let finishYearEn = rawFinish ? (rawFinish < 1900 ? (rawFinish + 621) : rawFinish) : null;

    const payload = {
      id: 0,
      companyId: null,
      companyFa: exp.company || 'شرکت',
      companyEn: exp.company || 'Company',
      roleTitleFa: exp.roleTitle || 'عنوان شغلی',
      roleTitleEn: exp.roleTitle || 'Role Title',
      startYear: startYearFa,
      startMonth: 1,
      finishYear: exp.isCurrent ? null : finishYearFa,
      finishMonth: exp.isCurrent ? null : 1,
      startYearEn: startYearEn,
      startMonthEn: 1,
      finishYearEn: exp.isCurrent ? null : finishYearEn,
      finishMonthEn: exp.isCurrent ? null : 1,
      seniorityId: 172, // Senior Specialist
      industryId: 50, // IT / Software
      jobCategoryId: 30, // Software Development
      isMyCurrentJob: !!exp.isCurrent,
      achievementsDescFa: exp.desc || null,
      achievementsDescEn: exp.desc || null,
      cityId: 320, // Tehran
      countryId: 1 // Iran
    };

    await apiCall('/MyCv/SaveWorkExperience', 'POST', payload);
    addedCount++;
  }

  return addedCount;
}

async function syncEducations() {
  const educations = appState.parsedPdfCv.educations || [];
  if (educations.length === 0) {
    throw new Error('سابقه تحصیلی برای همگام‌سازی یافت نشد.');
  }

  const existingEdus = appState.jobVisionCv?.education?.listOfEducations || [];
  let addedCount = 0;

  for (const edu of educations) {
    const exists = existingEdus.some(ex => {
      const sameUni = (ex.titleFa && ex.titleFa.toLowerCase().includes((edu.institution || '').toLowerCase())) ||
                      (ex.titleEn && ex.titleEn.toLowerCase().includes((edu.institution || '').toLowerCase()));
      return sameUni;
    });

    if (exists) {
      console.log('Skipping existing education:', edu.institution);
      continue;
    }

    let rawStart = parseInt(edu.startYear) || 1396;
    let rawFinish = parseInt(edu.finishYear) || (rawStart + 4);

    let startYearFa = rawStart > 1900 ? (rawStart - 621) : rawStart;
    let finishYearFa = rawFinish > 1900 ? (rawFinish - 621) : rawFinish;

    let degreeId = 2; // Bachelor
    const degStr = (edu.degree || '').toLowerCase();
    if (degStr.includes('ارشد') || degStr.includes('master')) degreeId = 3;
    else if (degStr.includes('دکتری') || degStr.includes('phd') || degStr.includes('doctor')) degreeId = 4;
    else if (degStr.includes('کاردانی') || degStr.includes('associate') || degStr.includes('دیپلم')) degreeId = 1;

    const payload = {
      id: 0,
      academicFieldId: 1394, // نرم افزار کامپیوتر
      averageGrade: null,
      degreeLevel: degreeId,
      startYear: startYearFa,
      finishYear: finishYearFa,
      isRemaining: false,
      universityFa: edu.institution || 'دانشگاه',
      universityEn: edu.institution || 'University'
    };

    await apiCall('/MyCv/SaveEducation', 'POST', payload);
    addedCount++;
  }

  return addedCount;
}

async function syncSkills() {
  const skills = appState.parsedPdfCv.skills || [];
  if (skills.length === 0) {
    throw new Error('مهارتی برای همگام‌سازی یافت نشد.');
  }

  const existingSkills = (appState.jobVisionCv?.software?.listOfSoftwareSkills || []).map(s => (s.titleEn || s.titleFa || '').toLowerCase());
  let addedCount = 0;

  for (const skill of skills) {
    if (existingSkills.includes(skill.toLowerCase())) continue;

    try {
      await apiCall('/MyCv/AddOtherSkill', 'POST', {
        titleFa: skill,
        titleEn: skill,
        skillLevelId: 125 // Advanced
      });
      addedCount++;
    } catch (err) {
      console.warn(`Skill "${skill}" skip/error:`, err.message);
    }
  }

  return addedCount;
}

async function reloadJobVisionTab() {
  try {
    const tabs = await chrome.tabs.query({ url: ['https://jobvision.ir/*', 'https://*.jobvision.ir/*'] });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { action: 'RELOAD_CV_PAGE' }).catch(() => {});
    }
  } catch (e) {}
}

async function promptGitHubStar() {
  try {
    const { github_starred } = await chrome.storage.local.get('github_starred');
    if (!github_starred && elements.githubStarModal) {
      setTimeout(() => {
        elements.githubStarModal.classList.remove('hidden');
      }, 500);
    }
  } catch (e) {}
}

async function syncSection(section) {
  if (!appState.token) {
    alert('ابتدا به جاب‌ویژن متصل شوید.');
    return;
  }

  showLoading(`در حال همگام‌سازی بخش ${section}...`);

  try {
    if (section === 'aboutme') {
      await syncAboutMe();
      alert('بخش "درباره من" با موفقیت در جاب‌ویژن به‌روزرسانی شد.');
    } else if (section === 'experience') {
      const count = await syncExperiences();
      alert(`سوابق شغلی با موفقیت همگام‌سازی شدند (${count} سابقه جدید ثبت شد).`);
    } else if (section === 'education') {
      const count = await syncEducations();
      alert(`سوابق تحصیلی با موفقیت همگام‌سازی شدند (${count} مدرک جدید ثبت شد).`);
    } else if (section === 'skills') {
      const count = await syncSkills();
      alert(`مهارت‌ها با موفقیت همگام‌سازی شدند (${count} مهارت جدید اضافه شد).`);
    }

    await fetchJobVisionCv();
    calculateDiffs();
    await reloadJobVisionTab();
    notifyPageToast(`بخش ${section} با موفقیت در جاب‌ویژن همگام‌سازی و صفحه به‌روزرسانی شد.`);
    await promptGitHubStar();
  } catch (err) {
    console.error(`Sync error (${section}):`, err);
    alert(`خطا در همگام‌سازی بخش ${section}:\n` + err.message);
  } finally {
    hideLoading();
  }
}

async function syncAll() {
  if (!appState.token) {
    alert('ابتدا به جاب‌ویژن متصل شوید.');
    return;
  }

  showLoading('در حال همگام‌سازی یکپارچه تمام فیلدهای رزومه با جاب‌ویژن...');

  let errors = [];

  try {
    // 1. Sync About Me
    if (appState.parsedPdfCv.aboutMe) {
      try {
        await syncAboutMe();
      } catch (e) {
        errors.push(`درباره من: ${e.message}`);
      }
    }

    // 2. Sync Experiences
    if (appState.parsedPdfCv.experiences && appState.parsedPdfCv.experiences.length > 0) {
      try {
        await syncExperiences();
      } catch (e) {
        errors.push(`سوابق شغلی: ${e.message}`);
      }
    }

    // 3. Sync Education
    if (appState.parsedPdfCv.educations && appState.parsedPdfCv.educations.length > 0) {
      try {
        await syncEducations();
      } catch (e) {
        errors.push(`سوابق تحصیلی: ${e.message}`);
      }
    }

    // 4. Sync Skills
    if (appState.parsedPdfCv.skills && appState.parsedPdfCv.skills.length > 0) {
      try {
        await syncSkills();
      } catch (e) {
        errors.push(`مهارت‌ها: ${e.message}`);
      }
    }

    await fetchJobVisionCv();
    calculateDiffs();
    await reloadJobVisionTab();

    if (errors.length === 0) {
      notifyPageToast('تمام اطلاعات رزومه با موفقیت در جاب‌ویژن همگام‌سازی شدند! ✅');
      alert('🎉 تمام بخش‌های رزومه با موفقیت در جاب‌ویژن ذخیره و صفحه رزومه به‌روزرسانی شد!');
      await promptGitHubStar();
    } else {
      alert('⚠️ همگام‌سازی با چند هشدار به پایان رسید:\n' + errors.join('\n'));
      await promptGitHubStar();
    }
  } catch (err) {
    console.error('Sync all error:', err);
    alert('خطا در همگام‌سازی یکپارچه:\n' + err.message);
  } finally {
    hideLoading();
  }
}

async function notifyPageToast(msg) {
  try {
    const tabs = await chrome.tabs.query({ url: ['https://jobvision.ir/*', 'https://*.jobvision.ir/*'] });
    if (tabs && tabs.length > 0) {
      await chrome.tabs.sendMessage(tabs[0].id, {
        action: 'SHOW_TOAST',
        message: msg,
        toastType: 'success'
      });
    }
  } catch (e) {}
}
