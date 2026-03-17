# Prompt Injector

A Chrome extension that acts as a saved snippet manager. Save your favourite prompts and inject them into any text field on the page — including AI chat interfaces like ChatGPT and Claude — with a single click.

---

## Features

- Save named prompt snippets that persist across browser sessions
- Inject any snippet into the focused input field on the active tab
- Delete snippets you no longer need
- Clean dark-mode UI built with Tailwind CSS

---

## Installation

Chrome does not allow unpacked extensions to be installed from a zip; you need to load the folder directly.

1. **Clone or download this repository**

   ```bash
   git clone https://github.com/your-username/ai-prompt-extension.git
   ```

   Or download and unzip the source code to a folder on your machine.

2. **Open Chrome's Extensions page**

   Navigate to `chrome://extensions` in your browser.

3. **Enable Developer Mode**

   Toggle the **Developer mode** switch in the top-right corner of the page.

4. **Load the extension**

   Click **Load unpacked**, then select the folder that contains `manifest.json` (the root of this repository).

5. **Pin the extension** *(optional but recommended)*

   Click the puzzle-piece icon in the Chrome toolbar, find **Prompt Injector**, and click the pin icon so it is always visible.

---

## How to Use

### Saving a snippet

1. Click the **Prompt Injector** icon in your Chrome toolbar to open the popup.
2. Enter a short **name** for the snippet (e.g. `Summarise`).
3. Type or paste your **prompt text** into the textarea.
4. Click **Save Snippet**. The snippet appears instantly in the list below.

### Injecting a snippet

1. Navigate to any page that has a text input — for example [chat.openai.com](https://chat.openai.com) or [claude.ai](https://claude.ai).
2. Click the **Prompt Injector** icon.
3. Find the snippet you want in the saved list and click its **Inject** button.
4. The prompt text is inserted into the focused (or first available) input field on the page, ready to send.

### Deleting a snippet

Click the **Delete** button next to any snippet in the list. The snippet is removed immediately and the change is saved.

---

## Project Structure

```
ai-prompt-extension/
├── manifest.json   # Extension configuration (Manifest V3)
├── popup.html      # Popup UI (Tailwind CSS)
├── popup.js        # Popup logic — snippet CRUD & messaging
└── content.js      # Content script — text injection into page inputs
```

---

## Permissions Used

| Permission   | Reason |
|---|---|
| `activeTab`  | Read the ID of the currently active tab to send it a message |
| `scripting`  | Reserved for future programmatic script injection |
| `storage`    | Persist snippets via `chrome.storage.local` |

---

## Development Notes

- Built with **Manifest V3**.
- Tailwind CSS is loaded via CDN (`cdn.tailwindcss.com`) — no build step required.
- Snippet cards are rendered from a `<template>` element using `.cloneNode()` and `.textContent`, so no HTML escaping is needed.
- The injector tries the **focused element** first, then falls back to the first visible `textarea`, `input[type="text"]`, or `contenteditable` on the page. It uses native React/Vue-compatible value setters so controlled inputs update correctly.

---

## License

MIT
