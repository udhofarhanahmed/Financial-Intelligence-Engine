# Lucky Cement Financial Analysis Dashboard

A source-backed financial analysis case study covering Lucky Cement's FY2025 and FY2026 standalone and consolidated results. I used the supplied annual report and consolidated statement scan to build a traceable Excel model, interactive dashboard, normalized import file, and reconciliation checks.

## Featured result

For FY2026, Lucky Cement Group reported **PKR 516.4bn revenue**, up **13.7% year over year**, and **PKR 96.5bn profit after taxation**. Modeled free cash flow was **PKR 33.5bn**, calculated as operating cash flow less capital expenditure.

The consolidated group includes Lucky Cement Limited (standalone). The two reporting scopes are shown separately and must not be added together.

## Deliverables

- [Lucky Cement FY2025–FY2026 Excel dashboard](Lucky_Cement_FY2025_FY2026_Dashboard.xlsx) — interactive scope and year selectors, KPI cards, trend charts, source data, calculation model, checks, methods, and source notes.
- [Normalized financial data CSV](Lucky_Cement_FY2025_FY2026.csv) — four company-scope and year records in the Financial Intelligence Engine import format.
- [Blank CSV template](FIE_Actual_Data_Template.csv) — a starting point for adding another company or reporting period.
- [Archived synthetic demo](archive/FIE_Financial_Intelligence_Dashboard_Demo.xlsx) — illustrative data only; retained for reference and clearly separated from the real-company case study.

## Dashboard previews

### Consolidated — FY2026

![Lucky Cement consolidated FY2026 dashboard](screenshots/dashboard-consolidated.png)

### Standalone — FY2026

![Lucky Cement standalone FY2026 dashboard](screenshots/dashboard-standalone.png)

### Source and model checks

![Lucky Cement audit checks showing zero differences and OK status](screenshots/dashboard-check.png)

## Method and review

I mapped the audited income statement, balance sheet, and cash flow statement into a consistent company-year dataset. Source amounts are in PKR thousands; dashboard amount cards are in PKR billions. The workbook separates source inputs, derived calculations, dashboard outputs, definitions, and review checks.

- **Profitability:** gross margin, net margin, and a clearly labeled EBIT proxy.
- **Liquidity:** current and quick ratios.
- **Leverage:** interest-bearing debt, debt to equity, and net debt.
- **Cash flow:** operating cash flow, capital expenditure, and free cash flow.
- **Quality controls:** unique company-year keys; balance-sheet, debt-build, and EBIT-proxy reconciliations.

### Interpretation notes

- Cash is balance-sheet cash and bank balances. Short-term investments are excluded: they were PKR 80.1bn in FY2025 and PKR 173.1bn in FY2026. Net debt is therefore debt less cash and bank balances; it does not net off those investments.
- EBIT is not presented as a separately reported line in this model. The proxy is **profit before taxation and levy + finance costs − joint venture and associate profit**. It retains other income and expenses included in profit before tax. Standalone other income includes subsidiary dividends.
- Consolidated net income and equity include non-controlling interests. Consolidated debt includes lease liabilities.
- Free cash flow is a modeled measure, defined here as operating cash flow less capital expenditure.

### Source documents

- `AR_2026_de6f00127f.pdf` — audited FY2026 annual report with FY2025 comparatives; standalone statements on PDF pages 236, 237, and 239; consolidated statements on pages 288, 289, and 291.
- `280930.pdf` — scanned consolidated statements used as an independent cross-check on PDF pages 3, 4, and 7.

The workbook records these page references beside the source rows. Four company-year records have unique keys. All four balance sheets balance, and the debt-build and EBIT-proxy differences are zero.

## Skills demonstrated

Financial statement analysis, financial data normalization, source lineage, Excel modeling, KPI design, liquidity and leverage analysis, cash-flow analysis, reconciliation controls, dashboard design, and concise financial communication.

## CV-ready summary

> Built a source-backed Lucky Cement financial dashboard for FY2025–FY2026 standalone and consolidated results. Standardized audited statements, modeled profitability, liquidity, leverage, and cash-flow KPIs, and documented source lineage with balance-sheet, debt-build, and EBIT-proxy reconciliation checks in Excel.

## My contribution

I worked from the supplied reports, defined how the reporting scopes and key financial lines should be treated, reviewed the KPI interpretation notes, and used the selectors and checks to examine the results. The workbook keeps each calculation visible so I can trace a dashboard value back to its source statement.
