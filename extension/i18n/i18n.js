/**
 * JobVision CV Sync Pro - i18n Engine
 */

(function () {
  let currentLang = 'fa';

  function getNestedValue(obj, path) {
    return path.split('.').reduce((prev, curr) => {
      return prev && prev[curr] !== undefined ? prev[curr] : null;
    }, obj);
  }

  function t(key, params = {}) {
    const dict = window.jvTranslations || {};
    const langDict = dict[currentLang] || dict['fa'] || {};
    let text = getNestedValue(langDict, key);

    // Fallback to Persian if key missing in English
    if (!text && currentLang !== 'fa') {
      text = getNestedValue(dict['fa'] || {}, key);
    }

    if (!text) return key;

    // Interpolate params: e.g. {name} -> 'Saleh'
    Object.keys(params).forEach(param => {
      const val = params[param];
      text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), val);
    });

    return text;
  }

  function applyTranslations(root = document) {
    // 1. Text content
    const textEls = root.querySelectorAll('[data-i18n]');
    textEls.forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key);
      }
    });

    // 2. Placeholders
    const placeholderEls = root.querySelectorAll('[data-i18n-placeholder]');
    placeholderEls.forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) {
        el.setAttribute('placeholder', t(key));
      }
    });

    // 3. Titles / Tooltips
    const titleEls = root.querySelectorAll('[data-i18n-title]');
    titleEls.forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key) {
        el.setAttribute('title', t(key));
      }
    });

    // 4. Direction & Lang attribute
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'fa' ? 'rtl' : 'ltr';
    if (document.body) {
      document.body.dir = currentLang === 'fa' ? 'rtl' : 'ltr';
    }
  }

  async function setLanguage(lang) {
    if (!['fa', 'en'].includes(lang)) lang = 'fa';
    currentLang = lang;
    try {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ app_lang: lang });
      }
    } catch (e) {}

    applyTranslations();
  }

  async function initLanguage() {
    try {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        const { app_lang } = await chrome.storage.local.get('app_lang');
        if (app_lang && ['fa', 'en'].includes(app_lang)) {
          currentLang = app_lang;
        }
      }
    } catch (e) {}

    applyTranslations();
    return currentLang;
  }

  function getLanguage() {
    return currentLang;
  }

  window.i18n = {
    t,
    setLanguage,
    initLanguage,
    getLanguage,
    applyTranslations
  };
})();
