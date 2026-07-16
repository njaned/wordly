// ---------- Config ----------
const API_BASE = "https://api.dictionaryapi.dev/api/v2/entries/en/";
const SAVED_KEY = "wordly:savedWords";
const COUNT_KEY = "wordly:entryCount";

// ---------- Element references ----------
const searchForm = document.getElementById("searchForm");
const wordInput = document.getElementById("wordInput");
const resultArea = document.getElementById("resultArea");
const savedRow = document.getElementById("savedRow");
const entryCountEl = document.getElementById("entryCount");
const themeToggle = document.getElementById("themeToggle");

// ---------- State ----------
let savedWords = loadSavedWords();
let entryCount = Number(localStorage.getItem(COUNT_KEY)) || 0;
let currentAudio = null;

// ---------- Init ----------
renderSavedRow();
updateEntryCount(entryCount);
applyStoredTheme();

// ---------- Event listeners ----------
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const word = wordInput.value.trim();
  if (!word) return;
  lookupWord(word);
});

// Event delegation: handles both the "try these" inline words AND
// clicks that happen later inside dynamically-rendered result cards
// (save button, play button) — one listener, many jobs.
resultArea.addEventListener("click", (event) => {
  const target = event.target;

  if (target.classList.contains("save-btn")) {
    toggleSaveWord(target.dataset.word);
    return;
  }

  if (target.classList.contains("play-btn")) {
    playPronunciation(target.dataset.audio, target);
    return;
  }
});

document.addEventListener("click", (event) => {
  if (event.target.classList.contains("inline-word")) {
    const word = event.target.dataset.word;
    wordInput.value = word;
    lookupWord(word);
  }
});

savedRow.addEventListener("click", (event) => {
  if (event.target.classList.contains("saved-chip")) {
    const word = event.target.dataset.word;
    wordInput.value = word;
    lookupWord(word);
  }
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("wordly:theme", isDark ? "dark" : "light");
});

// ---------- Core: fetch + render ----------
async function lookupWord(word) {
  showLoading(word);

  try {
    const response = await fetch(API_BASE + encodeURIComponent(word));

    if (!response.ok) {
      // The API returns 404 with a JSON body when a word isn't found
      showError(word, response.status);
      return;
    }

    const data = await response.json();
    renderEntry(data[0]);
    bumpEntryCount();
  } catch (networkError) {
    // fetch() itself throws on network failure (offline, DNS, CORS, etc.)
    showError(word, null, networkError);
  }
}

function showLoading(word) {
  resultArea.innerHTML = `
    <div class="state-box">
      <div class="spinner"></div>
      <p class="state-title">Looking up "${escapeHtml(word)}"…</p>
    </div>
  `;
}

function showError(word, status, networkError) {
  let message = `We couldn't find an entry for "${escapeHtml(word)}".`;
  if (networkError) {
    message = "The request failed — check your connection and try again.";
  } else if (status && status !== 404) {
    message = `The dictionary service returned an error (status ${status}).`;
  }

  resultArea.innerHTML = `
    <div class="state-box error">
      <p class="state-title">No entry found</p>
      <p>${message}</p>
    </div>
  `;
}

