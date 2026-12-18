# Financial Intelligence Engine

An offline-first financial analysis app for reviewing company statements, ratios, peer performance, and scenarios in one place.

FIE imports CSV, TSV, and Excel workbooks in the browser. It maps source columns to financial fields, calculates key metrics, highlights potential risks, and lets you inspect how each figure was calculated.

## What it does

- Imports and maps financial statement files, with checks for missing or inconsistent values.
- Summarizes portfolio health, company performance, and risk indicators on a dashboard.
- Explores liquidity, profitability, leverage, efficiency, and growth metrics with calculation provenance.
- Compares companies and models changes to selected financial assumptions.
- Saves projects in browser storage and supports offline use as a progressive web app.
- Exports analysis as Excel, CSV, and PDF reports.

## Portfolio artifacts

The `portfolio/` folder leads with a sourced, real-company case study:

- [Lucky Cement FY2025–FY2026 Excel dashboard](portfolio/Lucky_Cement_FY2025_FY2026_Dashboard.xlsx)
- [Normalized Lucky Cement data CSV](portfolio/Lucky_Cement_FY2025_FY2026.csv)
- [Case study, methods, screenshots, and CV summary](portfolio/README.md)
- [Blank CSV template](portfolio/FIE_Actual_Data_Template.csv)

The synthetic demo is retained for reference in [`portfolio/archive/`](portfolio/archive/); its figures are illustrative and are not real company results.

## Run locally

Requires Node.js and npm.

```bash
npm install
npm run dev
```

The app opens at the local address printed by Vite. Use **Data Doctor** to import a file or keep the demo data enabled to explore the interface.

## Quality checks

```bash
npm run lint
npm test
npm run build
```

`lint` runs the TypeScript checker. The test suite covers financial calculations, empty-to-loaded tab transitions, and the browser install prompt.

## Data and privacy

Financial files are parsed and analyzed in the browser. Saved projects use IndexedDB, with a local-storage fallback. The app has no financial-data upload endpoint or analytics integration. The page loads IBM Plex Sans and JetBrains Mono from Google Fonts when online; uploaded financial data is not part of those font requests.

The production build includes a service worker and precaches the app shell and static assets for offline use. Browser storage is local to the browser profile, so export or back up important project data before clearing browser data or switching devices.

## Project map

- `src/components/tabs/` — dashboard, import, metric, risk, peer, scenario, and export screens.
- `src/utils/financial.ts` — financial metric calculations.
- `src/utils/fileParser.ts` — CSV, TSV, and spreadsheet parsing.
- `src/utils/projects.ts` — local project storage and migration.
- `src/workers/sw.ts` and `vite.config.ts` — offline caching and PWA configuration.
