# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Scheduler" is a personal task scheduler: an installable PWA written in plain HTML/CSS/JavaScript. It has no build step, no package manager, no framework, no tests and no linter. To run it, serve the folder over HTTP: `python3 -m http.server 8000`, then open http://localhost:8000. Opening the file directly with `file://` breaks the service worker and Google sign-in.

## Architecture

**Classic scripts with one shared global scope.** There are no ES modules. Every file in `js/` is loaded with a `<script>` tag in `index.html`, in dependency order: `ui.js` → `data/*` → `components/*` → `app.js` last. Top-level `const`/`let`/`function` declarations act as globals that other files use directly (`db`, `view`, `save`, `render`, `$`, `esc`, `today`, `live`, …). For a new file you must:
1. Add a `<script>` (or `<link>` for CSS) tag to `index.html` in the right order.
2. Add the file to the `FILES` list in `sw.js` and bump the `CACHE` version (`plan-vN`). The service worker serves from the cache first, so an old version keeps running until the cache name changes. Bump it whenever shipped files change.

**Render loop.** State is held in mutable globals. `render()` in `app.js` rebuilds `#main` from a string: `views[view]()`, then calls `tlRestore()` (Timeline) and `selUpdate()` (selection bar). Each view (`vTasks`, `vTimeline`, `vGoals`, `vSummary`) returns an HTML template string. Escape user text with `esc()`. The app handles events by delegation:
- clicks on `#main` go through `data-act` / `data-id` attributes in the big handler in `app.js`;
- each view can add its own `input`/`change`/pointer listeners (see `tasks.js`, `swipe.js`, `select.js`, `timeline.js`);
- dialogs share one `<dialog id="dlg">`, whose innerHTML is replaced and given handlers directly (`openTask`, `openGoal`, `openAddToGoal`, `openTaskInfo`, `askDelete`, `confirmWipe`).

After a change to data, the usual pattern is: mutate `db`, set `updatedAt: now()`, call `save()`, then `render()`. Destructive actions go through `askDelete` (confirm, then an undo toast via `toast(msg, undo)` in `ui.js`). Never use `alert()`: use `toast()`. Slow actions the user starts (manual sync, deleting Drive data, connecting, updating) wrap themselves in `const end=busy(tx('…'))` … `end()` from `ui.js`, which shows a loading pop-up after 250 ms; `busyPause()` hides it while a conflict dialog needs the user. Background syncs never use it.

**Cross-cutting UI pieces** (read these before touching a view):
- **Collapsible sections.** `secState`, `secOpen(n)` and `secHead(key,label,count,cls)` in `tasks.js` drive the Tasks groups and every Summary section (keys `s:*`). Everything except `s:summary` starts collapsed, and "Recently done" opens only while a filter or search is active. Toggling goes through `holdScroll(fn)` in `app.js`, which keeps the page height and then animates the shrink so the page doesn't jump.
- **Filters** (`tasks.js`): the `filt` state (Sets plus `due`/`from`/`to`/`rep`/`nts`/`hasReq`/`reqBy`), `passes()`, `fCount()`, `filterMenu()`. Presets live in the `presets` pref (per device, not synced). Tasks and Timeline share the same filters.
- **Swipe** (`swipe.js`): task and goal cards sit inside a `.swipe` wrapper; drag right = delete, drag left = edit (`swipeActs(id,'Task'|'Goal')`).
- **Multi-select** (`select.js`): hold a card for 1 s. State is `sel={kind,ids}`, with a bottom bar `#selbar` for bulk Start / Mark done / Mark open / Delete.
- **Dialogs** (`ui.js`): `closeDlg()` plus a `dlgDirty` guard (Esc, click-outside and Cancel ask "Discard your changes?" when something changed). `dlgForm(title,body,foot)` builds the standard layout: a scrolling `.dlg-body` with a fixed `.btns` footer. The task dialog's Notes and Requirements boxes use `dsecHead`/`wireBox`/`sortable` (drag-reorder through document-level pointer listeners), and their edits are only written on Save.
- **Page outline** (`outline.js`): an edge button plus a side card listing the current tab's sections (Tasks groups, Goals years and goals, Summary sections; none on Timeline). It is built by scanning `#main` after every render through a `MutationObserver`, so views get an entry just by rendering an `h2.sec` (or a `.gwrap` card on Goals). It also has Expand/Collapse all and the `O` shortcut, and `main` only shifts when there is not enough free space beside the panel.
- **Hover hints**: any element with `data-hint` shows a label after 1 s (`ui.js`).
- **Timeline** (`timeline.js`): renders three windows side by side in a horizontally scrolling box and re-centres near the ends. Modes are days/weeks/quarter/months. Optional switches (prefs `tl.deps`, `tl.group`, `tl.edit`) show dependency arrows, group by goal, and let you drag bars to reschedule (with an undo toast).

