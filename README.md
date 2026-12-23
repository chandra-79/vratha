# Vratha

A naam jaap counter and vow tracker: https://vratha.chandralanka.com. Plain HTML, CSS and JavaScript, no build step, no account, no outside requests.

Run it: `python3 -m http.server 8765 --bind 127.0.0.1`, then open http://127.0.0.1:8765.

| File | What it holds |
|---|---|
| `index.html`, `app.css`, `app.js` | the page, its look, and counting, days, recordings and dialogs |
| `practices.js` | the twelve practices and the rules for saved progress |
| `custom-practices.js` | a person's own mantras, with files kept in IndexedDB |
| `art.js` | the picture and colours of each practice, drawn by code |
| `mantras.js`, `verses.js` | made by `tools/build-content.mjs`; do not edit by hand |
| `sw.js` | offline use |

## Rules to keep

- Saved progress stays readable. Ganapati is under `ganapatiVratha_v2`, the others under `vratha_practice_<id>_v1`. `marks` holds chants up to the goal, `extra` the ones after it. Records with no `config` mean 21 chants, 48 days and a daily temple visit.
- Progress is never put in a cookie. Older cookies are read once, merged if newer, and removed.
- Every release: raise the number in `sw.js` (`VERSION` and each `?v=`) and in `index.html`.
- The service worker must not claim a page on its first visit. That is what used to cut recordings off.
- Gita verses come from the Gita Learner's checked text, in Annie Besant's English (1922). The Ganapati prayers follow the original Telugu sheet (`assets/manthram-telugu.webp`).

Link to a practice with `?practice=shiva`. Fonts: Rozha One, Source Sans 3 and Tiro Telugu, all under the SIL Open Font License.

Published through a Cloudflare Worker from `chandralanka-home/hosted`, not GitHub Pages.
