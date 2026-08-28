/**
 * JobVision CV Sync Pro — Wizard Controller
 * Manages 5-Step Guided Onboarding State Machine & Interactive Review Form
 */

import { STORAGE_KEYS } from '../constants/action-types.js';
import { storageService } from '../services/storage.service.js';
import { geminiService } from '../services/gemini.service.js';
import { pdfExtractorService } from '../services/pdf-extractor.service.js';
import { jobVisionApiService } from '../services/jobvision-api.service.js';
import { toPersianDigits, formatChronologicalDateRange, delay } from '../utils/formatters.util.js';
import { setButtonLoading, setDropzoneLoading, setDropzoneStage } from '../utils/ui.util.js';

export class WizardController {
  constructor(appContext) {
    this.ctx = appContext;
    this.setupEventListeners();
  }

  setupEventListeners() {
    this.setupStep1Listeners();
    this.setupStep2Listeners();
    this.setupStep3Listeners();
    this.setupStep4Listeners();
    this.setupStep5Listeners();
  }

  /* --------------------------------------------------------
     Step 1: Account Connection
     -------------------------------------------------------- */
  setupStep1Listeners() {
    const recheckBtn = document.getElementById('btn-wiz-recheck-login');
    if (recheckBtn) {
      recheckBtn.addEventListener('click', async () => {
        setButtonLoading(recheckBtn, true, window.i18n ? window.i18n.t('wizard.recheckingAuth') : 'در حال بررسی…');
        try {
          await this.ctx.checkAuthAndFetchCv();
        } finally {
          setButtonLoading(recheckBtn, false);
        }
      });
    }

    const confirmBtn = document.getElementById('btn-wiz-confirm-account');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => this.goToWizardStep(2));
    }

    const switchBtn = document.getElementById('btn-wiz-switch-account');
    if (switchBtn) {
      switchBtn.addEventListener('click', async () => {
        this.ctx.state.token = '';
        jobVisionApiService.setToken('');
        await storageService.remove(STORAGE_KEYS.JV_TOKEN);
        window.open('https://jobvision.ir/my-cv', '_blank');
        await this.ctx.checkAuthAndFetchCv();
      });
    }
  }

  /* --------------------------------------------------------
     Step 2: Gemini AI Setup
     -------------------------------------------------------- */
  setupStep2Listeners() {
    const keyInput = document.getElementById('wiz-gemini-key-input');
    const revealBtn = document.getElementById('btn-toggle-key-mask');
    const testNextBtn = document.getElementById('btn-wiz-step2-test-next');
    const forceSaveBtn = document.getElementById('btn-wiz-step2-force-save');
    const skipBtn = document.getElementById('btn-wiz-step2-skip');
    const backBtn = document.getElementById('btn-wiz-step2-back');

    if (revealBtn && keyInput) {
      revealBtn.addEventListener('click', () => {
        const isPassword = keyInput.type === 'password';
        keyInput.type = isPassword ? 'text' : 'password';
        revealBtn.textContent = isPassword ? '🔒' : '👁️';
      });
    }

    if (backBtn) {
      backBtn.addEventListener('click', () => this.goToWizardStep(1));
    }

    if (testNextBtn && keyInput) {
      testNextBtn.addEventListener('click', async () => {
        const key = keyInput.value.trim();
        if (!key) {
          this.showGeminiValidationStatus(false, 'لطفاً کلید Gemini API را وارد کنید یا روی «ادامه بدون هوش مصنوعی» کلیک نمایید.');
          return;
        }

        setButtonLoading(testNextBtn, true, window.i18n ? window.i18n.t('wizard.validatingKey') : 'در حال اعتبارسنجی…');
        try {
          const result = await geminiService.validateApiKey(key);
          if (result.isValid) {
            this.ctx.state.geminiApiKey = key;
            this.ctx.state.geminiModel = result.model || 'gemini-1.5-flash';
            await storageService.set({
              [STORAGE_KEYS.GEMINI_API_KEY]: key,
              [STORAGE_KEYS.GEMINI_MODEL]: this.ctx.state.geminiModel
            });
            this.showGeminiValidationStatus(true, window.i18n ? window.i18n.t('wizard.step2KeyValid') : 'کلید معتبر است.');
            if (forceSaveBtn) forceSaveBtn.classList.add('hidden');
            await delay(500);
            this.goToWizardStep(3);
          } else {
            this.showGeminiValidationStatus(false, result.error || 'کلید نامعتبر است.');
            if (forceSaveBtn) forceSaveBtn.classList.remove('hidden');
          }
        } finally {
          setButtonLoading(testNextBtn, false);
        }
      });
    }

    if (forceSaveBtn && keyInput) {
      forceSaveBtn.addEventListener('click', async () => {
        const key = keyInput.value.trim();
        if (key) {
          this.ctx.state.geminiApiKey = key;
          geminiService.setApiKey(key);
          await storageService.set({ [STORAGE_KEYS.GEMINI_API_KEY]: key });
        }
        this.goToWizardStep(3);
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', () => this.goToWizardStep(3));
    }
  }

  showGeminiValidationStatus(isValid, msg) {
    const statusEl = document.getElementById('wiz-gemini-status');
    if (!statusEl) return;
    statusEl.className = `key-validation-status ${isValid ? 'valid' : 'invalid'}`;
    statusEl.textContent = msg;
    statusEl.classList.remove('hidden');
  }

  /* --------------------------------------------------------
     Step 3: Resume PDF Upload & Extraction
     -------------------------------------------------------- */
  setupStep3Listeners() {
    const pdfInput = document.getElementById('app-pdf-input');
    const browseBtn = document.getElementById('btn-wiz-browse');
    const backBtn = document.getElementById('btn-wiz-step3-back');
    const dropzone = document.getElementById('wiz-pdf-dropzone') || document.getElementById('wiz-dropzone');

    if (browseBtn && pdfInput) {
      browseBtn.addEventListener('click', () => pdfInput.click());
    }

    if (backBtn) {
      backBtn.addEventListener('click', () => this.goToWizardStep(2));
    }

    if (pdfInput) {
      pdfInput.addEventListener('change', () => this.handleFileSelect());
    }

    if (dropzone && pdfInput) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
          pdfInput.files = e.dataTransfer.files;
          this.handleFileSelect();
        }
      });
    }
  }

  async handleFileSelect() {
    const pdfInput = document.getElementById('app-pdf-input');
    const file = pdfInput ? pdfInput.files[0] : null;
    if (!file) return;

    const errorBox = document.getElementById('wiz-upload-error');
    if (errorBox) errorBox.classList.add('hidden');

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      const nonPdfMsg = window.i18n ? window.i18n.t('wizard.step3NonPdfError') : 'لطفاً یک فایل PDF معتبر انتخاب کنید.';
      if (errorBox) {
        errorBox.textContent = nonPdfMsg;
        errorBox.classList.remove('hidden');
      } else {
        alert(nonPdfMsg);
      }
      if (pdfInput) pdfInput.value = '';
      return;
    }

    this.ctx.state.fileName = file.name;
    const docNameEl = document.getElementById('ledger-doc-name');
    if (docNameEl) docNameEl.textContent = file.name;

    const backBtn = document.getElementById('btn-wiz-step3-back');
    if (backBtn) backBtn.disabled = true;

    setDropzoneLoading(true, file.name);
    setDropzoneStage(1, window.i18n ? window.i18n.t('wizard.loadingReadPdf') : 'در حال خواندن و استخراج ساختار فایل PDF…', 25);

    try {
      const fullText = await pdfExtractorService.extractTextFromFile(file);
      this.ctx.state.rawPdfText = fullText;

      setDropzoneStage(2, window.i18n ? window.i18n.t('wizard.loadingAi') : 'در حال تحلیل هوشمند رزومه با هوش مصنوعی…', 65);
      const parsedData = await geminiService.extractResumeData(fullText);
      this.ctx.state.parsedPdfCv = parsedData;

      setDropzoneStage(3, window.i18n ? window.i18n.t('wizard.loadingFields') : 'در حال تفکیک و دسته‌بندی فیلدها و مهارت‌ها…', 100);
      await delay(300);

      await storageService.set({
        [STORAGE_KEYS.LAST_PARSED_CV]: this.ctx.state.parsedPdfCv,
        [STORAGE_KEYS.LAST_FILE_NAME]: this.ctx.state.fileName
      });

      this.ctx.ledgerController.renderLedger();
      this.ctx.diffController.renderDiffTable();

      const docTimeEl = document.getElementById('ledger-doc-time');
      if (docTimeEl) docTimeEl.textContent = 'آماده برای همگام‌سازی';

      if (!this.ctx.state.onboardingCompleted || this.ctx.state.activeTab === 'tab-wizard') {
        await this.goToWizardStep(4);
      } else {
        this.ctx.navigationController.activateTab('tab-ledger');
      }
    } catch (err) {
      console.error('[WizardController] File processing error:', err);
      if (errorBox) {
        errorBox.textContent = 'خطا در پردازش فایل: ' + (err.message || err);
        errorBox.classList.remove('hidden');
      }
    } finally {
      setDropzoneLoading(false);
      if (backBtn) backBtn.disabled = false;
      if (pdfInput) pdfInput.value = '';
    }
  }

  /* --------------------------------------------------------
     Step 4: Final Review & Confirmation
     -------------------------------------------------------- */
  setupStep4Listeners() {
    const backBtn = document.getElementById('btn-wiz-step4-back');
    const applyBtn = document.getElementById('btn-wiz-step4-apply');
    const addSkillBtn = document.getElementById('btn-wiz-add-skill');
    const addSkillInput = document.getElementById('wiz-add-skill-input');

    if (backBtn) {
      backBtn.addEventListener('click', () => this.goToWizardStep(3));
    }

    if (applyBtn) {
      applyBtn.addEventListener('click', async () => {
        setButtonLoading(applyBtn, true, window.i18n ? window.i18n.t('wizard.syncingWithJv') : 'در حال همگام‌سازی…');
        try {
          this.saveReviewInputsToState();
          await this.ctx.ledgerController.executeLedgerSync();
          this.goToWizardStep(5);
        } finally {
          setButtonLoading(applyBtn, false);
        }
      });
    }

    if (addSkillBtn && addSkillInput) {
      const handleAddSkill = () => {
        const val = addSkillInput.value.trim();
        if (val && !this.ctx.state.parsedPdfCv.skills.includes(val)) {
          this.ctx.state.parsedPdfCv.skills.push(val);
          this.populateReviewForm();
          addSkillInput.value = '';
        }
      };
      addSkillBtn.addEventListener('click', handleAddSkill);
      addSkillInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAddSkill();
      });
    }
  }

  populateReviewForm() {
    const cv = this.ctx.state.parsedPdfCv || {};
    const nameInput = document.getElementById('wiz-rev-name');
    const titleInput = document.getElementById('wiz-rev-title');
    const aboutInput = document.getElementById('wiz-rev-about');

    if (nameInput) nameInput.value = cv.fullName || '';
    if (titleInput) titleInput.value = cv.jobTitle || '';
    if (aboutInput) aboutInput.value = cv.aboutMe || '';

    // Skills Tags
    const skillsWrap = document.getElementById('wiz-rev-skills-wrap');
    if (skillsWrap) {
      skillsWrap.innerHTML = '';
      (cv.skills || []).forEach((skill, idx) => {
        const tag = document.createElement('span');
        tag.className = 'skill-tag';
        tag.innerHTML = `${skill} <span class="skill-remove-btn">✕</span>`;
        tag.querySelector('.skill-remove-btn').addEventListener('click', () => {
          cv.skills.splice(idx, 1);
          this.populateReviewForm();
        });
        skillsWrap.appendChild(tag);
      });
    }

    // Work Experiences
    const expList = document.getElementById('wiz-rev-exp-list');
    const expCountEl = document.getElementById('wiz-rev-exp-count');
    if (expList) {
      expList.innerHTML = '';
      if (expCountEl) expCountEl.textContent = cv.experiences?.length || 0;

      (cv.experiences || []).forEach((exp, idx) => {
        const card = document.createElement('div');
        card.className = 'exp-card-item';
        const dateRange = formatChronologicalDateRange(exp.startYear, exp.finishYear, exp.isCurrent);
        card.innerHTML = `
          <div class="card-top-row">
            <div class="card-inputs-grid">
              <input type="text" class="exp-input-field exp-input-role font-latin exp-edit-role" value="${exp.roleTitle || ''}" placeholder="عنوان شغلی" dir="auto">
              <span class="card-at-separator font-mono">@</span>
              <input type="text" class="exp-input-field exp-input-company font-latin exp-edit-company" value="${exp.company || ''}" placeholder="نام شرکت" dir="auto">
            </div>
            <div class="card-meta-actions">
              <span class="item-sub-meta font-mono">${dateRange}</span>
              <button class="btn-card-del" data-idx="${idx}" title="حذف">✕</button>
            </div>
          </div>
          <textarea class="exp-desc-area font-latin exp-edit-desc" rows="2" placeholder="توضیحات و دستاوردها..." dir="ltr">${exp.desc || ''}</textarea>
        `;

        card.querySelector('.exp-edit-role').addEventListener('input', (e) => { exp.roleTitle = e.target.value; });
        card.querySelector('.exp-edit-company').addEventListener('input', (e) => { exp.company = e.target.value; });
        card.querySelector('.exp-edit-desc').addEventListener('input', (e) => { exp.desc = e.target.value; });
        card.querySelector('.btn-card-del').addEventListener('click', () => {
          cv.experiences.splice(idx, 1);
          this.populateReviewForm();
        });

        expList.appendChild(card);
      });
    }

    // Education
    const eduList = document.getElementById('wiz-rev-edu-list');
    const eduCountEl = document.getElementById('wiz-rev-edu-count');
    if (eduList) {
      eduList.innerHTML = '';
      if (eduCountEl) eduCountEl.textContent = cv.educations?.length || 0;

      (cv.educations || []).forEach((edu, idx) => {
        const card = document.createElement('div');
        card.className = 'edu-card-item';
        const dateRange = formatChronologicalDateRange(edu.startYear, edu.finishYear, false);
        card.innerHTML = `
          <div class="card-top-row">
            <div class="card-inputs-grid">
              <input type="text" class="exp-input-field font-latin edu-edit-degree" value="${edu.degree || ''}" placeholder="مقطع" style="max-width: 95px;" dir="auto">
              <input type="text" class="exp-input-field font-latin edu-edit-field" value="${edu.field || ''}" placeholder="رشته تحصیلی" style="flex: 1;" dir="auto">
            </div>
            <div class="card-meta-actions">
              <span class="item-sub-meta font-mono">${dateRange}</span>
              <button class="btn-card-del" data-idx="${idx}" title="حذف">✕</button>
            </div>
          </div>
          <input type="text" class="exp-input-field font-latin edu-edit-inst" value="${edu.institution || ''}" placeholder="نام دانشگاه یا موسسه" dir="auto">
        `;

        card.querySelector('.edu-edit-degree').addEventListener('input', (e) => { edu.degree = e.target.value; });
        card.querySelector('.edu-edit-field').addEventListener('input', (e) => { edu.field = e.target.value; });
        card.querySelector('.edu-edit-inst').addEventListener('input', (e) => { edu.institution = e.target.value; });
        card.querySelector('.btn-card-del').addEventListener('click', () => {
          cv.educations.splice(idx, 1);
          this.populateReviewForm();
        });

        eduList.appendChild(card);
      });
    }
  }

  saveReviewInputsToState() {
    const nameInput = document.getElementById('wiz-rev-name');
    const titleInput = document.getElementById('wiz-rev-title');
    const aboutInput = document.getElementById('wiz-rev-about');

    if (nameInput) this.ctx.state.parsedPdfCv.fullName = nameInput.value.trim();
    if (titleInput) this.ctx.state.parsedPdfCv.jobTitle = titleInput.value.trim();
    if (aboutInput) this.ctx.state.parsedPdfCv.aboutMe = aboutInput.value.trim();
  }

  /* --------------------------------------------------------
     Step 5: Completion
     -------------------------------------------------------- */
  setupStep5Listeners() {
    const doneBtn = document.getElementById('btn-wiz-step5-done');
    if (doneBtn) {
      doneBtn.addEventListener('click', async () => {
        this.ctx.state.onboardingCompleted = true;
        await storageService.set({
          [STORAGE_KEYS.ONBOARDING_COMPLETED]: true,
          [STORAGE_KEYS.ACTIVE_TAB_ID]: 'tab-ledger'
        });
        this.ctx.navigationController.updateNavMode();
        this.ctx.navigationController.activateTab('tab-ledger');
      });
    }
  }

  /**
   * Switches to an active wizard step and toggles DOM elements
   * @param {number} step 
   */
  async goToWizardStep(step) {
    this.ctx.state.wizardStep = step;
    await storageService.set({ [STORAGE_KEYS.WIZARD_STEP]: step });

    for (let i = 1; i <= 5; i++) {
      const stepEl = document.getElementById(`wiz-step-${i}`);
      const navEl = document.getElementById(`step-nav-${i}`);
      if (stepEl) stepEl.classList.toggle('hidden', i !== step);
      if (navEl) navEl.classList.toggle('active', i === step);
    }

    if (step === 4) {
      this.populateReviewForm();
    }

    if (step === 5) {
      const skillsCount = toPersianDigits(this.ctx.state.parsedPdfCv.skills?.length || 0);
      const expCount = toPersianDigits(this.ctx.state.parsedPdfCv.experiences?.length || 0);
      const summaryEl = document.getElementById('wiz-step5-summary');
      if (summaryEl) {
        summaryEl.textContent = `${skillsCount} مهارت و ${expCount} سابقه شغلی با موفقیت همگام‌سازی شد.`;
      }
    }
  }
}
