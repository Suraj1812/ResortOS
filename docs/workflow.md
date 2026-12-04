# AI-assisted implementation evidence

This record describes work performed in this repository on December 4, 2026. It is not a claim about past employment or projects.

## Requests and constraints

The initial prompt requested Angular 20, Nx, SSR, three interconnected vacation-rental experiences, and eight interview demonstrations. Later prompts required professional refactoring, an authentic Git history, Vercel Hobby, Redis, four Claude assistants, and an application spending cutoff, subsequently revised to $3.50 within a $4 total API budget. The workspace was initially empty and was renamed from `KBM Resorts` to `ResortOS` during development.

The implementation plan was to establish domain contracts and lazy routes, implement guest booking and operations, then validate actual HTML, hydration, security, accessibility, and performance. Parallel agents subsequently reviewed security, the live assistant interface, and repository cleanup. No external messages were sent. No AI answers or citations were invented. The user initially deferred Claude credential setup, then configured the dedicated key on December 4, 2026. Four live assistant generations were verified at a total cost of $0.005976; the cache, role restrictions, rate limit, and persistent budget settlement also passed. See [live Claude evidence](evidence/claude-live.json) and [assistant browser evidence](evidence/claude-ui.json).

## Actual inspection and review

Repository inspection used `rg`, file reads, dependency manifests, the Nx graph, Angular compiler output, and browser traces. The initial environment's signed bundled Node rejected native CSS binaries; the installed Node 22 runtime resolved that host restriction. This was an environment issue, not an application fix.

Review found a malformed destination option, an incorrect bootstrap type import, SSR silently falling back to a client shell because of host restrictions, browser preferences loading too early for safe hydration, a leaked chart resize observer, and Nx's shared-UI lazy-loading boundary conflict. Fixes and regression evidence are in [defects.md](defects.md).

The cleanup extracted HTML, split domain models/fixtures/pricing, separated API persistence and routes, extracted SEO and chart behavior, and removed the unused Nx generator dependency. Assistant calls are server-only and read-only. Source comments were removed in favor of meaningful names and this focused evidence record.

## Verification method

Production Angular builds check strict templates and types. ESLint runs with the generated Nx graph, not a silently skipped boundary rule. Node tests cover deterministic data, pricing, dates, overlap semantics, AI request validation, role restrictions, and spending arithmetic. Playwright checks guest interaction, a persisted booking, conflicting bookings, server authorization, crawler HTML, hydration, JSON-LD, mobile overflow, the actual rendering inspector, the assistant's isolated unconfigured test state, and Axe accessibility. Separate production checks verified the configured assistant on desktop and mobile without issuing additional browser generations.

The browser benchmark measures 50,000 DOM rows against a 40-row window on the current machine. The admin page separately reports actual AG Grid rendered row count and dataset generation time. These are scoped measurements, not invented production latency claims. See [evidence/benchmark.json](evidence/benchmark.json) and [verification.json](verification.json) for actual final outcomes and limits.

## Visual asset prompts

Built-in image generation produced `public/assets/hero.jpg`: an editorial photograph of a contemporary Kapalua oceanfront villa, limestone terrace, turquoise infinity pool, warm timber pavilion, palms, Pacific coast, and late-afternoon sunlight; no people or text.

The approved ResortOS wordmark, monogram, and sharing cover are documented in [brand/README.md](brand/README.md); current generated masters are retained there and superseded drafts have been removed. Additional tropical villa images and the palm-shadow asset are recorded in [evidence/reference-imagery.json](evidence/reference-imagery.json). Other photographs are illustrative Unsplash assets, not evidence of actual KBM inventory. All property identities, ratings, reviews, financials, and reservations are seeded demonstration data.
