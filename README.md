# Vratha

A naam jaap counter and vow tracker: https://vratha.chandralanka.com. Plain HTML, CSS and JavaScript, no build step, no account, no outside requests.

Run it: `python3 -m http.server 8765 --bind 127.0.0.1`, then open http://127.0.0.1:8765.

| File | What it holds |
|---|---|
| `index.html`, `app.css`, `app.js` | the page, its look, and counting, days, recordings and dialogs |
| `practices.js` | the thirteen practices and the rules for saved progress |
| `custom-practices.js` | a person's own mantras, with files kept in IndexedDB |
| `art.js` | the colours of each practice and where its painting is |
| `assets/art/` | the paintings: `whole`, `round` for the beads and `small` for the list |
| `mantras.js`, `verses.js` | made by `tools/build-content.mjs`; do not edit by hand |
| `chiku.js` | the helper, a palm squirrel; its name, drawing and lines. Loaded last |
| `sw.js` | offline use |

## Rules to keep

- Saved progress stays readable. Ganapati is under `ganapatiVratha_v2`, the others under `vratha_practice_<id>_v1`. `marks` holds chants up to the goal, `extra` the ones after it. Records with no `config` mean 21 chants, 48 days and a daily temple visit. `done` marks a day finished before the goal was raised.
- A vow can be shortened, lengthened, moved or restarted at any time (`reshape`, `restart`). Anything already said goes under Earlier vows, so totals never fall by accident. `node tests/vow.cjs <address> <folder with node_modules>` checks this, the resets, and moving between browsers by code or file (`makeCode`, `readCode`, `combine`).
- `voice.js` holds the person's own recording: one per practice, kept in IndexedDB under `voice:<practice>`, never uploaded, with a time mark for each line so Read along can follow it. Saved files carry it; the short code does not. `node tests/voice.cjs <address> <folder with node_modules>` checks it with Chrome's pretend microphone.
- The raised look is the "Depth" part of `app.css`. Everything that leans returns to where it began, and stays still under reduced motion. Never put a transform on a dialog: the helper sits inside open ones.
- Progress is never put in a cookie. Older cookies are read once, merged if newer, and removed.
- Every release: raise the number in `sw.js` (`VERSION` and each `?v=`) and in `index.html`.
- The service worker must not claim a page on its first visit. That is what used to cut recordings off.
- Every new control needs a `data-tip`: one line, twelve words at most. `node tests/chiku.cjs <address> <folder with node_modules>` checks this and the helper's other promises.
- The helper sits in the bottom right corner of the screen on every page and in every dialog, never inside the page.
- The helper keeps to `vratha_helper` in localStorage: settings, counts of features used and the usual hour. `choose()` takes the situation and gives at most one line; add new situations there and to the table in the test. Practice is never a score: no streaks, no guilt. It never goes into saved copies or pictures, and stays away while someone counts, listens or types.
- Gita verses come from the Gita Learner's checked text, in Annie Besant's English (1922). The Ganapati prayers follow the original Telugu sheet (`assets/manthram-telugu.webp`).

Link to a practice with `?practice=shiva`. Fonts: Rozha One, Source Sans 3 and Tiro Telugu, all under the SIL Open Font License.

Published through a Cloudflare Worker from `chandralanka-home/hosted`, not GitHub Pages. A new file must be added to the list in `hosted/build.mjs` there, or offline use will fail to install.
