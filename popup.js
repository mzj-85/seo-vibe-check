const nameEl      = document.getElementById("snippet-name");
const textEl      = document.getElementById("snippet-text");
const saveBtn     = document.getElementById("save-btn");
const listEl      = document.getElementById("snippet-list");
const statusEl    = document.getElementById("status");
const scanBtn     = document.getElementById("scan-btn");
const scanLabel   = document.getElementById("scan-label");
const scanSpinner = document.getElementById("scan-spinner");

// Results panel elements
const scanResults    = document.getElementById("scan-results");
const scanClose      = document.getElementById("scan-close");
const scanInjectBtn  = document.getElementById("scan-inject-btn");
const scanSaveBtn    = document.getElementById("scan-save-btn");
const resTitle       = document.getElementById("res-title");
const resMeta        = document.getElementById("res-meta");
const resH1s         = document.getElementById("res-h1s");
const resSchema      = document.getElementById("res-schema");

// ── Storage helpers ──────────────────────────────────────────────────────────

function loadSnippets(cb) {
  chrome.storage.local.get("snippets", ({ snippets }) => cb(snippets ?? []));
}

function saveSnippets(snippets, cb) {
  chrome.storage.local.set({ snippets }, cb);
}

// ── Render ───────────────────────────────────────────────────────────────────

const cardTpl = document.getElementById("snippet-card-tpl");

function renderList(snippets) {
  listEl.innerHTML = "";

  if (snippets.length === 0) {
    listEl.innerHTML =
      '<p class="text-center text-xs text-slate-600 py-6">No saved prompts yet.</p>';
    return;
  }

  // Newest first — reverse a copy so storage order is unchanged
  const ordered = snippets.slice().reverse();

  ordered.forEach((snippet, displayIndex) => {
    // Real index in the original array (needed for deletion)
    const storageIndex = snippets.length - 1 - displayIndex;

    const card = cardTpl.content.cloneNode(true).firstElementChild;

    card.querySelector(".snippet-name").textContent    = snippet.name;
    card.querySelector(".snippet-name").title          = snippet.name;
    card.querySelector(".snippet-preview").textContent = snippet.text;
    card.querySelector(".snippet-preview").title       = snippet.text;
    card.querySelector(".prompt-index").textContent    = `#${snippets.length - displayIndex}`;

    card.querySelector(".btn-inject").addEventListener("click", () => injectSnippet(snippet.text));
    card.querySelector(".btn-delete").addEventListener("click", () => deleteSnippet(storageIndex));

    listEl.appendChild(card);
  });
}

// ── AI SEO Scan ───────────────────────────────────────────────────────────────

scanBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) { setStatus("Could not find the active tab.", "error"); return; }

  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
    setStatus("Can't scan this page. Try an ordinary website.", "error");
    return;
  }

  // Show spinner
  scanBtn.disabled = true;
  scanLabel.classList.add("hidden");
  scanSpinner.classList.remove("hidden");

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractSeoData,
    });

    const data = result?.result;
    if (!data) throw new Error("No data returned.");

    // ── Populate the results panel ──────────────────────────────────────────

    // Title
    resTitle.textContent = data.title;
    resTitle.className   = "scan-value" + (data.title === "(none)" ? " muted" : "");

    // Meta description
    resMeta.textContent = data.metaDesc;
    resMeta.className   = "scan-value" + (data.metaDesc === "(none)" ? " muted" : "");

    // H1 tags — render each as a small chip
    resH1s.innerHTML = "";
    if (data.h1s.length === 0) {
      resH1s.textContent = "None found";
      resH1s.className   = "scan-value muted";
    } else {
      resH1s.className = "scan-value";
      data.h1s.forEach(h => {
        const chip = document.createElement("span");
        chip.className   = "scan-tag";
        chip.textContent = h;
        resH1s.appendChild(chip);
      });
    }

    // Schema — show type names as chips, or count
    resSchema.innerHTML = "";
    if (data.schemas.length === 0) {
      resSchema.textContent = "None found";
      resSchema.className   = "scan-value muted";
    } else {
      resSchema.className = "scan-value";
      data.schemas.forEach(s => {
        const chip = document.createElement("span");
        chip.className   = "scan-tag";
        chip.textContent = s["@type"] ?? "Schema";
        resSchema.appendChild(chip);
      });
    }

    // Show the panel
    scanResults.classList.remove("hidden");

    // ── Build the full formatted prompt (used by both action buttons) ───────
    const ANALYSIS_INSTRUCTION =
      "Act as an SEO Auditor. Analyze this page data for AI Search visibility. Suggest 3 improvements.";

    const h1Block = data.h1s.length
      ? data.h1s.map((h, i) => `  H1 ${i + 1}: ${h}`).join("\n")
      : "  (none found)";

    const schemaBlock = data.schemas.length
      ? data.schemas.map(s => "  " + JSON.stringify(s, null, 2).replace(/\n/g, "\n  ")).join("\n\n")
      : "  (none found)";

    const fullPrompt =
