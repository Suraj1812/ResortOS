# ResortOS

A premium vacation-rental demonstration built with Angular 20, Nx, Node, and SSR. Guest discovery, an owner portfolio, and admin operations share typed domain contracts and a consistent hospitality design system.

## Run locally

Use Node 22.23.5 or another compatible Node 22 release, plus pnpm 10.23.0.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm api
```

In a second terminal:

```sh
pnpm serve:ssr
```

Open [localhost:4000](http://localhost:4000). For live frontend development use `pnpm start` on port 4200 with the API running. SQLite initializes under ignored `data/`. No credentials are needed for local discovery, demo roles, bookings, dashboards, or the Engineering Lab.

## Review the application

- `/`: discovery, island/category/price/guest filters, saved homes, MapLibre.
- `/property/kapalua-ocean-house`: gallery, optional Three.js perspective stage, live availability calendar, tax quote, persisted demo booking.
- `/owner`: owner sign-in; revenue, nights and per-home figures computed from saved bookings; ECharts revenue by check-in month; CSV export.
- `/admin`: explicit demo sign-in, AG Grid Community over saved bookings with date-derived status, debounced search, CSV export, diagnostics.
- `/lab`: all eight interview topics, real rendering comparison, actual browser benchmarks, structural JSON-LD validation, source and evidence links, manual AI citation records.
- The discreet assistant supports Guest Concierge, Revenue Analyst, Operations Copilot, and SEO/GEO Auditor. Owner/admin modes require their corresponding demo session.

All homes, rates, reviews, guests, and financials are illustrative. Use fictitious booking details. Hosted owner/admin access requires a private server-verified code. This is still demonstration authentication, not a full real-customer identity service. There are no real charges or emails. The perspective photo stage is not a 360° property capture.

## Configure Vercel Hobby

Import [Suraj1812/ResortOS](https://github.com/Suraj1812/ResortOS) with the repository root, framework **Other**, and Node **22.x**. `vercel.json` configures the Angular build, static assets, SSR function, API function, and routing. Use one Upstash Redis database on its free plan. No paid infrastructure is required; Claude API calls use the separately supplied API credit budget.

Set server environment variables in Vercel's project settings:

| Variable                   | Required for                                                          |
| -------------------------- | --------------------------------------------------------------------- |
| `PUBLIC_ORIGIN`            | Deployed HTTPS origin; sitemap, origin validation, SSR inspector      |
| `NG_ALLOWED_HOSTS`         | Exact deployment hostname(s), comma-separated, without scheme         |
| `UPSTASH_REDIS_REST_URL`   | Hosted persistence, sessions, rate limits, cache, AI budget           |
| `UPSTASH_REDIS_REST_TOKEN` | The same Redis database's server credential                           |
| `PRIVILEGED_ACCESS_CODE`   | Private owner/admin access code, at least 20 characters; never public |
| `ANTHROPIC_API_KEY`        | Live Claude responses; dedicated key, never a browser variable        |

For local AI integration, copy `.env.example` to ignored `.env.local` and configure it yourself. Never paste credentials into chat or commit them. Set a $4 provider-side spend limit. ResortOS additionally enforces a persistent $3.50 application cutoff. Credential rotation does not reset the ledger. Never delete the lifetime ledger. If migrating Redis databases, migrate its ledger before enabling paid requests. The app does not silently fall back to ephemeral storage or simulated AI when credentials are absent.

Live verification on December 4, 2026 passed all four Claude modes, server role restrictions, input/origin validation, cache reuse without new spending, shared rate limiting, and persistent budget settlement. Four fresh generations cost $0.005976; the lifetime ledger was retained. See `docs/evidence/claude-live.json` and `docs/evidence/redis.json`. Desktop/mobile assistant checks and loaded-asset credential scans are in `docs/evidence/claude-ui.json`; the existing Angular event-replay CSP finding is recorded in `docs/defects.md`.

## Verify

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm typecheck:api
pnpm test
pnpm security
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

Playwright starts local API/SSR servers automatically when needed. Browser tests write reproducible screenshots and benchmark evidence. CI runs the same checks. See [verification evidence](docs/verification.json), [architecture](docs/architecture.md), [actual AI workflow](docs/workflow.md), and [observed defects](docs/defects.md).

## Libraries and limits

AG Grid Community, Angular, Nx, PrimeNG, RxJS, GSAP, Three.js, Lenis, Lucide, ECharts, MapLibre, Tailwind, Zod, and SDKs are used for specific features. No AG Grid Enterprise modules or paid infrastructure are configured. MapLibre's lazy CommonJS distribution produces a documented Angular optimization warning. External tiles, Unsplash photographs, and Google Fonts require network access. Local JSON-LD validation is not a Google rich-result certification; AI visibility remains unavailable unless supported by manually recorded evidence.