function renderEntry(entry) {
  const word = entry.word;
  const phoneticText = entry.phonetic || (entry.phonetics.find((p) => p.text)?.text ?? "");
  const audioSrc = (entry.phonetics.find((p) => p.audio) || {}).audio || "";
  const isSaved = savedWords.includes(word.toLowerCase());

  const meaningsHtml = entry.meanings
    .map((meaning) => {
      const defsHtml = meaning.definitions
        .slice(0, 3) // keep entries readable — 3 senses per part of speech
        .map((def) => {
          const example = def.example
            ? `<span class="def-example">"${escapeHtml(def.example)}"</span>`
            : "";
          return `<li>${escapeHtml(def.definition)}${example}</li>`;
        })
        .join("");

      const synonyms = meaning.synonyms.slice(0, 6);
      const synonymsHtml = synonyms.length
        ? `<div class="synonyms">${synonyms
            .map((s) => `<span class="syn-tag">${escapeHtml(s)}</span>`)
            .join("")}</div>`
        : "";

      return `
        <div class="meaning-block">
          <span class="pos-label">${escapeHtml(meaning.partOfSpeech)}</span>
          <ol class="def-list">${defsHtml}</ol>
          ${synonymsHtml}
        </div>
      `;
    })
    .join("");

  const sourceUrl = entry.sourceUrls && entry.sourceUrls[0];

  resultArea.innerHTML = `
    <article class="entry-card">
      <div class="entry-head">
        <div class="entry-title-row">
          <h2 class="entry-word">${escapeHtml(word)}</h2>
          ${phoneticText ? `<span class="entry-phonetic">${escapeHtml(phoneticText)}</span>` : ""}
        </div>
        <div class="entry-actions">
          ${
            audioSrc
              ? `<button type="button" class="play-btn" data-audio="${audioSrc}" aria-label="Play pronunciation">▶</button>`
              : ""
          }
          <button type="button" class="save-btn ${isSaved ? "saved" : ""}" data-word="${escapeHtml(word)}" aria-label="Save word">
            ${isSaved ? "★" : "☆"}
          </button>
        </div>
      </div>
      ${meaningsHtml}
      ${sourceUrl ? `<div class="entry-source">Source: <a href="${sourceUrl}" target="_blank" rel="noopener">${sourceUrl}</a></div>` : ""}
    </article>
  `;
}

// ---------- Audio playback ----------
function playPronunciation(src, buttonEl) {
  if (!src) return;
  if (currentAudio) {
    currentAudio.pause();
  }
  currentAudio = new Audio(src);
  currentAudio.play().catch(() => {
    // Some entries list an audio URL that 404s — fail quietly in the UI
    buttonEl.textContent = "✕";
    setTimeout(() => (buttonEl.textContent = "▶"), 1200);
  });
}

// ---------- Favorites (persisted to localStorage) ----------
function loadSavedWords() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
  } catch {
    return [];
  }
}

function toggleSaveWord(word) {
  const key = word.toLowerCase();
  const index = savedWords.indexOf(key);

  if (index === -1) {
    savedWords.push(key);
  } else {
    savedWords.splice(index, 1);
  }

  localStorage.setItem(SAVED_KEY, JSON.stringify(savedWords));
  renderSavedRow();

  // Re-sync the star on the currently displayed entry, if it's the one saved
  const saveBtn = resultArea.querySelector(`.save-btn[data-word="${cssEscape(word)}"]`);
  if (saveBtn) {
    const nowSaved = savedWords.includes(key);
    saveBtn.classList.toggle("saved", nowSaved);
    saveBtn.textContent = nowSaved ? "★" : "☆";
  }
}

function renderSavedRow() {
  if (savedWords.length === 0) {
    savedRow.innerHTML = "";
    return;
  }
  savedRow.innerHTML = savedWords
    .map((w) => `<button type="button" class="saved-chip" data-word="${escapeHtml(w)}">★ ${escapeHtml(w)}</button>`)
    .join("");
}

// ---------- Entry counter (cosmetic, ties to the "card catalogue" theme) ----------
function bumpEntryCount() {
  entryCount += 1;
  localStorage.setItem(COUNT_KEY, entryCount);
  updateEntryCount(entryCount);
}

function updateEntryCount(count) {
  entryCountEl.textContent = String(count).padStart(3, "0");
}

// ---------- Theme persistence ----------
function applyStoredTheme() {
  const stored = localStorage.getItem("wordly:theme");
  if (stored === "dark") {
    document.body.classList.add("dark");
  }
}

// ---------- Small helpers ----------
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function cssEscape(str) {
  return str.replace(/"/g, '\\"');
}
