# Nested Tags Tree — Frontend

React + Vite + Tailwind UI for editing **nested tag trees** and syncing them with the FastAPI backend.

## Features

- **Load saved trees** from the API and edit them in place.
- **Local-only trees**: create drafts without saving; promote to the server with **POST (create)**.
- **Recursive editor**: rename nodes, add/remove children, edit leaf `data`; structure matches the backend `Tag` schema.
- **Live export preview**: formatted JSON beside the editor (no UI-only fields such as internal node ids).
- **Export JSON file**: download the current tree as a `.json` file for backups or sharing.
- **Refresh** to reload trees from the server while keeping any local drafts you already opened.
- **Configurable API URL** via `VITE_API_URL` for local, staging, or production backends.

## Requirements

- Node.js 18+ (recommended for Vite 5).

## Configuration

Copy `.env.example` to `.env` and point the app at your API:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Use the public URL of your deployed backend when not running locally. Restart the dev server after changing `.env`.

## How to run (local)

From this directory (`frontend/`):

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`). Ensure the backend is running and PostgreSQL is available if you use API features.

## Production build

```bash
npm install
npm run build
```

Static output is under `dist/`. Serve those files with any static host and set `VITE_API_URL` **at build time** to your production API URL (Vite inlines `import.meta.env` values when you build).

```bash
# example for a one-off production build
set VITE_API_URL=https://your-api.example.com && npm run build
```

On Unix:

```bash
VITE_API_URL=https://your-api.example.com npm run build
```

Preview the build locally:

```bash
npm run preview
```

## How it fits together

The UI calls `GET /trees`, `POST /trees`, and `PUT /trees/{id}` on `VITE_API_URL`. CORS must allow your frontend origin (the backend README describes current CORS behavior). For full-stack local development, run the backend first, then the frontend.
