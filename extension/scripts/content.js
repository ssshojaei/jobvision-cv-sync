// JobVision CV Sync - Content Script
(function () {
  console.log("[JobVision CV Sync] Content script active on:", window.location.href);

  // Extract auth token from page localStorage / sessionStorage / cookies
  function getJobVisionAuth() {
    const jwtRegex = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.?[A-Za-z0-9_./+-]*/;

    function tryParseJson(str) {
      if (!str || typeof str !== "string") return null;
      try {
        return JSON.parse(str);
      } catch (e) {
        return null;
      }
    }

    function extractTokenFromObject(obj, depth = 0) {
      if (!obj || typeof obj !== "object" || depth > 5) return null;

      // Check direct token properties
      const directKeys = ["access_token", "accessToken", "token", "id_token", "jwt", "bearerToken"];
      for (const k of directKeys) {
        if (obj[k] && typeof obj[k] === "string" && obj[k].length > 20) {
          return obj[k];
        }
      }

      // Check nested objects
      const subKeys = ["authResult", "authnResult", "authorization", "auth", "oauth", "data"];
      for (const k of subKeys) {
        if (obj[k]) {
          const nested = typeof obj[k] === "string" ? tryParseJson(obj[k]) : obj[k];
          const res = extractTokenFromObject(nested, depth + 1);
          if (res) return res;
        }
      }

      // Search all object properties for JWT
      for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (typeof val === "string") {
          const match = val.match(jwtRegex);
          if (match) return match[0];
        } else if (typeof val === "object" && val !== null && depth < 2) {
          const res = extractTokenFromObject(val, depth + 1);
          if (res) return res;
        }
      }

      return null;
    }

    let foundToken = null;
    let foundUser = null;

    // Scan localStorage and sessionStorage
    const storages = [
      { name: "localStorage", store: window.localStorage },
      { name: "sessionStorage", store: window.sessionStorage }
    ];

    for (const { name, store } of storages) {
      if (!store) continue;
      try {
        // Priority 1: Check known CandidateClient keys first
        const priorityKeys = [
          "CandidateClient_v2",
          "CandidateClient_v2_authnResult",
          "CandidateClient_v2_authResult",
          "CandidateClient_v2_userData"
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
            } else if (typeof val === "string" && jwtRegex.test(val)) {
              const match = val.match(jwtRegex);
              if (match) {
                foundToken = match[0];
                break;
              }
            }
          }
        }

        if (foundToken) break;

        // Priority 2: Iterate over all keys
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
          } else if (typeof val === "string" && jwtRegex.test(val)) {
            const match = val.match(jwtRegex);
            if (match) {
              foundToken = match[0];
              break;
            }
          }
        }

        if (foundToken) break;
      } catch (e) {
        console.warn(`[JobVision CV Sync] Error reading ${name}:`, e);
      }
    }

    // Priority 3: Check document.cookie
    if (!foundToken && document.cookie) {
      const match = document.cookie.match(jwtRegex);
      if (match) {
        foundToken = match[0];
      }
    }

    // Clean token
    if (foundToken) {
      foundToken = foundToken.trim().replace(/^["']|["']$/g, "");
      if (foundToken.startsWith("Bearer ")) {
        foundToken = foundToken.substring(7).trim();
      }
    }

    return { token: foundToken, user: foundUser };
  }

  // Toast notification on page
  function showToast(message, type = "info") {
    let container = document.getElementById("jv-cv-sync-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "jv-cv-sync-toast-container";
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 24px;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-family: system-ui, -apple-system, sans-serif;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    const bg = type === "success" ? "#10b981" : type === "error" ? "#ef4444" : "#3b82f6";
    toast.style.cssText = `
      background: ${bg};
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      font-size: 14px;
      font-weight: 500;
      direction: rtl;
      transition: all 0.3s ease;
      opacity: 0;
      transform: translateY(10px);
    `;
    toast.innerText = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateY(0)";
    });

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px)";
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Listen for messages from popup or background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "GET_AUTH_TOKEN") {
      const auth = getJobVisionAuth();
      sendResponse(auth);
      return true;
    }

    if (request.action === "SHOW_TOAST") {
      showToast(request.message, request.toastType || "info");
      sendResponse({ success: true });
      return true;
    }

    if (request.action === "RELOAD_CV_PAGE") {
      window.location.reload();
      sendResponse({ success: true });
      return true;
    }
  });
})();
