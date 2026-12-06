# Agent Instructions

## Project overview
Bucks2Bar is a static web app for entering monthly income and expenses (Jan–Dec) and viewing them as a bar chart.
- `index.html` – markup, with a **Data** tab (inputs, file upload) and a **Chart** tab.
- `script.js` – all app logic (inputs, totals, chart, file import).
- `main.py` – standalone Python utility that generates random monthly finance data and writes `finances.csv`. It uses only the standard library and is not part of the web app.

## Constraints
- The web app must consist of **only one `index.html` and one `script.js`**. Do not add other HTML, JS or CSS files, or a build step.
- Third-party libraries are loaded from a CDN with pinned versions (Bootstrap, Chart.js, SheetJS, PDF.js). Do not add npm dependencies.
- `main.py` must use only Python's standard library.

## UI rules
- **All buttons must have a pink background color.** This applies to every button added or modified, including future ones.
- All currency values are in **USD** and formatted with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`.
- Keep the UI accessible: label inputs (`aria-label`), and keep tab markup compatible with Bootstrap's tab component.

## Coding conventions
- Plain modern JavaScript (no frameworks, no TypeScript). Keep code simple and readable.
- Only comment code that needs clarification.
- Keep changes small and focused; do not refactor unrelated code.

## Validation
- There is no automated test suite. After changes, open `index.html` in a browser and verify:
  - entering data updates the totals and the chart;
  - CSV, Excel and PDF uploads fill in the Data tab;
  - there are no console errors.
- For `main.py`, run `python main.py` and check the table output and `finances.csv`.