**Updates and toasts.** The service worker does not `skipWaiting` by itself: `app.js` detects a waiting worker and shows a toast with an Update button (`toast(msg,undo,label,ms)`), and the settings menu has Update now / Check for updates (`applyUpdate`, `checkUpdate`). A cache bump in `sw.js` is what triggers it. On phones toasts sit at the top so they never cover the floating buttons or tab bar; `toast-test.html` is a local, git-ignored playground for their look (it may not exist on a fresh clone).

**Languages** (`js/i18n.js`, `js/lang/<code>.js`). All visible text goes through `tx('English text', ...args)`, which looks the English string up in the dictionary `D[lang]` and fills `{0}`, `{1}`…; a missing entry just shows the English. The function is called `tx` because `t` is the usual name of a task variable all over the code, so a global `t` would be shadowed. `lang` comes from the `plan.lang` pref, else the browser language, else English; the picker is `openLanguage()` in `settings.js` (select, then confirm, then reload). Static text in `index.html` uses `data-tx` / `data-tx-aria`. Dates use `toLocaleDateString(lang, …)`. To add a language: create `js/lang/xx.js` (`D.xx={…}`), add it to `LANGS`, and add a `<script>` tag in `index.html` plus an entry in the `sw.js` `FILES` list. When you add text, wrap it in `tx()` and add the Spanish entry in `js/lang/es.js`. Keep state keys such as the `secState` names in English, and translate only when rendering.

**Data model and persistence** (`data/store.js`). `db = {tasks, goals, notes}` is stored as JSON under the localStorage key `plan.v1`. Preferences use other `plan.*` keys through `pref(k,default)` / `setPref(k,v)` in `settings.js` (`plan.theme`, `plan.accent`, `plan.sync`, `plan.tl.mode`, `plan.outline`, `plan.presets`, …). Rules:
- Dates are plain `YYYY-MM-DD` strings that compare as strings. Use the helpers in `data/dates.js` (`today`, `addDays`, `dnum`, `fmt`); never use `Date` objects for stored values.
- Records are never removed. Deletion sets `deleted: true`, and queries filter through `live()`. This is required for sync.
- Each record must get a fresh `updatedAt` ISO timestamp whenever it changes.
- Notes may carry a `pos` for manual order (`notesOf` sorts by `pos` when both have it, else newest first). Goals may carry a `done` flag: `goalDone(g)` is true when the flag is set or all its tasks are done.

**Sync** (`data/sync.js`, `data/merge.js`). The app syncs through Google Drive's `appDataFolder` (one `plan-data.json` file), through the OAuth code flow with PKCE: `login()` redirects the page to Google, `finishLogin()` (called by `startSync()` at start-up) sends the returned code to the Cloudflare Worker in `worker/worker.js`, which holds the client secret and gives back an access token plus an encrypted refresh-token "session" kept in `plan.session`. Later visits call the Worker's `/refresh`, so sync starts silently with no popup. `WORKER_URL` and `CLIENT_ID` are at the top of `sync.js`; the redirect URI is the app's own folder URL and must be registered in Google Cloud. `mergeInto` does last-write-wins per record id by comparing `updatedAt`. Importing a JSON backup uses the same merge. Before merging, `syncConflicts()` (`components/conflicts.js`) finds records edited on this device and elsewhere since `plan.lastsync`; `askConflicts()` then lets the user pick a version per item, and "Decide later" pauses automatic syncs until a manual one. The settings menu shows the sync status line (`setSync(msg,kind)`). `save()` schedules a debounced sync 3 seconds later when a session is held; `save(true)` saves without scheduling one.

**Domain logic**:
- `data/dependencies.js`: task `deps` are `[{id, type}]`, with types `fs`/`ss`/`ff`/`sf`. `blockers()` stops a task from being started or completed. `reaches()` stops cycles. `conflicts()` flags date clashes, which the timeline shows.
- `data/recurrence.js`: completing a repeating task creates the next one (`spawnNext`, linked through `nextId`). Un-completing it soft-deletes that next task again (`undoNext`).

**Styling.** `css/tokens.css` is the only place where colours, fonts and radii are defined, as CSS custom properties. Light is the default theme. Dark follows `prefers-color-scheme` unless `data-theme` on `<html>` overrides it. `css/accents.css` overrides the accent variables per `data-accent`, and each accent needs three rules (light, auto-dark, forced-dark). `js/theme-init.js` runs in `<head>` before first paint so the theme doesn't flash. Each component's CSS lives in `css/components/`. `css/safe-area.css` loads last and pads fixed elements for notches and the gesture bar (the page uses `viewport-fit=cover`), so new fixed-position elements near an edge need a rule there. Priority colours are `--prio-normal` / `--prio-low` with `--danger` for high.

**Code style.** The JS is dense and minified by hand: short names, few spaces, long single-line functions, and a one-line `/* … */` header comment in each file. Match the style of the file you are editing.

**Testing.** There are no automated tests. To check a change, drive headless Chrome over CDP against the served folder. Load `sample-data.json` (git-ignored, local only) into `localStorage['plan.v1']`. Kill stale Chrome and server processes first, since a leftover one serves old files. Use real mouse events for long-press and drag flows, because a programmatic `.click()` skips pointerdown.
