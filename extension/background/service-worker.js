/**
 * JobVision CV Sync Pro — Background Service Worker
 * Manifest V3 Service Worker managing lifecycle, badges, and tab communication
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[JobVision Sync Pro] Extension installed successfully.');
  } else if (details.reason === 'update') {
    console.log(`[JobVision Sync Pro] Updated to version ${chrome.runtime.getManifest().version}`);
  }
});

chrome.runtime.onStartup.addListener(() => {
  console.log('[JobVision Sync Pro] Service Worker startup.');
});

// Typed Message Dispatcher
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.action === 'SET_BADGE') {
        if (chrome.action) {
          await chrome.action.setBadgeText({ text: message.text || '' });
          if (message.color) {
            await chrome.action.setBadgeBackgroundColor({ color: message.color });
          }
        }
        sendResponse({ status: 'ok' });
        return;
      }

      if (message.action === 'GET_ACTIVE_JV_TAB') {
        const tabs = await chrome.tabs.query({
          url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*']
        });
        const activeTab = tabs.find(t => t.active) || tabs[0] || null;
        sendResponse({ tab: activeTab });
        return;
      }

      // Default unrecognized action response
      sendResponse({ status: 'ignored' });
    } catch (err) {
      console.warn('[JobVision Sync Pro Service Worker] Message handling error:', err);
      sendResponse({ status: 'error', message: err.message });
    }
  })();

  return true; // Keep message channel open for async response
});
