# PaperMind — Research Paper Analyzer

A locally runnable research-paper analysis application built with React, TypeScript, TanStack Start, and PDF.js. It extracts text from PDF papers, creates a structured paper overview, renders an interactive knowledge graph, and provides Mithra, a local paper-context assistant.

## Requirements
- Node.js 20.19+ (recommended)
- npm 10+

## Run in VS Code
1. Extract this ZIP file.
2. Open the extracted `paper-mind-graph` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open `http://127.0.0.1:5173` in your browser.

No cloud database, API key, or `.env` file is required.

## Local data
Paper records are stored in `data/papers.json`, created automatically on the first save. The `data/` folder is ignored by Git because it contains your uploaded paper text and analysis. Back up this folder if you want to keep your local records.

## Analysis mode
The default analysis and Mithra assistant run locally without an external AI provider. The analysis is extractive and rule-based: it uses detected PDF text and section headings, and it deliberately leaves unsupported metadata, metrics, datasets, and contributions blank rather than inventing them. Mithra retrieves relevant passages from the uploaded paper and identifies that it is operating in local mode.

The app may optionally query public scholarly metadata indexes for bibliographic information when an internet connection is available; if those services are unavailable, local PDF analysis still works. Citation data is not fabricated.

## PDF requirements
- PDF files only.
- Maximum upload size: 30 MB.
- Scanned image-only PDFs may need OCR before text can be extracted.

## Build
`npm run build`

## Project structure
- `src/routes/` — application routes and local chat endpoint
- `src/components/` — dashboard, graph, and Mithra interface
- `src/lib/` — PDF extraction, analysis, and local storage logic
- `public/` — static assets
- `data/` — local paper records (created at runtime)
