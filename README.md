# Wordly

**Define your world.** Wordly is a single page dictionary app built with HTML, CSS and vanilla JavaScript. Search any English word and instantly see its definitions, pronunciation, synonyms and source, all without reloading the page.

## Features

- **Word search** using an HTML form (press Enter or click Search)
- **Rich results:** part of speech, up to 3 definitions per meaning, example sentences, synonyms, a 🔊 Listen button (browser text-to-speech) and a source link
- **Example words:** one click to try `eloquent`, `exquisite` or `magnificent`
- **Favourites:** save words, click one to search it again, remove with ✕. Saved words are highlighted and kept between visits using `localStorage`
- **Light / dark theme** toggle (💫)
- **Entry counter** for successful searches
- **Error handling** for empty input, invalid characters, words not found (404), failed requests and network problems
- **Responsive layout** that works on phones and desktops

## Tech used

- HTML5, CSS3 (custom properties, flexbox, media queries)
- JavaScript (ES6+): `fetch` with `async/await`, DOM manipulation, event listeners, array methods (`map`, `filter`, `find`, `forEach`), `localStorage`
- [Wiktionary REST API](https://en.wiktionary.org/api/rest_v1/) for definitions and [Datamuse API](https://www.datamuse.com/api/) for synonyms
- Web Speech API (`speechSynthesis`) for pronunciation

## Getting started

1. Download or clone the project so these four files sit in one folder:
   ```
   wordly/
   ├── index.html
   ├── style.css
   ├── script.js
   └── README.md
   ```
2. Open the folder in VS Code and start it with the **Live Server** extension (or simply open `index.html` in a browser).
3. An internet connection is required for the dictionary APIs.

## How to use

1. Type a word and press **Search**.
2. Read the definitions, press 🔊 Listen to hear the word, and open the source if you like.
3. Press **☆ Save** to add the word to your favourites.
4. Press the 💫 button to switch themes.

## How it works

| File         | Responsibility                                                                    |
| ------------ | --------------------------------------------------------------------------------- |
| `index.html` | Page structure: form, result, error and favourites sections                       |
| `style.css`  | Theme variables, layout, dark mode, responsive styles                             |
| `script.js`  | Fetching data, validating input, rendering results, managing favourites and theme |

Key functions: `runSearch` (validates input), `searchWord` / `fetchDefinitions` / `fetchSynonyms` (fetch + error handling), `renderWord` / `createMeaning` (build the results), `toggleFavourite` / `renderFavourites` (saved words).

## Possible improvements

- Remember the chosen theme between visits
- Show every definition with a "show more" button
- Add search history and keyboard shortcuts

## Author

Built by Daniel ([github.com/njaned](https://github.com/njaned)) as the Module 2 JavaScript summative lab.
