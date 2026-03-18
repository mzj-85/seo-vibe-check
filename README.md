<div align="center">

<img src="icon_128.png" alt="SEO Vibe Check logo" width="80" />

# SEO Vibe Check

**A Chrome Extension for SEOs who think in AI.**

Save and inject expert prompts into any AI chat — and scan any live page for AI search visibility gaps in one click.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4a90e2?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Privacy: Local Only](https://img.shields.io/badge/Privacy-Local%20Only-22c55e?style=flat-square&logo=shield&logoColor=white)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](LICENSE)

</div>

---

## What is SEO Vibe Check?

SEO Vibe Check is a browser extension that gives SEOs and content strategists a **personal AI prompt library** inside Chrome — plus a one-click **AI SEO Scanner** that reads the on-page signals of any live URL and pre-loads them into a structured analysis prompt, ready to fire into ChatGPT, Claude, or any other AI chat.

No accounts. No subscriptions. No data leaves your browser.

---

## Features

### Prompt Manager

Your personal library of expert prompts, always one click away.

- **Save prompts** with a title and full prompt body
- **Inject into any AI chat** — works with ChatGPT, Claude, Gemini, Perplexity, and any `<textarea>` or `contenteditable` field
- **Newest-first ordering** — your most recent prompts surface to the top automatically
- **Starter prompts included** — three professional SEO prompts pre-loaded on first install:
  - `AI Visibility & GEO Auditor` — analyze AI transcripts for brand citation gaps
  - `GA4 Performance Root-Cause` — synthesize analytics anomalies into exec summaries
  - `Semantic Topic Cluster Map` — design hub-and-spoke content plans from a seed keyword
- **Bracket variable syntax** — use `[placeholders]` in your prompts for things you fill in at run time
- **Persistent storage** — prompts survive browser restarts via `chrome.storage.local`

### AI SEO Scanner

Point the scanner at any live page and get its on-page signals extracted and pre-loaded into an analysis prompt in seconds.

- Extracts **Page Title**, **Meta Description**, **all H1 tags**, and **JSON-LD Schema** blocks
- Displays a clean **in-popup results card** — see what was found before you do anything with it
- **Schema `@type` chips** — each schema block is labelled at a glance (`Article`, `Product`, `FAQPage`, etc.)
- Pre-loads a hidden `Act as an SEO Auditor…` instruction alongside the page data
- Two actions from the results card:
  - **Inject into AI Chat** — fires the full structured prompt directly into the active AI tab
  - **Save as Prompt** — copies the scan into the form so you can save it as a reusable template

---

## Privacy

> Your data never leaves your machine.

| Claim | Detail |
|---|---|
| **Local storage only** | All prompts are stored in `chrome.storage.local` — a sandboxed, browser-managed store that no website or third party can access |
| **No background activity** | The extension contains no background service worker and no content scripts that run automatically. Zero code executes on any page unless you explicitly click **Scan** or **Inject Prompt** |
| **No network requests** | The extension makes no outbound HTTP requests of any kind. Page data read during a scan stays in the popup's memory and is discarded when the popup closes |
| **No tracking** | No analytics, no telemetry, no crash reporting — nothing |

### Permissions explained

| Permission | Why it's needed |
|---|---|
| `activeTab` | Identifies the currently open tab so the extension knows where to inject or scan |
| `scripting` | Runs the injector and scanner functions directly in the page context, on demand |
| `storage` | Reads and writes your saved prompts via `chrome.storage.local` |

No `host_permissions`. No `tabs`. No `cookies`. No `webRequest`.

---

## How to Install (Developer Mode)

Chrome does not allow unpacked extensions from a ZIP file to be installed via the Web Store flow. Load it directly in three steps.

**1. Get the code**

```bash
git clone https://github.com/your-username/seo-vibe-check.git
cd seo-vibe-check
```

**2. Build the CSS** *(one-time setup — requires Node.js)*

```bash
npm install
npm run build:css
```

> If you skip this step the popup will be unstyled. The compiled `tailwind.css` is committed to the repo so you can skip `npm install` if you don't plan to change styles.

**3. Load in Chrome**

1. Open **`chrome://extensions`** in your browser
2. Toggle **Developer mode** on (top-right corner)
3. Click **Load unpacked**
4. Select the root folder of this repository (the one containing `manifest.json`)
5. Click the 🧩 puzzle icon in the Chrome toolbar → pin **SEO Vibe Check** for quick access

---

## How to Use

### Saving a prompt

1. Open the extension popup
2. Enter a **Title** (e.g. `GEO Auditor`)
3. Paste your **Prompt** text — use `[brackets]` for variables you'll fill in later
4. Click **Save Prompt**

### Injecting a prompt

1. Open an AI chat (ChatGPT, Claude, etc.) and click into the input field
2. Open the extension popup
3. Find your prompt in the list and click **Inject Prompt**
4. The prompt is inserted and ready to send

### Running an AI SEO Scan

1. Navigate to any live webpage you want to audit
2. Open the extension popup and click **AI SEO Scan This Page**
3. The results card shows the page's Title, Meta Description, H1 tags, and Schema types
4. Click **Inject into AI Chat** to fire the pre-built audit prompt into your open AI chat, or **Save as Prompt** to store the scan as a reusable template

### Clearing all data

Scroll to the bottom of the popup and click **Clear All Data**. The button will ask you to confirm with a second click within 3 seconds — this wipes `chrome.storage.local` completely and cannot be undone.

---

## Project Structure

```
seo-vibe-check/
├── manifest.json          # Extension manifest (MV3)
├── popup.html             # Popup UI
├── popup.js               # All popup logic — CRUD, scan, inject
├── content.js             # Page-context helpers (injection, extraction)
├── tailwind.input.css     # Tailwind source
├── tailwind.css           # Compiled output (committed)
├── tailwind.config.js     # Tailwind v3 config
├── generate_icons.py      # Regenerate PNG icons (requires Pillow)
├── icon_16.png
├── icon_32.png
├── icon_48.png
└── icon_128.png
```

---

## Development

```bash
# Watch mode — rebuilds tailwind.css on every HTML/JS change
npm run watch:css

# One-off build
npm run build:css

# Regenerate icons (requires pip install pillow)
python3 generate_icons.py
```

After any code change, go to `chrome://extensions` and click the **↻ refresh** icon on the SEO Vibe Check card.

---

## License

MIT © 2026 — free to use, fork, and build on.
