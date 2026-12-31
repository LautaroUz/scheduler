# Scheduler

A personal task scheduler that runs in the browser and installs as an app (PWA). It is plain HTML, CSS and JavaScript, with no build step, no framework and no dependencies. Your data stays on your device, and you can optionally sync it through your own Google Drive.

<p align="center">
  <img src="docs/tasks.png" alt="Tasks on desktop" width="600">
  <img src="docs/phone.png" alt="Tasks on a phone" height="316">
</p>

<details>
<summary>More screenshots</summary>

**Timeline**

<img src="docs/timeline.png" alt="Timeline" width="600">

**Goals**

<img src="docs/goals.png" alt="Goals" width="600">

**Summary**

<img src="docs/summary.png" alt="Summary" width="600">

</details>

## Features

- **Tasks**: deadlines, priority, optional start dates, repeating tasks, notes with dates and tags, and requirements (dependencies) between tasks. A task can't be started or completed while something it depends on is unfinished.
- **Timeline**: days, weeks, quarter and months views. Bars are coloured by priority, and clashing tasks are marked. Optional switches show dependency arrows, group tasks by goal, and let you drag bars to reschedule (with undo).
- **Goals**: yearly goals with progress, expandable task lists, and a quick way to add a new or existing task to a goal. Tasks show progress; a goal can be completed by hand without finishing them all, or set to complete itself once every task is done.
- **Summary**: a report for a month, a year or a custom range, with completion rates, on-time versus late versus missed, per-goal and per-priority breakdowns, and progress notes. You can print it or export it as CSV.
- **Filters and search**: filter by priority, status, goal and more, search across tasks and notes, and save combinations as presets.
- **Page outline**: a side panel (toggle with the button on the left edge or the `O` key) that works like a document index and jumps between the sections of the current tab.
- **Keyboard and screen readers**: everything can be done without a mouse. Tab moves between controls, `Delete` on a focused task or goal asks to delete it, and the grip handles reorder with the arrow keys. Toasts and the sync status are announced, dialogs are labelled, and there is a skip link.
- **Safe editing**: deleting asks first and offers undo. Dialogs warn before discarding changes.
- **Themes**: light, dark or automatic, with several accent colours.
- **Languages**: English and Spanish. The app follows your browser's language by default, and you can change it in the settings menu.
- **Backups**: export and import a JSON backup from the settings menu.

## Run it

The folder is the whole app. Serve it over HTTP:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Don't open `index.html` straight from disk with `file://`: the service worker and Google sign-in won't work.

To publish it, put the folder on any static host (GitHub Pages works). It needs HTTPS in production.

## Install it

In Chrome, Edge and similar browsers, use the install icon in the address bar or the menu's "Install app". On a phone, use "Add to Home screen".

The app works offline after the first load. Updates arrive when the service worker's cache name changes (see the development notes below).

## Phone and tablet

The app is designed to be used on a phone as an installed app.

- **Swipe a card** right to delete it and left to edit it, on both Tasks and Goals.
- **Hold a card** for about a second to start selecting several, then use the bar at the bottom to start, complete, reopen or delete them together.
- The tab bar moves to the bottom of the screen on narrow displays.

On phones the page outline opens as a full-screen menu, the header slides away while you scroll down, toasts appear at the top so they don't cover the buttons, and the layout leaves room for notches and the gesture bar.

## Sync with Google Drive

Sync is optional. Open the settings menu (the cog) and choose to connect Google. The app stores a single file, `plan-data.json`, in your Drive's hidden app-data folder, which only this app can see. Changes are merged per record by last edit, so using it on several devices is safe.

Sync stays signed in: after you connect once, the app renews its access silently each time you open it. This needs a small relay, because Google only hands out long-lived sign-in tokens to apps that can keep a secret. The relay is a stateless Cloudflare Worker (`worker/worker.js`). It stores nothing; it holds the Google client secret and encrypts the refresh token before handing it to your browser.

If you host your own copy, you need your own Google OAuth client and Worker:

1. In the Google Cloud console, create an OAuth client ID of type "Web application" and enable the Google Drive API. The only scope used is `drive.appdata`.
2. Add your site's folder URL (for example `https://yourname.github.io/scheduler/`, and `http://localhost:8000/` for testing) as an authorised redirect URI.
3. Create a Cloudflare Worker from `worker/worker.js` and set its variables: `CLIENT_ID`, `ALLOWED_ORIGINS` (your site's origin, e.g. `https://yourname.github.io`, plus `http://localhost:8000`), and the secrets `CLIENT_SECRET` and `SESSION_KEY` (`openssl rand -base64 32`). Never commit the secrets.
4. Put the client ID in `CLIENT_ID` and the Worker's address in `WORKER_URL` at the top of `js/data/sync.js`.

## Your data

Everything is kept in the browser's `localStorage`. Clearing site data removes it, so export a backup now and then or turn on sync. "Delete all data" in the settings menu wipes the local copy, and lets you also delete the Drive copy if you are connected.

The [privacy policy](privacy.html) describes what is stored and where. Changes between versions are listed in [what’s new](whatsnew.html), which is also linked from the settings menu.

## Development notes

There are no tests and nothing to build. See [CLAUDE.md](CLAUDE.md) for the architecture: scripts share one global scope and are loaded in order from `index.html`, the UI is rebuilt from template strings by `render()`, and records are soft-deleted so sync works.

When you change a shipped file, add any new file to the `FILES` list in `sw.js` and bump the `CACHE` name (`plan-vN`). The service worker serves from the cache first, so otherwise browsers keep running the old version.
