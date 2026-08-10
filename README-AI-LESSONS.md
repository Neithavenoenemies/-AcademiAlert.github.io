# AcademiAlert V1 → AI Learning Upgrade

This upgrade keeps the original Dashboard, Mnemonics, Streak, Notes and Schedule features and adds `lessons.html`.

## What is included

- Upload/drop `.pptx`, `.txt`, `.md` files in the browser.
- PPTX slide text extraction using JSZip.
- Lesson persistence with localStorage.
- Study Guide
- Teach Me
- Audio Lesson script + browser read-aloud preview
- AI Tutor-style source-grounded demo chat
- Quiz Me
- Flashcards
- Mind Map
- Presentation mode
- Delete/import lessons
- Responsive/mobile UI

## Important: real AI

The project is intentionally safe to run as a static website. It does **not** put an AI API key in browser JavaScript.

For a production AI tutor, add a small server endpoint such as:

POST /api/lesson-chat
{
  "question": "...",
  "lessonText": "..."
}

The server should keep the provider API key in an environment variable and return the model answer.

The current lesson page works without that server using a local/source-grounded demo, so you can present and test the UI immediately.

## PPTX

PPTX text extraction is implemented client-side. A browser connection is needed to load JSZip from the CDN. If you want fully offline use, download JSZip and place the local copy in `assets/vendor/`.

## Audio

The existing `assets/audio/` structure remains intact for real MP3 mnemonic recordings.
