// JobVision Sync - Background Service Worker

chrome.runtime.onInstalled.addListener(() => {
  console.log("[JobVision Sync] Extension installed successfully.");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "OPEN_WORKSPACE") {
    const workspaceUrl = chrome.runtime.getURL("workspace/workspace.html");
    chrome.tabs.query({}, (tabs) => {
      const existing = tabs.find(t => t.url && t.url.startsWith(workspaceUrl));
      if (existing) {
        chrome.tabs.update(existing.id, { active: true });
        if (existing.windowId) chrome.windows.update(existing.windowId, { focused: true });
      } else {
        chrome.tabs.create({ url: workspaceUrl });
      }
      sendResponse({ status: "ok" });
    });
    return true;
  }

  if (message.action === "SET_BADGE") {
    chrome.action.setBadgeText({ text: message.text || "" });
    if (message.color) {
      chrome.action.setBadgeBackgroundColor({ color: message.color });
    }
    sendResponse({ status: "ok" });
    return true;
  }
});
