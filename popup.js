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

  chrome.tabs.sendMessage(tab.id, { type: "INJECT_PROMPT", payload: text }, (response) => {
    if (chrome.runtime.lastError) {
      setStatus("Error: " + chrome.runtime.lastError.message, "error");
      return;
    }
    if (response?.success) {
      setStatus("Prompt injected!", "success");
    } else {
      setStatus(response?.error ?? "Injection failed.", "error");
    }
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
    name: "PRD Generator",
    text: `You are a senior product manager at a top-tier tech company. Generate a concise, structured Product Requirements Document (PRD) for the following feature idea:

Feature: [Feature Name]
Target users: [User Persona]
Core problem it solves: [Problem Statement]

Include: Executive Summary, Goals & Success Metrics, User Stories, Functional Requirements, Out of Scope, and Open Questions.`,
  },
  {
    id: 2,
    name: "User Feedback Summarizer",
    text: `You are a product analyst. I will give you a batch of raw user feedback. Your job is to:

1. Identify the top 3–5 recurring themes or pain points.
2. Note any quick wins (easy fixes with high user impact).
3. Flag any critical bugs or blockers mentioned.
4. Suggest one strategic insight a PM should act on.

Keep the output skimmable with bullet points. Here is the feedback:

[Paste user feedback here]`,
  },
  {
    id: 3,
    name: "Competitor Auditor",
    text: `Act as a strategic product consultant. Conduct a competitive audit of [Competitor Name] versus our product [Our Product Name].

Analyse the following dimensions:
- Core value proposition & positioning
- Key features and differentiators
- Pricing model
- Identified weaknesses or gaps
- What their customers are saying (based on reviews)

End with a "Where We Win" and "Where We're At Risk" summary table.`,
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
