# Board Trainer (Procedure Trainer)

Study app for Bryan's Qatar Airways B1 Limited Cabin authorisation board (procedure part, 23 Dec 2026).
Live site: https://bryanvalledor.github.io/Board-Trainer/

## Files
| File | What it is |
|---|---|
| `index.html` | The built app (GitHub Pages serves this). Do not edit by hand; build it from `src/`. |
| `sw.js` | Service worker (offline). Bump `VERSION` (`pt-vN`) on every release so phones update. |
| `manifest.webmanifest`, `icon-*.png` | Install-to-home-screen files. |
| `src/head.html` | CSS, header and navigation (opens the `<script>` tag). |
| `src/data.js` | All study content (see below). Most changes happen here. |
| `src/app.js` | Views, games and quiz logic. |
| `src/build.py` | Joins `head.html + data.js + app.js` into `index.html`. |

## Data in `src/data.js`
- `PROCS`: 24 procedures `{id, cat, t, ref, trig, steps[[text, who, form]], forms, traps, trick, board, dec}`
- `BOARD`: the 20 board documents (QTR/DOC/201 Appendix V), `BOARD_DATE`
- `REGS`: regulations `[part, group, where, what, who for, trick, official title, M10 page]`
- `PARAS`: key paragraphs `[para, title, meaning]`
- `WHERE`: where to find `[topic, reference, group]`
- `MANUALS`: MOE, CAME, CAP, TPM, LSM, RAC, MTOE (parts, key sections, supplements), `SUP_COMMON`
- `DEFS`: "What is...?" `[term, meaning, where]`
- `LEG`: Module 10 legislation facts `[question, answer, [3 wrong answers], where]`
- `PASTQ`: real board questions `[group, question, model answer, where, verified 1/0]`
- `BANK_TOPICS`: Question Bank topics `[key, name, colour]`
- `BANKQ`: Question Bank (moved from the old Board Quiz app in v19) `[topic, question, answer, [3+ wrong answers], where, note, checked 1/0]`. `checked 0` means the reference is topic level only and shows "page not checked".

## How to release a change
1. Edit `src/data.js` (or `src/app.js`).
2. Run `python3 src/build.py`.
3. Bump `VERSION` in `sw.js` (for example `pt-v17` to `pt-v18`).
4. Check: no JavaScript errors (`node --check` on the script), no m-dashes anywhere, every quiz question has 4 different options.
5. Commit and push to `main`. GitHub Pages updates in about 1 minute.

## Content rules
- Simple English. Never use m-dashes.
- Every fact has a reference (example: "CAP 1.1.3.3.4", "M10 p.17").
- Newest document wins. Qatar Airways no longer uses TRAX.
- No Category A content. Keep hazard/risk questions few.
- Mock Board = 24 questions, 50% regulation and 50% procedure, pass mark 75%.
