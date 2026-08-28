// JobVision CV Sync - Background Service Worker

chrome.runtime.onInstalled.addListener(() => {
  console.log("[JobVision CV Sync] Extension installed successfully.");
});

// Listener for cross-context events
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "SET_BADGE") {
    chrome.action.setBadgeText({ text: message.text || "" });
    if (message.color) {
      chrome.action.setBadgeBackgroundColor({ color: message.color });
    }
    sendResponse({ status: "ok" });
    return true;
  }
});
