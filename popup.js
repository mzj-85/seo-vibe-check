const nameEl    = document.getElementById("snippet-name");
const textEl    = document.getElementById("snippet-text");
const saveBtn   = document.getElementById("save-btn");
const listEl    = document.getElementById("snippet-list");
const statusEl  = document.getElementById("status");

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

  snippets.forEach((snippet, index) => {
    const card = cardTpl.content.cloneNode(true).firstElementChild;

    card.querySelector(".snippet-name").textContent = snippet.name;
    card.querySelector(".snippet-preview").textContent = snippet.text;
    card.querySelector(".snippet-name").title = snippet.name;
    card.querySelector(".snippet-preview").title = snippet.text;

    card.querySelector(".btn-inject").addEventListener("click", () => injectSnippet(snippet.text));
    card.querySelector(".btn-delete").addEventListener("click", () => deleteSnippet(index));

    listEl.appendChild(card);
  });
}

// ── Actions ──────────────────────────────────────────────────────────────────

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

  // Chrome blocks extension injection on internal pages (chrome://, new tab, etc.)
  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
    setStatus("Can't inject on this page. Try an ordinary website.", "error");
    return;
  }

  try {
    const response = await sendMessageWithFallback(tab, text);
    if (response?.success) {
      setStatus("Prompt injected!", "success");
    } else {
      setStatus(response?.error ?? "No input found on page.", "error");
    }
  } catch (err) {
    setStatus("Injection failed. Try clicking the page first.", "error");
  }
}

async function sendMessageWithFallback(tab, text) {
  // Try sending to an already-running content script first
  try {
    return await sendMessage(tab.id, text);
  } catch {
    // Content script not yet injected — inject it now, then retry once
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    return await sendMessage(tab.id, text);
  }
}

function sendMessage(tabId, text) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: "INJECT_PROMPT", payload: text }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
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
