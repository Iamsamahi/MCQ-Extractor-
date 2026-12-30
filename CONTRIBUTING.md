# Contributing

## Before You Start

- Keep changes small and focused.
- Follow the existing TypeScript, React, and Express patterns.
- Do not commit API keys or generated build output.

## Development

```bash
npm install
cp .env.example .env
npm run dev
```

Before submitting a change, run:

```bash
npm run lint
npm run build
```

## Repository Guidelines

- Put shared application types in `src/types.ts`.
- Keep Gemini prompts and extraction normalization in `server/geminiExtractor.ts`.
- Keep document formatting in `server/docBuilder.ts`.
- Use the existing Bengali UI language for user-facing messages unless the change is specifically for documentation or developer tooling.
- Test PDF upload, extraction, question editing, and Word export paths that may be affected by a change.
