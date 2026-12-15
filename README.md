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
- `HOOKS`: memory hooks for the 6 weak topics (v20) `[key, name, colour, hook sentence, [[fact, where]]]`. Keys: `jss`, `tor`, `bdd`, `apr`, `crs`, `p66`.

## Memory features (v20)
- **Today plan** on Home: Review, Weak-areas drill, Learn one procedure. Ticks reset each day.
- **Review** (spaced repetition): every question missed in any game goes into `S.sr` and comes back after 1, 2, 4, 7, 14 and 30 days until it is learned. The nav badge shows how many are due.
- **Weak-areas drill**: 20 questions from every part of the app, tagged to the 6 weak topics by `WEAK_RE` in `app.js` (question and answer text only).
- **Say it first**: in Review and Drill, the choices stay hidden until you say the answer out loud. Switch on Home.
- **Test me**: hides the steps of a procedure, or the facts of a memory hook, to recall them one by one.
- **Memory hooks** page with a strength bar per topic (green strong, amber shaky, grey not drilled).
- **No "which paragraph" questions** (M.A.xxx, 145.A.xxx, CAMO.A.xxx) in drills, review, Mock Board or Question Bank quiz (`PARA_RE` in `app.js`), as Bryan asked on 15 Dec. The Key Paragraphs game is off the Home screen. References still show under each answer.

## Saved progress (localStorage key `pt1`)
Old fields are kept as they are: `p` (stars per procedure), `xp`, `streak`, `day`, `best`, `bm` and `bs` (Question Bank missed and seen).
v20 adds: `sr` (question id to `[box, due day, times wrong, times seen]`), `say` (true or false), `td` (today plan ticks), `mig20` (the old Question Bank Missed list was copied into Review once).

## How to release a change
1. Edit `src/data.js` (or `src/app.js`).
2. Run `python3 src/build.py`.
3. Bump `VERSION` in `sw.js` (for example `pt-v20` to `pt-v21`).
4. Check: no JavaScript errors (`node --check` on the script), no m-dashes anywhere, every quiz question has 4 different options.
5. Commit and push to `main`. GitHub Pages updates in about 1 minute.

## Content rules
- Simple English. Never use m-dashes.
- Every fact has a reference (example: "CAP 1.1.3.3.4", "M10 p.17").
- Newest document wins. Qatar Airways no longer uses TRAX.
- No Category A content. Keep hazard/risk questions few.
- Mock Board = 24 questions, 50% regulation and 50% procedure, pass mark 75%.
- No "which paragraph" questions (paragraph numbers are not asked at the board).
