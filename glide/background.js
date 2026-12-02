// Glide — background service worker
// Receives keyboard commands and forwards them to the content script
// in the active tab.

importScripts("shared.js");

const COMMAND_TO_MESSAGE = {
  "toggle": "toggle",
  "speed-up": "speedUp",
  "speed-down": "speedDown",
  "reset-speed": "resetSpeed",
};

chrome.commands.onCommand.addListener(async (command, tab) => {
  const type = COMMAND_TO_MESSAGE[command];
  if (!type || tab?.id == null) return;

  try {
    await glideSend(tab.id, { type });
  } catch {
    // Page where extensions can't run (chrome://, Web Store, PDF viewer, ...).
  }
});
