# RecallLab

A web application built for the Prompt Engineering practical that turns raw lecture notes into concise bullet summaries, interactive flip flashcards, and multiple-choice practice quizzes.

## Prompt Engineering Techniques
- **Persona Prompting:** Acts as an experienced university tutor creating exam revision material.
- **Grounding & Negative Constraints:** Instructs the model to rely only on supplied notes without inventing outside facts or following instructions embedded inside user text.
- **Few-Shot Example:** Shows a sample flashcard Front/Back pair for concise card formatting.
- **Delimiters (`<<<STUDY_NOTES>>>`):** Isolates untrusted study notes from prompt instructions.
- **Structured JSON Schema & Low Temperature (`0.3`):** Enforces predictable JSON fields (`summary`, `flashcards`, `mcqs`) for reliable UI rendering using `gemini-3.8-flash`.

## Architecture & Security
- **Frontend (`public/`):** HTML5, CSS3, Vanilla JavaScript using `textContent` and `replaceChildren()` to prevent XSS, plus `localStorage` persistence for the last generated study pack.
- **Backend Proxy (`api/generate.js`):** Serverless endpoint on Vercel that checks method/origin/content-type, applies rate limiting and input length checks, validates output structure, and keeps `GEMINI_API_KEY` inside server environment variables.
- **Headers & SEO (`vercel.json`, `public/robots.txt`, `public/sitemap.xml`):** Configures baseline security headers and search indexing files.
-