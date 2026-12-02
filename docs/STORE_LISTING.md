# Store listing — Glide v0.1.0

Text and answers to paste into the **Chrome Web Store** developer dashboard and **Microsoft Edge Add-ons** (Partner Center). Fields are grouped the way the forms ask for them.

- **Package:** `glide-0.1.0.zip` from the [v0.1.0 release](https://github.com/Asadujjaman47/glide-auto-scroll/releases/tag/v0.1.0), or rebuild it with `python3 scripts/package.py`
- **Images:** `docs/store/`, made by `python3 scripts/make_images.py`

---

## 1. Basic info (both stores)

| Field | Value |
|---|---|
| Name | Glide — Auto Scroll (taken from the manifest) |
| Short description / summary | Minimal, keyboard-first auto scroll. Smooth, quiet, and out of your way. (taken from the manifest, 73 characters) |
| Category | Chrome: **Productivity → Tools**. Edge: **Productivity** |
| Language | English |
| Website / homepage URL | https://github.com/Asadujjaman47/glide-auto-scroll |
| Support URL | https://github.com/Asadujjaman47/glide-auto-scroll/issues |
| Privacy policy URL | https://github.com/Asadujjaman47/glide-auto-scroll/blob/main/PRIVACY.md |
| Price | Free |

## 2. Detailed description (both stores)

Plain text: the stores don't render Markdown. Copy everything between the lines.

---

Glide scrolls web pages for you, smoothly and at the speed you choose. Press a key to start, and keep reading.

It's built to stay out of your way: no account, no ads, no tracking, no settings page.

KEYBOARD FIRST
• Alt+G: start / stop
• Alt+↑ / Alt+↓: faster / slower
• Alt+0: back to the default speed
You can change any shortcut at chrome://extensions/shortcuts.

SMOOTH, STEADY SPEED
10 speed levels, from a slow reading pace to a quick skim. Scrolling is frame-by-frame smooth on any screen, and your speed is remembered.

PAUSES WHEN YOU DO
Glide pauses by itself as soon as you scroll, press a scroll key, click the scrollbar, select text or switch tabs, and stays paused until you start it again. It never fights you for control of the page.

WORKS WITH ENDLESS FEEDS
On pages that load more content as you scroll, Glide keeps going while new content arrives and stops at the real end of the page.

ALWAYS KNOW WHAT IT'S DOING
A small label in the corner shows ▶ 4x, ⏸ Paused or End of page, then fades away.

TINY POPUP
Click the toolbar icon for a Start button, a speed slider and a reset button.

PRIVATE BY DESIGN
Glide collects nothing and makes no network requests. It only acts on a tab after you use it there, and the only thing it saves is your speed.

Great for long articles, documentation, recipes, lyrics, comics and hands-free reading.

Open source (MIT): https://github.com/Asadujjaman47/glide-auto-scroll

---

## 3. Images

| Asset | Chrome | Edge | File |
|---|---|---|---|
| Store icon 128×128 | Required (taken from the zip) | — | `glide/icons/icon128.png` |
| Logo 300×300 | — | Required | `docs/store/logo-300.png` ✅ |
| Small promo tile 440×280 | Required | Required | `docs/store/promo-small-440x280.png` ✅ |
| Screenshots 1280×800 (or 640×400) | 1 required, up to 5 | Optional | `docs/store/screenshot-1-scrolling-1280x800.jpg` ✅, `docs/store/screenshot-3-paused-1280x800.jpg` ✅, #2 popup still to take |
| Marquee tile 1400×560 | Optional | Optional | Skip for now |

### Screenshots to take

Use the installed extension in a 1280×800 window. Chrome wants full-bleed images: no borders, padding or rounded corners.

1. ✅ **Reading:** a long, clean article (e.g. Wikipedia) mid-scroll, with the `▶ 4x` label visible in the corner.
2. **Popup:** the same page with the Glide popup open, showing the Start/Pause button and the speed slider.
3. ✅ **Paused:** the `⏸ Paused` label right after a mouse-wheel scroll, to show auto-pause.
4. **Shortcuts:** `chrome://extensions/shortcuts` with Glide's four shortcuts visible. Optional.

## 4. Privacy practices (Chrome "Privacy" tab)

**Single purpose description**
> Glide automatically scrolls the current web page at a speed the user chooses, and pauses when the user interacts with the page.

**Permission justifications**

| Permission | Justification |
|---|---|
| `activeTab` | Glide only acts on the tab where the user presses a Glide shortcut or opens the Glide popup, in order to scroll that page. It requests no host permissions and cannot access other tabs. |
| `scripting` | Used together with activeTab to inject Glide's own bundled content script (content.js) into the current tab when the user starts Glide. It never injects remote or user-supplied code. |
| `storage` | Saves one setting, the user's chosen scroll speed (a number from 1 to 10), with chrome.storage.sync so it is remembered across sessions. |

**Are you using remote code?**
> No. All JavaScript is included in the extension package.

**Data usage:** tick **none** of the data categories (personally identifiable info, health, financial, authentication, personal communications, location, web history, user activity, website content).

**Certifications:** tick all three:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

## 5. Edge-specific fields

**Does your extension access, collect or transmit personal information?**
> No.

**Notes for certification** (for the reviewer)
> No account or setup is needed. To test: open any long article (e.g. a Wikipedia page) and press Alt+G, or click the toolbar icon and press Start. The page scrolls; Alt+↑ / Alt+↓ change speed and Alt+0 resets it. Scrolling with the mouse wheel pauses it, and a small label in the bottom-right corner shows the current state. On Edge, shortcuts can be changed at edge://extensions/shortcuts.

## 6. Before submitting

- [ ] Take screenshot #2, the popup (section 3); #1 and #3 are done
- [ ] Install `glide-0.1.0.zip` in Edge once (Load unpacked) and check that Alt+G works there
- [ ] Chrome: pay the one-time $5 developer registration fee and complete the account and contact-email verification
- [ ] Edge: register in Partner Center (free; you can sign in with GitHub)
- [ ] Upload the zip, paste the fields above, add the images, submit for review
