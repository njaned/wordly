# Wordly

A single-page dictionary app built for Wordly, an online language-learning platform. Search any English word to see its pronunciation, definitions, example usage, and synonyms — all on one page, no reloads.

Built as the Module 2 JavaScript summative lab at Moringa School.

## Features

- **Search** — type a word, hit "Look up," get results instantly via the Fetch API
- **Definitions** — part of speech, definitions, and example sentences, grouped by meaning
- **Pronunciation** — phonetic spelling plus a play button for the API's audio clip, where available
- **Synonyms** — shown as tags under each meaning
- **Save favorites** — star a word to save it; saved words persist across page refreshes via `localStorage`
- **Dark mode** — toggle in the header, applied instantly via a CSS class swap
- **Error handling** — distinct messages for "word not found" (404) vs. a network/connection failure

## Tech

Vanilla HTML, CSS, and JavaScript — no frameworks, no build step. Data comes from the [Free Dictionary API](https://dictionaryapi.dev/).

## Project structure

```
wordly/
├── index.html   — page structure and search form
├── style.css    — all styling, including light/dark themes
└── script.js    — fetch logic, DOM rendering, event handling, localStorage
```

## Running it locally

No installation or build step needed.

1. Clone the repo:
   ```
   git clone https://github.com/njaned/wordly.git
   ```
2. Open `index.html` directly in a browser, **or** serve it locally (recommended, avoids any browser file-access restrictions):
   - VS Code: install the "Live Server" extension, right-click `index.html` → "Open with Live Server"
   - Or, from the project folder: `python3 -m http.server`, then visit `http://localhost:8000`

## How it works

Every search runs the same loop: form submit → `preventDefault()` stops the page from reloading → `fetch()` calls the Dictionary API → the JSON response is rendered into the page via `innerHTML` → the user sees the entry, no navigation involved.

Buttons inside each entry (save, play audio) are added dynamically after every search, so their click handling uses event delegation — one listener on the results container, rather than one listener per button.

## Known limitations

- Free Dictionary API only covers English words with standard dictionary entries — slang, abbreviations, and some proper nouns won't return results.
- Audio pronunciation isn't available for every word; the play button only appears when the API provides a clip.

## Credits

- Data: [Free Dictionary API](https://dictionaryapi.dev/)
- Fonts: Fraunces, IBM Plex Mono, Source Sans 3 (Google Fonts)

## Author

Daniel Njane — [github.com/njaned](https://github.com/njaned)
Moringa School, JavaScript Module 2 Summative
