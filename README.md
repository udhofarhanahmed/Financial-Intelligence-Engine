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

## Related financial analysis

The Lucky Cement FY2025–FY2026 Excel case study is maintained in its own repository, separate from this web application. It includes the dashboard, normalized CSV, screenshots, source notes, and reconciliation checks:

- [Lucky Cement Financial Analysis](https://github.com/udhofarhanahmed/Lucky-Cement-Financial-Analysis)
- [Download its normalized CSV](https://github.com/udhofarhanahmed/Lucky-Cement-Financial-Analysis/blob/main/Lucky_Cement_FY2025_FY2026.csv) to try the FIE import flow.

Use the [blank CSV template](templates/FIE_Actual_Data_Template.csv) to prepare other company data. The archived synthetic workbook is retained under `archive/` and is not a real-company analysis.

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
