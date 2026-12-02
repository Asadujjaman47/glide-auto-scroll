// Glide — helpers shared by background.js and popup.js

// Send a message to Glide's content script in a tab. If the script isn't in
// the page yet, inject it first (allowed by activeTab after a shortcut or a
// popup click) and send again.
//
// With { inject: false } nothing is injected and null is returned when the
// script isn't there, e.g. for read-only state checks.
//
// Throws on pages where extensions can't run (chrome://, the Web Store, ...).
async function glideSend(tabId, msg, { inject = true } = {}) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (err) {
    if (!inject) return null;
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
    return chrome.tabs.sendMessage(tabId, msg);
  }
}
