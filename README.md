# Rewind 2026 — Your Year, Unwrapped
Netlify Unwrapped Track 2 (Year in Review). Add the moments that made your 2026; they are stored in **Netlify Database** (managed Postgres via `@netlify/database`, schema in `netlify/database/migrations/`, applied on deploy). SQL aggregates compute best month, top category, average/peak energy and active months; every rewind gets a shareable code link and appears on the community wall.
## Run
`npm install` then `netlify dev` / deploy on Netlify free plan. No env vars needed — `getDatabase()` auto-configures.
