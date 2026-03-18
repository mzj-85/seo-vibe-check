// ── SEO data extractor (called via chrome.scripting.executeScript) ────────────

function extractSeoData() {
  const title = document.title || "(none)";

  const metaDesc = document.querySelector('meta[name="description"]')?.content
    || document.querySelector('meta[property="og:description"]')?.content
    || "(none)";

  const h1s = Array.from(document.querySelectorAll("h1"))
    .map(el => el.innerText.trim())
    .filter(Boolean);

  const schemas = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .map(el => { try { return JSON.parse(el.textContent); } catch { return null; } })
    .filter(Boolean);

  return { title, metaDesc, h1s, schemas };
}

// ── Prompt injector ───────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "INJECT_PROMPT") return;

  const text = message.payload;

  // Try the currently focused element first
  const active = document.activeElement;
  if (insertText(active, text)) {
    sendResponse({ success: true });
    return;
  }

  // Fall back to the first visible textarea or contenteditable on the page
  const candidates = [
    ...document.querySelectorAll("textarea, input[type='text'], [contenteditable='true']")
  ];

  for (const el of candidates) {
    if (isVisible(el)) {
      el.focus();
      if (insertText(el, text)) {
        sendResponse({ success: true });
        return;
      }
    }
  }

  sendResponse({ success: false, error: "No suitable input found on the page." });
});

function insertText(el, text) {
  if (!el) return false;

  // contenteditable elements (e.g. ChatGPT, Claude)
  if (el.isContentEditable) {
    el.focus();
    document.execCommand("selectAll", false, null);
    document.execCommand("insertText", false, text);
    el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    return true;
  }

  // Standard textarea / input
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    el.focus();
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value"
    )?.set ?? Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;

    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(el, text);
    } else {
      el.value = text;
    }

    el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  return false;
}

function isVisible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.visibility !== "hidden" &&
    style.display !== "none"
  );
}
