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
      '<p class="text-center text-xs text-slate-600 py-6">No snippets saved yet.</p>';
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

  if (!name) { setStatus("Please enter a snippet name.", "error"); return; }
  if (!text) { setStatus("Please enter prompt text.",    "error"); return; }

  loadSnippets((snippets) => {
    snippets.push({ name, text, id: Date.now() });
    saveSnippets(snippets, () => {
      nameEl.value = "";
      textEl.value = "";
      setStatus("Snippet saved!", "success");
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


// ── Init ─────────────────────────────────────────────────────────────────────

loadSnippets(renderList);
