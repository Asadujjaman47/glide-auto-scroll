# Glide — Project Plan

A minimal, keyboard-first auto-scroll extension for Chrome (Manifest V3).

## Goal

Scroll any page smoothly at a chosen speed, hands-free, and get out of the way when the user interacts. No accounts, no ads, no settings page, no tracking.

## Scope

### MVP (v0.1)

| # | Feature | Notes |
|---|---------|-------|
| 1 | Start/stop scrolling | `Alt+G` via `chrome.commands`; also a button in the popup |
| 2 | Speed control | 10 steps; `Alt+↑` / `Alt+↓` while scrolling, slider in the popup; reset to default with `Alt+0`, the ↺ button, or a double-click on the slider (see *Speed reset*) |
| 3 | Smooth scroll engine | `requestAnimationFrame` loop with fractional-pixel accumulation and time-delta based movement (frame-rate independent) |
| 4 | Auto-pause | Pause on manual wheel/touch/keyboard scroll, on text selection, and when the tab is hidden. Stop at the bottom of the page |
| 5 | Remember speed | Last speed saved with `chrome.storage.sync` |
| 6 | Status pill | Small `▶ 3x` overlay in a corner that fades out after ~2 seconds; it lives in a Shadow DOM so page CSS can't affect it |

### v0.2 (nice to have)

- Per-site speed memory (keyed by hostname)
- Hold `Space` to pause briefly, release to resume
- Detect the real scroll container (for apps that scroll an inner `div`, e.g. Gmail and Notion)
- Optionally pause while the mouse hovers over a link

### Out of scope

- Themes, analytics, sync accounts, options page
- Firefox/Safari ports (possible later, since the APIs are nearly identical)

## Architecture

```
glide/
├── manifest.json        MV3 manifest
├── background.js        Service worker: keyboard commands → messages to the active tab
├── content.js           Scroll engine, pause logic, status pill
├── shared.js            glideSend(): inject content.js if needed, then message it
├── popup/
│   ├── popup.html       Play/pause button + speed slider
│   ├── popup.css
│   └── popup.js         Reads/writes state, messages the content script
└── icons/               16, 32, 48, 128 px PNGs
```

### Permissions

- `storage` to save the speed
- `activeTab` + `scripting` to inject the content script on demand (no broad host permissions, which also makes Chrome Web Store review easier)

### Message flow

```
Keyboard shortcut ──► background.js ──┐
                                       ├──► content.js (toggle / speedUp / speedDown / resetSpeed / getState)
Popup button/slider ──► popup.js ─────┘
```

`content.js` owns all scroll state. The popup and background script only send commands and ask for state.

### Scroll engine (core logic)

```js
// pixels per second for each speed step
const SPEEDS = [15, 25, 40, 60, 85, 115, 150, 200, 260, 340];

function tick(now) {
  const dt = (now - last) / 1000;
  last = now;
  carry += SPEEDS[level] * dt;      // accumulate fractional pixels
  const step = Math.trunc(carry);
  if (step) { scroller.scrollBy(0, step); carry -= step; }
  if (atBottom()) return stop();
  rafId = requestAnimationFrame(tick);
}
```

Telling our own scrolling apart from the user's: listen for `wheel`, `touchmove`, `keydown` (arrows, PgUp/PgDn, Home/End, Space) and `mousedown` on the scrollbar, and don't react to `scroll` events at all. Those events only come from the user.

## Milestones

1. ✅ **Scaffold:** manifest, empty scripts, placeholder icons; load it unpacked in `chrome://extensions`
2. ✅ **Scroll engine:** rAF loop, start/stop, speed levels, stop at the bottom
3. ✅ **Controls:** keyboard commands and popup UI wired up with messaging
4. ✅ **Auto-pause:** user-input detection, `visibilitychange`, text selection
5. ✅ **Persistence + pill:** `chrome.storage.sync` and the status overlay
6. ✅ **Polish:** final icons, test on the sites below, write the README
7. **(Optional) Publish:** zip and upload to the Chrome Web Store

## Test checklist

Tested by loading `content.js` into the page with stand-ins for the extension APIs (see `test/harness.html`). Items marked *manual* need the installed extension.

- [x] Long article (Wikipedia): scrolls at the set speed, wheel pauses, stops with "End of page"
- [x] Infinite scroll (dev.to feed; Reddit can't be opened by the test tools): kept scrolling while ~6,300 px of new posts loaded
- [ ] Inner scroll container (Gmail, Notion): v0.2. For now the pill says "Nothing to scroll"
- [x] Short page with no scroll: doesn't start, pill says "Nothing to scroll"
- [ ] *Manual:* `chrome://` pages and the Web Store: the popup should say "Glide can't run on this page"
- [ ] *Manual:* switching tabs pauses scrolling; coming back keeps it paused (logic tested with a simulated hidden tab)
- [ ] *Manual:* speed survives a browser restart (tested across page reloads in the harness)

## Decisions

- **Shortcuts:** we ship the defaults below. Users who hit a clash change them at `chrome://extensions/shortcuts`, and the popup links there.
- **Start/stop key is `Alt+G`** (G for Glide), not `Alt+S`. `Alt+S` is used by other reading extensions (e.g. Clearly Reader), and Chrome silently skips a default key that's already taken.
- **After a manual scroll:** scrolling stays paused until the user toggles it back on. It does not resume by itself.

## Speed reset

- **Default speed:** level 4 (60 px/s).
- **Three ways to reset:**
  - `Alt+0` (a `reset-speed` command)
  - A small **↺** button next to the popup slider
  - Double-clicking the slider
- **Behaviour:** the speed goes back to the default and is saved to `chrome.storage.sync`. If it's scrolling, it keeps scrolling at the new speed. The pill shows `↺ 4x`.
- **With per-site speeds (v0.2):** reset also deletes the saved speed for the current site, so the site goes back to the global default.

## Default shortcuts

Chrome allows at most 4 commands with suggested shortcuts, so this uses all of them:

| Command | Shortcut |
|---------|----------|
| Toggle scrolling | `Alt+G` |
| Speed up | `Alt+Up` |
| Slow down | `Alt+Down` |
| Reset speed | `Alt+0` |
