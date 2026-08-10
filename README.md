# AcademiAlert

A responsive, local-first student productivity website built with plain HTML, CSS, and JavaScript.

## Run
Open `index.html` in a modern browser. No server or build step is required.
(Opening `strands.html`/`reminders.html` directly via `file://` also works; if your browser blocks anything for local files, run a simple local server instead, e.g. `python3 -m http.server`.)

## Features
- Dashboard with streak tracker (daily check-in) and daily task progress
- STEM / ABM / GAS mnemonic library with a real HTML5 audio player (play/pause, loop, stop) — see `js/mnemonic-data.js` for the shared fact/mnemonic data
- **Reminders** — set alarm-style review times for a specific mnemonic. At that time, AcademiAlert sends a browser notification (if enabled) and, if a tab is open, shows a full-screen "ringing" card that loops the mnemonic audio until Stop is pressed
- Weekly schedule with add/edit events
- Notes and to-do list — each item can be marked as a **Note** or a **Task**; only Tasks count toward the dashboard's daily progress bar
- localStorage persistence, no backend required
- Responsive mobile navigation, light/dark appearance toggle
- Optional "AI Lessons" tool (`lessons.html`) for uploading a PPTX/TXT lesson and generating a study guide, quiz, flashcards, etc.

## Adding real audio
Put MP3 recordings under `assets/audio/<strand>/<subject>/<slug>.mp3`, matching the `audio` path on each card in `js/mnemonic-data.js`. Until a recording exists at that path (or if playback fails for any reason), AcademiAlert automatically falls back to the browser's built-in text-to-speech to read the mnemonic and fact aloud — so the player and the Reminders alarm always produce sound, even before you've recorded anything.

## About Reminders (important limitation)
Browser websites cannot wake themselves up or play audio while fully closed — this is a security/battery restriction in every mobile browser, not something specific to this project. The Reminders feature works while **at least one AcademiAlert tab is open** in the browser (it doesn't need to be the active tab). For a true native alarm that fires even with the browser fully closed, the site would need to be wrapped as a native app later (e.g. with Capacitor) — the current website is intentionally built so that step can be added on top without rewriting anything.
