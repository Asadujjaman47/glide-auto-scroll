# Glide — Auto Scroll

A minimal, keyboard-first auto-scroll extension for Chrome. Press a key and the page scrolls smoothly at your chosen speed. Touch the page and it gets out of your way.

No accounts, no ads, no tracking, no settings page.

## Install

Glide isn't on the Chrome Web Store yet. To install it yourself:

1. Download `glide-<version>.zip` from [Releases](https://github.com/Asadujjaman47/glide-auto-scroll/releases) and unzip it (or clone this repo and use its `glide/` folder).
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.
4. Pin Glide to the toolbar if you want quick access to the popup.

## Use

| Shortcut | Action |
|---|---|
| `Alt+G` | Start / stop scrolling |
| `Alt+↑` | Faster |
| `Alt+↓` | Slower |
| `Alt+0` | Reset to the default speed (4x) |

Or click the toolbar icon for a popup with a Start button and a speed slider. Click **↺**, or double-click the slider, to reset the speed.

A small label in the bottom-right corner shows what Glide is doing (`▶ 4x`, `⏸ Paused`, `End of page`) and fades out after 2 seconds.

### It pauses by itself when you

- scroll with the mouse wheel, touchpad or touch
- press a scroll key (arrows, Page Up/Down, Home/End, Space)
- click the scrollbar
- select text
- switch to another tab

It stays paused until you start it again. On pages that load more content as you scroll (feeds, search results), it keeps going while new content arrives, and stops at the real end of the page.

### Speeds

10 levels, from 15 to 340 pixels per second. Your speed is saved and synced across your Chrome profile.

### Shortcut not working?

Chrome only assigns a default shortcut if no other extension already uses it. Open `chrome://extensions/shortcuts` (or **Change shortcuts** in the popup) and set the keys you want under **Glide — Auto Scroll**.

## Limitations

- Glide scrolls the page itself. Web apps that scroll an inner panel instead (Gmail, Notion, some chat apps) show "Nothing to scroll" for now.
- Chrome doesn't let extensions run on `chrome://` pages, the Chrome Web Store or the built-in PDF viewer.

## Privacy

Glide stores one thing: your speed level, in Chrome's own synced storage. It sends nothing anywhere. It only touches a page after you press a Glide shortcut or use the popup on it (`activeTab` permission), so it has no access to your other tabs. Full policy: [PRIVACY.md](PRIVACY.md).

## Development

```
glide/                 the extension (this folder is what Chrome loads)
├── manifest.json      MV3 manifest: permissions and shortcuts
├── background.js      turns shortcuts into messages for the active tab
├── shared.js          glideSend(): injects content.js if needed, then messages it
├── content.js         scroll engine, auto-pause, saved speed, status label
├── popup/             toolbar popup
└── icons/
docs/PLAN.md           project plan, decisions and test checklist
docs/STORE_LISTING.md  text and answers for the Chrome / Edge store forms
scripts/package.py     builds dist/glide-<version>.zip for releases and stores
scripts/make_images.py renders the icons and store images (docs/store/)
test/harness.html      runs content.js in a plain page, without the extension
```

After changing files, click the reload button on Glide's card in `chrome://extensions`.

### Building a release

1. Bump `version` in `glide/manifest.json`.
2. Run `python3 scripts/package.py`. It writes `dist/glide-<version>.zip` with `manifest.json` at the zip root, ready for the Chrome Web Store, Edge Add-ons or a GitHub release.

### Testing without the extension

`test/harness.html` loads `content.js` with stand-ins for the Chrome APIs. Serve the repo root and open it:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
# then open http://127.0.0.1:8765/test/harness.html
```

Then drive Glide from the DevTools console:

```js
await glide({ type: "toggle" })       // start / stop
await glide({ type: "speedUp" })      // also: speedDown, resetSpeed
await glide({ type: "setLevel", level: 7 })
await glide({ type: "getState" })     // { running, level, stopReason, ... }
```

Real mouse and keyboard input works on that page too, so you can check the auto-pause behaviour by hand.

## License

[MIT](LICENSE)
