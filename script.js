const WIKTIONARY_URL = "https://en.wiktionary.org/api/rest_v1/page/definition/";
const WIKTIONARY_PAGE = "https://en.wiktionary.org/wiki/";
const DATAMUSE_URL = "https://api.datamuse.com/words?max=5&rel_syn=";
const FAVOURITES_KEY = "wordly-favourites";

// --- DOM references ---
const themeToggle = document.getElementById("theme-toggle");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const searchCount = document.getElementById("search-count");
const exampleButtons = document.querySelectorAll(".example-button");

const resultContainer = document.getElementById("result-container");
const resultTitle = document.getElementById("result-title");
const resultSynonyms = document.getElementById("result-synonyms");
const resultDefinition = document.getElementById("result-definition");
const resultSource = document.getElementById("result-source");
const listenButton = document.getElementById("listen-button");
const favouriteButton = document.getElementById("favourite-button");

const errorContainer = document.getElementById("error-container");
const errorTitle = document.getElementById("error-title");
const errorMessage = document.getElementById("error-message");
const favouriteList = document.getElementById("favourite-list");

// --- State ---
let searchTotal = 0;
let currentWord = "";
let favourites = loadFavourites();

// --- Favourites storage ---
function loadFavourites() {
  try {
    return JSON.parse(localStorage.getItem(FAVOURITES_KEY)) || [];
  } catch {
    return [];
  }
}

function saveFavourites() {
  localStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
}

// --- Helpers ---
// The API returns definitions as HTML, so we strip it down to plain text.
function stripHtml(html) {
  return new DOMParser()
    .parseFromString(html, "text/html")
    .body.textContent.trim();
}

// --- Fetching data ---
async function fetchDefinitions(word) {
  const response = await fetch(`${WIKTIONARY_URL}${encodeURIComponent(word)}`);
  if (response.status === 404) {
    throw new Error(
      `No definition found for "${word}". Check the spelling and try again.`,
    );
  }
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}). Please try again.`);
  }
  const data = await response.json();
  if (!data.en?.length) {
    throw new Error(`No English definition found for "${word}".`);
  }
  return data.en;
}

// Synonyms are a bonus: if this request fails we just show none.
async function fetchSynonyms(word) {
  try {
    const response = await fetch(`${DATAMUSE_URL}${encodeURIComponent(word)}`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.map((item) => item.word);
  } catch {
    return [];
  }
}

// --- Search flow ---
function runSearch(rawWord) {
  const word = rawWord.trim().toLowerCase();
  if (!word) return showError("Empty search", "Type a word first!");
  if (!/^[a-z'-]+$/.test(word)) {
    return showError(
      "Invalid word",
      "Please use letters only (no numbers or symbols).",
    );
  }
  searchWord(word);
}

async function searchWord(word) {
  searchButton.disabled = true;
  try {
    const [meanings, synonyms] = await Promise.all([
      fetchDefinitions(word),
      fetchSynonyms(word),
    ]);
    renderWord(word, meanings, synonyms);
    searchTotal++;
    searchCount.textContent = searchTotal;
  } catch (error) {
    const isNetworkError = error instanceof TypeError;
    showError(
      "Something went wrong",
      isNetworkError
        ? "Network problem. Check your connection and try again."
        : error.message,
    );
  } finally {
    searchButton.disabled = false;
  }
}

// --- Rendering ---
function renderWord(word, meanings, synonyms) {
  currentWord = word;
  errorContainer.classList.add("hidden");

  resultTitle.textContent = word;
  resultSynonyms.textContent = synonyms.length
    ? `Synonyms: ${synonyms.join(", ")}`
    : "";
  resultSynonyms.classList.toggle("hidden", !synonyms.length);

  resultDefinition.replaceChildren(
    ...meanings.map(createMeaning).filter(Boolean),
  );
  resultSource.href = `${WIKTIONARY_PAGE}${encodeURIComponent(word)}`;
  listenButton.classList.toggle("hidden", !("speechSynthesis" in window));

  resultContainer.classList.remove("hidden");
  updateFavouriteUI();
}

function createMeaning(meaning) {
  const entries = meaning.definitions
    .map(({ definition = "", examples = [] }) => ({
      text: stripHtml(definition),
      example: examples[0] ? stripHtml(examples[0]) : "",
    }))
    .filter((entry) => entry.text)
    .slice(0, 3);

  if (!entries.length) return null;

  const block = document.createElement("div");
  block.className = "meaning";

  const partOfSpeech = document.createElement("h3");
  partOfSpeech.textContent = meaning.partOfSpeech;

  const list = document.createElement("ol");
  entries.forEach(({ text, example }) => {
    const item = document.createElement("li");
    item.textContent = text;
    if (example) {
      const sentence = document.createElement("em");
      sentence.textContent = `Example: ${example}`;
      item.append(document.createElement("br"), sentence);
    }
    list.append(item);
  });

  block.append(partOfSpeech, list);
  return block;
}

function showError(title, message) {
  resultContainer.classList.add("hidden");
  errorTitle.textContent = title;
  errorMessage.textContent = message;
  errorContainer.classList.remove("hidden");
}

// --- Pronunciation (browser text-to-speech) ---
function speakWord() {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(currentWord);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
}

// --- Favourites UI ---
function createFavouriteItem(word) {
  const item = document.createElement("li");

  const open = document.createElement("button");
  open.textContent = word;
  open.dataset.action = "search";
  open.dataset.word = word;

  const remove = document.createElement("button");
  remove.textContent = "✕";
  remove.dataset.action = "remove";
  remove.dataset.word = word;
  remove.setAttribute("aria-label", `Remove ${word}`);

  item.append(open, remove);
  return item;
}

function renderFavourites() {
  if (!favourites.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No saved words yet.";
    favouriteList.replaceChildren(empty);
    return;
  }
  favouriteList.replaceChildren(...favourites.map(createFavouriteItem));
}

function updateFavouriteUI() {
  renderFavourites();
  const isSaved = favourites.includes(currentWord);
  favouriteButton.textContent = isSaved ? "★ Saved" : "☆ Save";
  resultContainer.classList.toggle("saved", isSaved);
}

function toggleFavourite() {
  favourites = favourites.includes(currentWord)
    ? favourites.filter((word) => word !== currentWord)
    : [...favourites, currentWord];
  saveFavourites();
  updateFavouriteUI();
}

// --- Event listeners ---
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  runSearch(searchInput.value);
});

exampleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    searchInput.value = button.textContent;
    runSearch(button.textContent);
  });
});

listenButton.addEventListener("click", speakWord);
favouriteButton.addEventListener("click", toggleFavourite);

favouriteList.addEventListener("click", (event) => {
  const { action, word } = event.target.dataset;
  if (action === "search") {
    searchInput.value = word;
    runSearch(word);
  }
  if (action === "remove") {
    favourites = favourites.filter((saved) => saved !== word);
    saveFavourites();
    updateFavouriteUI();
  }
});

renderFavourites();
