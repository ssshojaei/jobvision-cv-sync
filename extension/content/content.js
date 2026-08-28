/**
 * JobVision CV Sync Pro — Content Script
 * Extracts candidate session credentials and provides in-page feedback
 */

(() => {
  const JWT_REGEX = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.?[A-Za-z0-9_./+-]*/;

  /**
   * Safely parses JSON strings
   */
  function tryParseJson(str) {
    if (!str || typeof str !== 'string') return null;
    try {
      return JSON.parse(str);
    } catch (e) {
      return null;
    }
  }

  /**
   * Recursively traverses object tree to locate JWT access tokens
   */
  function extractTokenFromObject(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 5) return null;

    // Direct token properties
    const directKeys = ['access_token', 'accessToken', 'token', 'id_token', 'jwt', 'bearerToken'];
    for (const k of directKeys) {
      if (obj[k] && typeof obj[k] === 'string' && obj[k].length > 20) {
        return obj[k];
      }
    }

    // Known nested authentication structures
    const subKeys = ['authResult', 'authnResult', 'authorization', 'auth', 'oauth', 'data'];
    for (const k of subKeys) {
      if (obj[k]) {
        const nested = typeof obj[k] === 'string' ? tryParseJson(obj[k]) : obj[k];
        const res = extractTokenFromObject(nested, depth + 1);
        if (res) return res;
      }
    }

    // Deep property search
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (typeof val === 'string' && JWT_REGEX.test(val)) {
        const match = val.match(JWT_REGEX);
        if (match) return match[0];
      } else if (typeof val === 'object' && val !== null && depth < 2) {
        const res = extractTokenFromObject(val, depth + 1);
        if (res) return res;
      }
    }

    return null;
  }

  /**
   * Scans web storage and cookies for valid Candidate JWT
   */
  function getJobVisionAuth() {
    let foundToken = null;
    let foundUser = null;

    const storages = [
      { name: 'localStorage', store: window.localStorage },
      { name: 'sessionStorage', store: window.sessionStorage }
    ];

    for (const { name, store } of storages) {
      if (!store) continue;
      try {
        // Priority 1: Check known CandidateClient keys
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
            } else if (typeof val === 'string' && JWT_REGEX.test(val)) {
              const match = val.match(JWT_REGEX);
              if (match) {
                foundToken = match[0];
                break;
              }
            }
          }
        }

        if (foundToken) break;

        // Priority 2: Full storage iteration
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
          } else if (typeof val === 'string' && JWT_REGEX.test(val)) {
            const match = val.match(JWT_REGEX);
            if (match) {
              foundToken = match[0];
              break;
            }
          }
        }

        if (foundToken) break;
      } catch (e) {
        console.warn(`[JobVision Sync Pro] Could not read ${name}:`, e);
      }
    }

    // Priority 3: Fallback cookie search
    if (!foundToken && document.cookie) {
      const match = document.cookie.match(JWT_REGEX);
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

  /**
   * Renders a lightweight toast in the candidate portal
   */
  function showToast(message, type = 'info') {
    let container = document.getElementById('jv-cv-sync-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'jv-cv-sync-toast-container';
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 24px;
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        gap: 10px;
        pointer-events: none;
        font-family: system-ui, -apple-system, sans-serif;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const bg = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    toast.style.cssText = `
      background: ${bg};
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.25);
      font-size: 14px;
      font-weight: 500;
      direction: rtl;
      transition: all 0.3s ease;
      opacity: 0;
      transform: translateY(10px);
      pointer-events: auto;
    `;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Runtime message handler
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'GET_AUTH_TOKEN') {
      const auth = getJobVisionAuth();
      sendResponse(auth);
      return true;
    }

    if (request.action === 'SHOW_TOAST') {
      showToast(request.message, request.toastType || 'info');
      sendResponse({ success: true });
      return true;
    }

    if (request.action === 'RELOAD_CV_PAGE') {
      window.location.reload();
      sendResponse({ success: true });
      return true;
    }
  });
})();
