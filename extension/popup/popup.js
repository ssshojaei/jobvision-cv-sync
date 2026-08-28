/**
 * JobVision CV Sync Pro — Main Application Controller & Bootstrapper
 * High-performance ES Module entry point for Chrome Extension Popup
 */

import { STORAGE_KEYS } from './constants/action-types.js';
import { storageService } from './services/storage.service.js';
import { jobVisionApiService } from './services/jobvision-api.service.js';
import { geminiService } from './services/gemini.service.js';
import { NavigationController } from './controllers/navigation.controller.js';
import { LedgerController } from './controllers/ledger.controller.js';
import { DiffController } from './controllers/diff.controller.js';
import { WizardController } from './controllers/wizard.controller.js';
import { cleanToken } from './utils/token.util.js';
import { setHeaderStatus, setButtonLoading } from './utils/ui.util.js';

class App {
  constructor() {
    this.state = {
      token: '',
      geminiApiKey: '',
      geminiModel: 'gemini-1.5-flash',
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

    // Controllers
    this.navigationController = new NavigationController(this);
    this.ledgerController = new LedgerController(this);
    this.diffController = new DiffController(this);
    this.wizardController = new WizardController(this);
  }

  async init() {
    if (window.i18n) {
      await window.i18n.initLanguage();
    }

    this.setupAccountAndAiTabs();
    await this.loadStateAndRestore();
    await this.checkAuthAndFetchCv();
  }

  async loadStateAndRestore() {
    const data = await storageService.get([
      STORAGE_KEYS.JV_TOKEN,
      STORAGE_KEYS.GEMINI_API_KEY,
      STORAGE_KEYS.GEMINI_MODEL,
      STORAGE_KEYS.GEMINI_API_VERSION,
      STORAGE_KEYS.LAST_PARSED_CV,
      STORAGE_KEYS.LAST_FILE_NAME,
      STORAGE_KEYS.LAST_SYNC_TIME,
      STORAGE_KEYS.ONBOARDING_COMPLETED,
      STORAGE_KEYS.ACTIVE_TAB_ID,
      STORAGE_KEYS.WIZARD_STEP
    ]);

    if (data[STORAGE_KEYS.JV_TOKEN]) {
      this.state.token = cleanToken(data[STORAGE_KEYS.JV_TOKEN]);
      jobVisionApiService.setToken(this.state.token);
      const tokenInput = document.getElementById('app-token-input');
      if (tokenInput) tokenInput.value = data[STORAGE_KEYS.JV_TOKEN];
    }

    if (data[STORAGE_KEYS.GEMINI_API_KEY]) {
      this.state.geminiApiKey = data[STORAGE_KEYS.GEMINI_API_KEY];
      geminiService.setApiKey(data[STORAGE_KEYS.GEMINI_API_KEY]);
      const wizKeyInput = document.getElementById('wiz-gemini-key-input');
      const appKeyInput = document.getElementById('app-gemini-key');
      if (wizKeyInput) wizKeyInput.value = data[STORAGE_KEYS.GEMINI_API_KEY];
      if (appKeyInput) appKeyInput.value = data[STORAGE_KEYS.GEMINI_API_KEY];
    }

    if (data[STORAGE_KEYS.GEMINI_MODEL]) {
      this.state.geminiModel = data[STORAGE_KEYS.GEMINI_MODEL];
      geminiService.setModel(data[STORAGE_KEYS.GEMINI_MODEL]);
      const modelSelect = document.getElementById('app-gemini-model');
      if (modelSelect) modelSelect.value = data[STORAGE_KEYS.GEMINI_MODEL];
    }

    if (data[STORAGE_KEYS.GEMINI_API_VERSION]) {
      this.state.geminiApiVersion = data[STORAGE_KEYS.GEMINI_API_VERSION];
      geminiService.setApiVersion(data[STORAGE_KEYS.GEMINI_API_VERSION]);
    }

    if (data[STORAGE_KEYS.LAST_PARSED_CV]) {
      this.state.parsedPdfCv = data[STORAGE_KEYS.LAST_PARSED_CV];
    }

    if (data[STORAGE_KEYS.LAST_FILE_NAME]) {
      this.state.fileName = data[STORAGE_KEYS.LAST_FILE_NAME];
      const docNameEl = document.getElementById('ledger-doc-name');
      if (docNameEl) docNameEl.textContent = data[STORAGE_KEYS.LAST_FILE_NAME];
    }

    if (data[STORAGE_KEYS.ONBOARDING_COMPLETED]) {
      this.state.onboardingCompleted = true;
    }

    if (data[STORAGE_KEYS.ACTIVE_TAB_ID]) {
      this.state.activeTab = data[STORAGE_KEYS.ACTIVE_TAB_ID];
    }

    if (data[STORAGE_KEYS.WIZARD_STEP]) {
      this.state.wizardStep = parseInt(data[STORAGE_KEYS.WIZARD_STEP]) || 1;
    }

    this.navigationController.updateNavMode();
    if (!this.state.onboardingCompleted) {
      await this.wizardController.goToWizardStep(this.state.wizardStep);
    } else {
      this.ledgerController.renderLedger();
    }
  }

  async checkAuthAndFetchCv() {
    const confirmBox = document.getElementById('wiz-account-confirm-box');
    const notLoggedBox = document.getElementById('wiz-account-not-logged-box');
    const nameEl = document.getElementById('wiz-account-name');
    const identEl = document.getElementById('wiz-account-identifier');

    let cvData = null;

    if (this.state.token) {
      jobVisionApiService.setToken(this.state.token);
      cvData = await jobVisionApiService.getMyCv();
    }

    if (!cvData) {
      const detectedToken = await jobVisionApiService.autoDetectTokenFromTabs();
      if (detectedToken) {
        this.state.token = detectedToken;
        await storageService.set({ [STORAGE_KEYS.JV_TOKEN]: detectedToken });
        cvData = await jobVisionApiService.getMyCv();
      }
    }

    if (cvData) {
      this.state.jobVisionCv = cvData;
      setHeaderStatus('idle');
      const fullName = `${cvData.firstNameFa || cvData.firstNameEn || ''} ${cvData.lastNameFa || cvData.lastNameEn || ''}`.trim() || 'کاربر جاب‌ویژن';
      const identifier = cvData.mobileNumber || cvData.email || 'پروفایل متصل جاب‌ویژن';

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

  setupAccountAndAiTabs() {
    // Save Token manually
    const saveTokenBtn = document.getElementById('btn-save-token');
    const tokenInput = document.getElementById('app-token-input');
    if (saveTokenBtn && tokenInput) {
      saveTokenBtn.addEventListener('click', async () => {
        const token = tokenInput.value.trim();
        setButtonLoading(saveTokenBtn, true, 'در حال ذخیره…');
        try {
          this.state.token = cleanToken(token);
          jobVisionApiService.setToken(this.state.token);
          await storageService.set({ [STORAGE_KEYS.JV_TOKEN]: this.state.token });
          await this.checkAuthAndFetchCv();
          alert('توکن با موفقیت ذخیره شد.');
        } finally {
          setButtonLoading(saveTokenBtn, false);
        }
      });
    }

    // Auto-detect Token from open tabs
    const autoDetectBtn = document.getElementById('btn-autodetect-token');
    if (autoDetectBtn) {
      autoDetectBtn.addEventListener('click', async () => {
        setButtonLoading(autoDetectBtn, true, window.i18n ? window.i18n.t('wizard.recheckingAuth') : 'در حال بررسی…');
        try {
          const detected = await jobVisionApiService.autoDetectTokenFromTabs();
          if (detected) {
            this.state.token = detected;
            await storageService.set({ [STORAGE_KEYS.JV_TOKEN]: detected });
            if (tokenInput) tokenInput.value = detected;
            await this.checkAuthAndFetchCv();
            alert('توکن جاب‌ویژن با موفقیت شناسایی شد.');
          } else {
            alert('تب فعال جاب‌ویژن یافت نشد. لطفاً در jobvision.ir وارد شوید.');
          }
        } finally {
          setButtonLoading(autoDetectBtn, false);
        }
      });
    }

    // Test Gemini Settings
    const testGeminiBtn = document.getElementById('btn-test-gemini');
    const appKeyInput = document.getElementById('app-gemini-key');
    const appModelSelect = document.getElementById('app-gemini-model');

    if (testGeminiBtn && appKeyInput) {
      testGeminiBtn.addEventListener('click', async () => {
        const key = appKeyInput.value.trim();
        const model = appModelSelect ? appModelSelect.value : 'gemini-1.5-flash';
        if (!key) return alert('لطفاً کلید Gemini API را وارد کنید.');

        setButtonLoading(testGeminiBtn, true, window.i18n ? window.i18n.t('wizard.testingAi') : 'در حال تست…');
        try {
          const result = await geminiService.validateApiKey(key);
          if (result.isValid) {
            this.state.geminiApiKey = key;
            this.state.geminiModel = result.model || model;
            await storageService.set({
              [STORAGE_KEYS.GEMINI_API_KEY]: key,
              [STORAGE_KEYS.GEMINI_MODEL]: this.state.geminiModel
            });
            alert(`✅ اتصال به موتور هوش مصنوعی Gemini برقرار شد! (مدل: ${this.state.geminiModel})`);
          } else {
            alert(`❌ خطا در تست هوش مصنوعی:\n${result.error || 'کلید نامعتبر است یا ارتباط برقرار نشد.'}`);
          }
        } finally {
          setButtonLoading(testGeminiBtn, false);
        }
      });
    }
  }
}

// Bootstrap on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
