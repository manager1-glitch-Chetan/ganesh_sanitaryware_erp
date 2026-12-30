# Ganesh Sanitaryware

React, TypeScript, Vite and Tailwind project based on the supplied HTML app.

## Run

Install Node.js 20.19+ or 22.12+ and run these commands from this folder.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite.

For responsive UI smoke tests, install Microsoft Edge or set `BROWSER_PATH` to a Chromium executable, then run `npm run test:ui`. The test uses isolated browser storage and creates a sample lead locally. It checks navigation and horizontal page overflow at phone, tablet and desktop widths.

For a production build and preview, run

```powershell
npm run build
npm run preview
```

The production build includes a web app manifest and a service worker for offline use after the first successful load. Serve it over HTTPS or localhost.

## Project structure

- `src/Login.tsx` and `src/AppShell.tsx` contain the React interface.
- `src/main.tsx` connects React to the existing business modules.
- `src/original.css` retains the original visual styles, with shared layout rules using Tailwind.
- `public/legacy/app.js` retains the original business logic and page templates. React mounts the generated page content and the existing page initialization hooks bind its controls.
- `public/legacy` also contains the bundled report, spreadsheet and attendance assets.

This is a staged migration. The individual business forms, tables and reports still use the original JavaScript templates and DOM handlers. They have not all been rewritten as independent TSX components.

## Existing data

The original application stores its data in browser storage. A different browser origin has separate storage. Use the original app's backup and restore features to transfer existing records where supported.

The extraction script in `tools/extract.py` can regenerate the bundled source from the supplied HTML. Running it overwrites the generated CSS and legacy files.
