# NEIP frontend

Public dashboard and admin upload page for the Nigeria Energy Intelligence Platform prototype. Built with Next.js 14 (App Router), TypeScript, React-Leaflet and Recharts.

> All data shown is synthetic. A "Demo data — not official statistics" banner appears on every page.

## Requirements

- Node.js 20 or newer
- The backend API running and its database seeded
- Internet access in the browser: map tiles load from OpenStreetMap and fonts from Google Fonts

## Setup

```bash
cp .env.local.example .env.local
npm install
npm run dev          # http://localhost:3000
```

## Environment variables

| Variable              | Default                 | Notes                                                |
| --------------------- | ----------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL of the backend API, with no trailing slash. |

`NEXT_PUBLIC_` values are built into the JavaScript that is sent to browsers, so never put a secret in one. Restart `npm run dev` after changing `.env.local`, and rebuild for production. The backend's `FRONTEND_ORIGIN` must match the address you open this app on, or the browser will block the API calls (CORS).

## Scripts

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Development server with hot reload                  |
| `npm run build`     | Production build                                    |
| `npm start`         | Serves the production build (run `build` first)     |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files |

## Pages

### `/` Dashboard

- **Summary strip:** access weighted by population (the population is invented), the simple average across states, the highest and lowest states, and the total mini-grid sites.
- **Controls:** a reporting-year selector, an indicator selector (electricity access, grid reliability, clean cooking, average tariff), and a toggle for the demo-project layer.
- **Map:** one circle per state, coloured by the chosen indicator and sized by population. Click a circle to add it to or remove it from the comparison, and to open a popup with all indicators.
- **Ranking chart:** every state ranked by the chosen indicator. Click a bar to select a state. Selected bars are outlined.
- **Comparison chart:** grouped bars (access, grid reliability, clean cooking) for the selected states, up to 8. It starts with Lagos, Kano, Rivers and Borno selected. Your selection is kept when you change the year.
- **Table:** all states, with name search and sortable columns. It includes each row's data status.
- **About this data:** caveats taken from the data dictionary supplied with the dataset.

### `/admin` Dataset upload

- Enter the admin token (the same value as `ADMIN_TOKEN` in the backend `.env`), choose an `.xlsx` or `.csv` file, and upload.
- The backend validates the whole file. If anything fails, nothing is imported, and you see a table of the problems (sheet, row, field, message). On success you see how many rows were imported per sheet.
- "Show upload history" lists the 25 most recent uploads.
- The token is kept in `sessionStorage`, so it lasts for the browser tab only. The page itself is public. Only the API requests are protected.

## Project layout

```
app/
  layout.tsx        page shell: header, demo-data banner, footer, fonts
  page.tsx          dashboard (client component)
  admin/page.tsx    upload page (client component)
  globals.css       all styles, using CSS variables
components/
  StateMap.tsx      Leaflet map (loaded client-side only)
  RankingChart.tsx  ranked horizontal bar chart
  CompareChart.tsx  grouped bar chart for selected states
lib/
  api.ts            fetch helpers; reads NEXT_PUBLIC_API_URL
  metrics.ts        indicator definitions, colour scale, number formatting
  types.ts          TypeScript types for the API responses
```

## How data flows

The dashboard loads these backend endpoints in the browser:

| Endpoint                    | Used for                                               |
| --------------------------- | ------------------------------------------------------ |
| `GET /api/years`            | Year selector (the newest year is selected by default) |
| `GET /api/indicators?year=` | Map, charts and table                                  |
| `GET /api/summary?year=`    | Summary strip and the data-status note                 |
| `GET /api/projects.geojson` | Demo-project layer on the map                          |

The admin page calls `POST /api/admin/upload` and `GET /api/admin/uploads`.

The map component is imported with `ssr: false`, because Leaflet needs the browser's `window` object.

## Styling and accessibility

- Mobile-friendly CSS: the layout stacks below 900px and tightens below 480px. Tables scroll sideways inside their own container.
- Light theme only. Colours are CSS variables in `globals.css`.
- Includes a skip link, visible focus outlines, labelled form controls, `aria-sort` on sortable columns, and text alternatives for the map and charts. Chart and table colour is never the only way to read a value, because values appear in tooltips, popups and the table.
- Inputs and buttons are at least 44px tall. The table's sort headers and state-name links are smaller (32px).

## Known limitations

- **Not run end to end.** The frontend has not been opened in a browser or type-checked. Run `npm run typecheck` first and fix anything it reports.
- **No automated frontend tests.** Only the backend validation has tests.
- **No range or project filters.** There is an indicator selector, a year selector and a name search, but no filtering by value range or by project type and status.
- **Points, not boundaries.** The dataset has one reference point per state, so the map shows circles instead of shaded areas.
- **No real login.** The admin token is typed into the page and held in `sessionStorage`, so any script-injection bug on the page could expose it. Replace it with proper sessions before real use.
- **Needs the internet** for map tiles and fonts. Without a connection the map shows circles on a blank background.
- **Loose typing in one place:** `api()` returns the response body as `any` by default, because error and success responses differ.
- Scroll-wheel zoom on the map is turned off so the page can still scroll. Use the zoom buttons or pinch.