`${ANALYSIS_INSTRUCTION}

--- PAGE DATA ---
Title:            ${data.title}
Meta Description: ${data.metaDesc}

H1 Tags:
${h1Block}

JSON-LD Schema:
${schemaBlock}
--- END PAGE DATA ---`;

    const suggestedTitle = `SEO Scan – ${data.title.slice(0, 40)}`;

    // ── Action buttons ───────────────────────────────────────────────────────
    scanInjectBtn.onclick = () => injectSnippet(fullPrompt);

    scanSaveBtn.onclick = () => {
      nameEl.value = suggestedTitle;
      textEl.value = fullPrompt;
      scanResults.classList.add("hidden");
      setStatus("Scan copied to form. Hit Save Prompt to keep it.", "success");
      nameEl.scrollIntoView({ behavior: "smooth" });
    };

  } catch {
    setStatus("Could not read this page.", "error");
  } finally {
    scanBtn.disabled = false;
    scanSpinner.classList.add("hidden");
    scanLabel.classList.remove("hidden");
  }
});

scanClose.addEventListener("click", () => scanResults.classList.add("hidden"));

// Must be a named top-level function so executeScript can serialise it.
function extractSeoData() {
  const title = document.title || "(none)";

  const metaDesc =
    document.querySelector('meta[name="description"]')?.content ||
    document.querySelector('meta[property="og:description"]')?.content ||
    "(none)";

  const h1s = Array.from(document.querySelectorAll("h1"))
    .map(el => el.innerText.trim())
    .filter(Boolean);

  const schemas = Array.from(
    document.querySelectorAll('script[type="application/ld+json"]')
  ).map(el => {
    try { return JSON.parse(el.textContent); } catch { return null; }
  }).filter(Boolean);

  return { title, metaDesc, h1s, schemas };
}

// ── Actions ───────────────────────────────────────────────────────────────────

saveBtn.addEventListener("click", () => {
  const name = nameEl.value.trim();
  const text = textEl.value.trim();

  if (!name) { setStatus("Please enter a prompt title.", "error"); return; }
  if (!text) { setStatus("Please enter prompt text.",   "error"); return; }

  loadSnippets((snippets) => {
    snippets.push({ name, text, id: Date.now() });
    saveSnippets(snippets, () => {
      nameEl.value = "";
      textEl.value = "";
      setStatus("Prompt saved!", "success");
      renderList(snippets);
    });
  });
});

function deleteSnippet(index) {
  loadSnippets((snippets) => {
    snippets.splice(index, 1);
    saveSnippets(snippets, () => renderList(snippets));
  });
}

async function injectSnippet(text) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) { setStatus("Could not find the active tab.", "error"); return; }

  // Chrome blocks injection on internal pages
  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
    setStatus("Can't inject on this page. Try an ordinary website.", "error");
    return;
  }

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: injectTextIntoPage,
      args: [text],
    });

    if (result?.result?.success) {
      setStatus("Prompt injected!", "success");
    } else {
      // result.result is null when the page CSP blocked the script silently,
      // or when inputs live inside shadow DOM / cross-origin iframes.
      setStatus("Click a text field on the page first, then inject.", "error");
    }
  } catch (err) {
    setStatus("Can't inject on this page.", "error");
  }
}

