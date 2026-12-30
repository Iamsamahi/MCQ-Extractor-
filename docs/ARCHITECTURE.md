# Architecture

## Runtime Flow

1. The React client collects PDF and extraction settings.
2. `server.ts` validates the request and receives the PDF through Multer.
3. `server/geminiExtractor.ts` sends the PDF to Gemini and normalizes the structured response.
4. `server/dedupe.ts` removes duplicate question blocks.
5. The client displays, edits, shuffles, saves, and exports the resulting blocks.

## Frontend

The frontend is a single-page React application. `src/App.tsx` owns the main extraction workflow and saved-paper state. Reusable UI sections live in `src/components/`, while shared types live in `src/types.ts`.

Saved papers are stored in browser `localStorage`; they are not persisted on the server.

## Backend

`server.ts` exposes the API and serves Vite middleware in development or the built `dist` directory in production.

Word exports are generated in `server/docBuilder.ts`:

- `.docx` uses the `docx` package.
- `.doc` uses a legacy HTML-based document buffer.

## Configuration

`GEMINI_API_KEY` is required for extraction and regeneration endpoints. `PORT` optionally sets the listening port, and `NODE_ENV=production` switches the server to static production mode.
