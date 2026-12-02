// Glide — content script
// Owns all scroll state: the rAF scroll engine, auto-pause logic and the
// status pill. Injected on demand via chrome.scripting (activeTab).

(() => {
  // glideSend() only injects this script when no copy answers messages.
  // A copy that is already here but silent belongs to a reloaded (now dead)
  // version of the extension: stop it and take over, keeping its speed.
  const previous = window.__glide;
  if (previous) previous.destroy();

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

  // ---- State --------------------------------------------------------------

  const state = {
    running: false,
    level: previous?.level() ?? DEFAULT_LEVEL,
    carry: 0,          // fractional pixels not yet scrolled
    last: 0,           // timestamp of the previous frame
    rafId: 0,
    bottomSince: 0,    // when we first hit the bottom (0 = not at bottom)
    bottomHeight: 0,   // scrollHeight at that moment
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
      state.running = false;
      listeners.abort();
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
    if (!canScroll()) return;
    // Starting at the bottom: nothing to do.
    if (atBottom(scroller())) return;
    state.running = true;
    state.carry = 0;
    state.bottomSince = 0;
    state.last = performance.now();
    state.rafId = requestAnimationFrame(tick);
    notify();
  }

  function stop(reason = "user") {
    if (!state.running) return;
    state.running = false;
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.lastStopReason = reason;
    notify();
  }

  function toggle() {
    state.running ? stop() : start();
  }

  function setLevel(level) {
    if (!Number.isFinite(level)) return;
    const next = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(level)));
    if (next === state.level) return;
    state.level = next;
    notify();
    // Milestone 5: persist to chrome.storage.sync and show the status pill.
  }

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
      // Why it last stopped: "user", "bottom", "wheel", "touch", "key",
      // "scrollbar", "selection" or "hidden". Used by the status pill.
      stopReason: state.lastStopReason ?? null,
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
    resetSpeed: () => setLevel(DEFAULT_LEVEL),
    setLevel: (msg) => setLevel(Number(msg.level)),
    getState: () => {},
  };

  function onMessage(msg, _sender, sendResponse) {
    const handler = HANDLERS[msg?.type];
    if (!handler) return;
    handler(msg);
    sendResponse(getState());
  }

  chrome.runtime.onMessage.addListener(onMessage);

  window.__glide = {
    level: () => state.level,
    destroy() {
      cancelAnimationFrame(state.rafId);
      state.running = false;
      listeners.abort();
      try {
        chrome.runtime.onMessage.removeListener(onMessage);
      } catch {
        // Orphaned copy: its runtime is already gone.
      }
    },
  };
})();