// Runs inside the page context — must be fully self-contained (no closures).
function injectTextIntoPage(text) {
  function insertText(el, text) {
    if (!el) return false;

    if (el.isContentEditable) {
      el.focus();
      document.execCommand("selectAll", false, null);
      document.execCommand("insertText", false, text);
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
      return true;
    }

    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      el.focus();
      const nativeSetter =
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set ??
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      if (nativeSetter) {
        nativeSetter.call(el, text);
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
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  }

  // Prefer the currently focused element
  if (insertText(document.activeElement, text)) return { success: true };

  // Fall back to the first visible input/textarea/contenteditable
  const candidates = document.querySelectorAll(
    "textarea, input[type='text'], [contenteditable='true']"
  );
  for (const el of candidates) {
    if (isVisible(el)) {
      el.focus();
      if (insertText(el, text)) return { success: true };
    }
  }

  return { success: false, error: "No suitable input found on the page." };
}

// ── Utilities ────────────────────────────────────────────────────────────────

const STATUS_CLASSES = {
  success: "text-emerald-400",
  error:   "text-red-400",
  "":      "text-slate-500",
};

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `text-center text-xs min-h-[18px] mb-3 transition-all duration-150 ${STATUS_CLASSES[type] ?? ""}`;
  setTimeout(() => {
    statusEl.textContent = "";
    statusEl.className = "text-center text-xs min-h-[18px] mb-3 transition-all duration-150";
  }, 3000);
}


// ── Clear All Data ────────────────────────────────────────────────────────────

const clearBtn   = document.getElementById("clear-btn");
const clearLabel = document.getElementById("clear-label");
let   clearArmed = false;
let   clearTimer = null;

clearBtn.addEventListener("click", () => {
  if (!clearArmed) {
    // First click — arm it
    clearArmed = true;
    clearBtn.classList.add("armed");
    clearLabel.textContent = "Tap again to confirm";
    clearTimer = setTimeout(() => {
      clearArmed = false;
      clearBtn.classList.remove("armed");
      clearLabel.textContent = "Clear All Data";
    }, 3000);
  } else {
    // Second click — execute
    clearTimeout(clearTimer);
    chrome.storage.local.clear(() => {
      clearArmed = false;
      clearBtn.classList.remove("armed");
      clearLabel.textContent = "Clear All Data";
      renderList([]);
      setStatus("All data cleared.", "success");
    });
  }
});

// ── Starter prompts ───────────────────────────────────────────────────────────

const STARTER_PROMPTS = [
  {
    id: 1,
    name: "AI Visibility & GEO Auditor",
    text: `Act as a Generative Engine Optimization (GEO) specialist. I will provide a transcript of an AI's response about [My Industry/Topic]. Analyze it for:

Brand Citation Gap: Which competitors are mentioned and why?

Fact Density: Are there specific statistics or unique data points the AI is 'hooked' on?

Information Gain: Suggest three unique 'data-backed' sections I should add to my page to make it more likely to be cited as a source by LLMs.

Semantic Clarity: Identify any 'fragmented' site structures that might be confusing AI crawlers.`,
  },
  {
    id: 2,
    name: "GA4 Performance Root-Cause",
    text: `Act as a Senior Web Analyst. I am going to paste a CSV/Table of my Google Analytics 4 data from the last 30 days.

Identify the top 3 anomalies (e.g., traffic up but conversions down).

Propose a Root Cause Hypothesis for each (Check: Technical bug? Seasonality? Low-quality referral traffic?).

Draft a 3-bullet Executive Summary I can send to the Head of Growth that focuses on 'Decisions' rather than 'Data'.`,
  },
  {
    id: 3,
    name: "Semantic Topic Cluster Map",
    text: `Act as a Content Architect. Based on the seed keyword [Keyword], design a 'Hub-and-Spoke' content plan.

Identify one Pillar (Hub) topic.

Suggest 8 Spoke articles categorized by user intent (Informational, Commercial, Transactional).

For each spoke, provide one Internal Linking Strategy to pass 'link equity' back to the hub.

Suggest 3 Long-tail FAQ Schema questions to capture Google's AI Overviews.`,
  },
];

// ── Init ─────────────────────────────────────────────────────────────────────

loadSnippets((snippets) => {
  if (snippets.length === 0) {
    saveSnippets(STARTER_PROMPTS, () => renderList(STARTER_PROMPTS));
  } else {
    renderList(snippets);
  }
});
