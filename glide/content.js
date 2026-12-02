// Glide — content script
// Owns all scroll state: the rAF scroll engine, auto-pause logic and the
// status pill. Injected on demand via chrome.scripting (activeTab).

(() => {
  // glideSend() only injects this script when no copy answers messages.
  // A copy that is already here but silent belongs to a reloaded (now dead)
  // version of the extension: stop it and take over.
  window.__glide?.destroy();

  // ---- Config -------------------------------------------------------------

  // Pixels per second for speed levels 1..10.
  const SPEEDS = [15, 25, 40, 60, 85, 115, 150, 200, 260, 340];
  const MIN_LEVEL = 1;
  const MAX_LEVEL = SPEEDS.length;
  const DEFAULT_LEVEL = 4;

  // At the bottom, wait this long for infinite-scroll content before stopping.
  const BOTTOM_GRACE_MS = 2000;
  // Cap one frame's time step so a stalled frame never causes a jump.
  const MAX_DT = 0.1;
  // chrome.storage.sync allows ~120 writes a minute: save once input settles.
  const SAVE_DELAY_MS = 400;
  // How long the status pill stays visible.
  const PILL_MS = 2000;

  // ---- State --------------------------------------------------------------

  const state = {
    running: false,
    level: DEFAULT_LEVEL,
    carry: 0,          // fractional pixels not yet scrolled
    last: 0,           // timestamp of the previous frame
    rafId: 0,
    bottomSince: 0,    // when we first hit the bottom (0 = not at bottom)
    bottomHeight: 0,   // scrollHeight at that moment
    stopReason: null,
  };

  // ---- Scroll engine ------------------------------------------------------

  function scroller() {
    // v0.2: detect inner scroll containers (Gmail, Notion, ...).
    return document.scrollingElement || document.documentElement;
  }

  function atBottom(el) {
    return Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight - 1;
  }

  function canScroll() {
    const el = scroller();
    return el.scrollHeight > el.clientHeight + 1;
  }

  function tick(now) {
    // The extension was reloaded or removed: stop this orphaned copy.
    if (!chrome.runtime?.id) {
      destroy();
      return;
    }

    const dt = Math.min((now - state.last) / 1000, MAX_DT);
    state.last = now;

    const el = scroller();

    if (atBottom(el)) {
      // Give infinite-scroll pages a moment to load more content.
      if (!state.bottomSince) {
        state.bottomSince = now;
        state.bottomHeight = el.scrollHeight;
      } else if (el.scrollHeight > state.bottomHeight) {
        state.bottomSince = 0; // new content arrived, keep going
      } else if (now - state.bottomSince > BOTTOM_GRACE_MS) {
        stop("bottom");
        return;
      }
    } else {
      state.bottomSince = 0;
      state.carry += SPEEDS[state.level - 1] * dt;
      const step = Math.trunc(state.carry);
      if (step) {
        el.scrollBy(0, step);
        state.carry -= step;
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (state.running) return;
    if (!canScroll()) {
      // Short page, or an app that scrolls an inner panel (v0.2).
      pill.show("Nothing to scroll");
      return;
    }
    if (atBottom(scroller())) {
      pill.show("End of page");
      return;
    }
    state.running = true;
    state.stopReason = null;
    state.carry = 0;
    state.bottomSince = 0;
    state.last = performance.now();
    state.rafId = requestAnimationFrame(tick);
    pill.show(`▶ ${state.level}x`);
    notify();
  }

  // reason: "user", "bottom", "wheel", "touch", "key", "scrollbar",
  // "selection" or "hidden".
  function stop(reason = "user") {
    if (!state.running) return;
    state.running = false;
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.stopReason = reason;
    if (reason === "bottom") pill.show("End of page");
    else if (reason !== "hidden") pill.show("⏸ Paused"); // nobody's looking
    notify();
  }

  function toggle() {
    state.running ? stop() : start();
  }

  // source: "user" (show + save), "reset" (show ↺ + save),
  //         "sync" (loaded from storage / changed in another tab: silent).
  function setLevel(level, source = "user") {
    if (!Number.isFinite(level)) return;
    const next = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(level)));
    const changed = next !== state.level;
    state.level = next;

    if (source !== "sync") {
      // Show even when unchanged, so pressing ↑ at 10x still gives feedback.
      const icon = source === "reset" ? "↺ " : state.running ? "▶ " : "";
      pill.show(`${icon}${state.level}x`);
      if (changed) save();
    }
    if (changed) notify();
  }

  // ---- Persistence --------------------------------------------------------

  let saveTimer = 0;

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        chrome.storage.sync.set({ level: state.level }).catch(() => {});
      } catch {
        // Orphaned copy: storage is gone.
      }
    }, SAVE_DELAY_MS);
  }

  function onStorageChanged(changes, area) {
    if (area === "sync" && changes.level) {
      setLevel(changes.level.newValue ?? DEFAULT_LEVEL, "sync");
    }
  }

  // Messages wait for this, so the first reply already has the saved speed.
  const ready = chrome.storage.sync
    .get({ level: DEFAULT_LEVEL })
    .then(({ level }) => setLevel(level, "sync"))
    .catch(() => {});

  chrome.storage.onChanged.addListener(onStorageChanged);

  // ---- Status pill --------------------------------------------------------
  // Lives in a closed Shadow DOM so page CSS can't restyle it and page
  // scripts can't reach into it.

  const pill = (() => {
    let host = null;
    let box = null;
    let timer = 0;

    const CSS = `
      .pill {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 2147483647;
        padding: 6px 11px;
        border-radius: 999px;
        background: rgba(20, 20, 22, 0.85);
        color: #fff;
        font: 600 12px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
        pointer-events: none;
        opacity: 0;
        transform: translateY(4px);
        transition: opacity 0.2s, transform 0.2s;
      }
      .pill.on { opacity: 1; transform: none; }
      @media (prefers-reduced-motion: reduce) {
        .pill { transition: none; transform: none; }
      }
    `;

    function ensure() {
      if (host?.isConnected) return;
      host = document.createElement("glide-pill");
      host.style.cssText = "all: initial !important;";
      const root = host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent = CSS;
      box = document.createElement("div");
      box.className = "pill";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      root.append(style, box);
      document.documentElement.appendChild(host);
    }

    function show(text) {
      ensure();
      box.textContent = text;
      // Restart the fade-in when the pill was hidden.
      if (!box.classList.contains("on")) void box.offsetWidth;
      box.classList.add("on");
      clearTimeout(timer);
      timer = setTimeout(() => box.classList.remove("on"), PILL_MS);
    }

    function remove() {
      clearTimeout(timer);
      host?.remove();
      host = null;
    }

    return { show, remove };
  })();

  // ---- Auto-pause ---------------------------------------------------------
  // Any real user input that scrolls or reads the page pauses Glide. It stays
  // paused until the user starts it again (no auto-resume, by design).
  //
  // Our own scrollBy() only fires `scroll` events, which we never listen to,
  // so the engine can't pause itself. Only trusted (real) input counts, so a
  // page's synthetic events can't pause us either.

  const SCROLL_KEYS = new Set([
    "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ",
  ]);

  function pauseOn(reason) {
    return (e) => {
      if (state.running && e.isTrusted) stop(reason);
    };
  }

  function onKeyDown(e) {
    if (!state.running || !e.isTrusted) return;
    // Modifier combos are shortcuts (including Glide's own Alt+↑/↓), not scrolling.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (SCROLL_KEYS.has(e.key)) stop("key");
  }

  function onMouseDown(e) {
    if (!state.running || !e.isTrusted) return;
    // A press to the right of / below the page content is on the scrollbar.
    const root = document.documentElement;
    if (e.clientX >= root.clientWidth || e.clientY >= root.clientHeight) {
      stop("scrollbar");
    }
  }

  function onSelectionChange() {
    if (!state.running) return;
    const sel = document.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) stop("selection");
  }

  function onVisibilityChange() {
    if (document.hidden) stop("hidden");
  }

  const listeners = new AbortController();
  const opts = { capture: true, passive: true, signal: listeners.signal };
  window.addEventListener("wheel", pauseOn("wheel"), opts);
  window.addEventListener("touchmove", pauseOn("touch"), opts);
  window.addEventListener("keydown", onKeyDown, opts);
  window.addEventListener("mousedown", onMouseDown, opts);
  document.addEventListener("selectionchange", onSelectionChange, opts);
  document.addEventListener("visibilitychange", onVisibilityChange, opts);

  // ---- Popup sync ---------------------------------------------------------

  // Tell an open popup about changes it didn't cause (shortcut keys,
  // reaching the bottom). Nothing is listening when the popup is closed.
  function notify() {
    try {
      chrome.runtime
        .sendMessage({ type: "glide:state", state: getState() })
        .catch(() => {});
    } catch {
      // Extension was reloaded; this old copy of the script is orphaned.
    }
  }

  function getState() {
    return {
      running: state.running,
      level: state.level,
      stopReason: state.stopReason,
      defaultLevel: DEFAULT_LEVEL,
      maxLevel: MAX_LEVEL,
      canScroll: canScroll(),
    };
  }

  // ---- Messages -----------------------------------------------------------

  const HANDLERS = {
    toggle,
    start,
    stop: () => stop(),
    speedUp: () => setLevel(state.level + 1),
    speedDown: () => setLevel(state.level - 1),
    resetSpeed: () => setLevel(DEFAULT_LEVEL, "reset"),
    setLevel: (msg) => setLevel(Number(msg.level)),
    getState: () => {},
  };

  function onMessage(msg, _sender, sendResponse) {
    const handler = HANDLERS[msg?.type];
    if (!handler) return false;
    ready.then(() => {
      handler(msg);
      sendResponse(getState());
    });
    return true; // reply asynchronously
  }

  chrome.runtime.onMessage.addListener(onMessage);

  // ---- Teardown -----------------------------------------------------------

  function destroy() {
    cancelAnimationFrame(state.rafId);
    clearTimeout(saveTimer);
    state.running = false;
    listeners.abort();
    pill.remove();
    try {
      chrome.runtime.onMessage.removeListener(onMessage);
      chrome.storage.onChanged.removeListener(onStorageChanged);
    } catch {
      // Orphaned copy: its runtime is already gone.
    }
  }

  window.__glide = { destroy };
})();
