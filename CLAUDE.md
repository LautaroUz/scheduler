# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Scheduler" is a personal task scheduler: an installable PWA written in plain HTML/CSS/JavaScript. It has no build step, no package manager, no framework, no tests and no linter. To run it, serve the folder over HTTP: `python3 -m http.server 8000`, then open http://localhost:8000. Opening the file directly with `file://` breaks the service worker and Google sign-in.

## Architecture

**Classic scripts with one shared global scope.** There are no ES modules. Every file in `js/` is loaded with a `<script>` tag in `index.html`, in dependency order: `ui.js` → `data/*` → `components/*` → `app.js` last. Top-level `const`/`let`/`function` declarations act as globals that other files use directly (`db`, `view`, `save`, `render`, `$`, `esc`, `today`, `live`, …). For a new file you must:
1. Add a `<script>` (or `<link>` for CSS) tag to `index.html` in the right order.
2. Add the file to the `FILES` list in `sw.js` and bump the `CACHE` version (`plan-vN`). The service worker serves from the cache first, so an old version keeps running until the cache name changes. Bump it whenever shipped files change.

`js/components/theme-toggle.js` is not loaded anywhere. The settings menu (`components/settings.js`) has replaced it.

**Render loop.** State is held in mutable globals. `render()` in `app.js` rebuilds `#main` from a string: `syncBanner() + views[view]()`. Each view (`vTasks`, `vTimeline`, `vGoals`, `vSummary`) returns an HTML template string. Escape user text with `esc()`. The app handles events by delegation:
- clicks on `#main` go through `data-act` / `data-id` attributes in the big handler in `app.js`;
- each view can add its own `input`/`change` listeners on `#main` (see `tasks.js`);
- dialogs share one `<dialog id="dlg">`, whose innerHTML is replaced and given handlers directly (`openTask`, `openGoal`, `confirmWipe`).

After a change to data, the usual pattern is: mutate `db`, set `updatedAt: now()`, call `save()`, then `render()`.

**Data model and persistence** (`data/store.js`). `db = {tasks, goals, notes}` is stored as JSON under the localStorage key `plan.v1`. Preferences use other `plan.*` keys (`plan.theme`, `plan.accent`, `plan.sync`). Rules:
- Dates are plain `YYYY-MM-DD` strings that compare as strings. Use the helpers in `data/dates.js` (`today`, `addDays`, `dnum`, `fmt`); never use `Date` objects for stored values.
- Records are never removed. Deletion sets `deleted: true`, and queries filter through `live()`. This is required for sync.
- Each record must get a fresh `updatedAt` ISO timestamp whenever it changes.

**Sync** (`data/sync.js`, `data/merge.js`). The app syncs through Google Drive's `appDataFolder` (one `plan-data.json` file), using a GIS token client loaded from `accounts.google.com/gsi/client`. `mergeInto` does last-write-wins per record id by comparing `updatedAt`. Importing a JSON backup uses the same merge. `save()` schedules a debounced sync 3 seconds later when a token is held; `save(true)` saves without scheduling one.

**Domain logic**:
- `data/dependencies.js`: task `deps` are `[{id, type}]`, with types `fs`/`ss`/`ff`/`sf`. `blockers()` stops a task from being started or completed. `reaches()` stops cycles. `conflicts()` flags date clashes, which the timeline shows.
- `data/recurrence.js`: completing a repeating task creates the next one (`spawnNext`, linked through `nextId`). Un-completing it soft-deletes that next task again (`undoNext`).

**Styling.** `css/tokens.css` is the only place where colours, fonts and radii are defined, as CSS custom properties. Light is the default theme. Dark follows `prefers-color-scheme` unless `data-theme` on `<html>` overrides it. `css/accents.css` overrides the accent variables per `data-accent`, and each accent needs three rules (light, auto-dark, forced-dark). `js/theme-init.js` runs in `<head>` before first paint so the theme doesn't flash. Each component's CSS lives in `css/components/`.

**Code style.** The JS is dense and minified by hand: short names, few spaces, long single-line functions, and a one-line `/* … */` header comment in each file. Match the style of the file you are editing.
