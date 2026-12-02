// Glide — popup
// Sends commands to the content script in the active tab and shows its state.

const $ = (id) => document.getElementById(id);
const els = {
  toggle: $("toggle"),
  speed: $("speed"),
  label: $("speed-label"),
  reset: $("reset"),
  notice: $("notice"),
  key: $("toggle-key"),
  shortcuts: $("shortcuts"),
};

let tabId = null;

function render(state) {
  if (!state) return;
  els.toggle.textContent = state.running ? "⏸ Pause" : "▶ Start";
  els.toggle.classList.toggle("running", state.running);
  els.speed.max = state.maxLevel;
  els.speed.value = state.level;
  els.label.textContent = `${state.level}x`;
}

function showNotice(text) {
  els.notice.textContent = text;
  els.notice.hidden = !text;
}

function disableControls() {
  for (const el of [els.toggle, els.speed, els.reset]) el.disabled = true;
}

async function send(msg) {
  try {
    const state = await glideSend(tabId, msg);
    render(state);
    return state;
  } catch {
    disableControls();
    showNotice("Glide can't run on this page.");
    return null;
  }
}

// ---- Controls -------------------------------------------------------------

els.toggle.addEventListener("click", async () => {
  const state = await send({ type: "toggle" });
  if (state && !state.running && !state.canScroll) {
    showNotice("Nothing to scroll on this page.");
  } else if (state) {
    showNotice("");
  }
});

els.speed.addEventListener("input", () => {
  els.label.textContent = `${els.speed.value}x`;
  send({ type: "setLevel", level: Number(els.speed.value) });
});

els.speed.addEventListener("dblclick", () => send({ type: "resetSpeed" }));
els.reset.addEventListener("click", () => send({ type: "resetSpeed" }));

els.shortcuts.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});

// Changes made elsewhere (shortcut keys, reaching the bottom of the page).
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === "glide:state" && sender.tab?.id === tabId) render(msg.state);
});

// ---- Init -----------------------------------------------------------------

async function init() {
  const commands = await chrome.commands.getAll();
  const byName = Object.fromEntries(commands.map((c) => [c.name, c.shortcut]));
  els.key.textContent = byName["toggle"] || "";
  els.reset.title = byName["reset-speed"]
    ? `Reset speed (${byName["reset-speed"]})`
    : "Reset speed";
  if (!byName["toggle"]) showNotice("No start/stop shortcut set.");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) {
    disableControls();
    return;
  }
  tabId = tab.id;
  await send({ type: "getState" });
}

init();
