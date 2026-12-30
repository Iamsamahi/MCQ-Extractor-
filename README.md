# MCQ Extractor

MCQ Extractor is a Bengali PDF-to-Word workspace for creating MCQ question papers. It uses Google Gemini to extract or generate questions from a source PDF, supports several MCQ formats, and exports formatted `.docx` or `.doc` papers.

## Features

- Extracts simple, multiple, and stimulus-based MCQs
- Supports curriculum and topic-focused extraction
- Removes duplicate questions while adding more results
- Includes answer keys and optional explanations
- Saves papers locally in the browser
- Shuffles questions and exports Bengali Word documents
- Supports one-column and two-column paper layouts

## Tech Stack

- React 19 and TypeScript
- Vite
- Express
- Google Gemini API (`@google/genai`)
- DOCX generation
- Tailwind CSS

## Prerequisites

- Node.js 20 or newer
- A Google Gemini API key

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

3. Add your API key to `.env`:

   ```dotenv
   GEMINI_API_KEY=your_api_key_here
   PORT=3000
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express and Vite in development mode |
| `npm run lint` | Type-check the project |
| `npm run build` | Create the production frontend build |
| `npm run preview` | Preview the Vite build |
| `npm start` | Start the configured server |

For a production deployment, run `npm run build` before `npm start`, and set `NODE_ENV=production`.

## API Overview

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Health check |
| `/api/extract` | `POST` | Extract or generate MCQs from an uploaded PDF |
| `/api/regenerate` | `POST` | Replace or regenerate one question block |
| `/api/export-docx` | `POST` | Export a paper as DOCX |
| `/api/export-doc` | `POST` | Export a paper as legacy DOC |

PDF uploads are limited to 25 MB, and extraction requests are limited to 60 questions.

## Project Structure

```text
server/             Server-side Gemini, dedupe, and document builders
src/components/     React UI components
src/utils/          Bengali numbering and MCQ helpers
src/types.ts        Shared application types
server.ts           Express server and API routes
vite.config.ts      Vite configuration
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for implementation details.

## Security

Keep API keys in environment variables or the hosting provider's secret manager. Never commit `.env` or other credential files.
