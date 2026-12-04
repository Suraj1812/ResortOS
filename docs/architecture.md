# ResortOS architecture

## ADR 1: One deployable shell, three bounded experiences

Angular 20 standalone routes compose Guest, Owner, and Admin feature libraries. A shared shell keeps demo role switching, navigation, and the assistant consistent. They are separate application experiences in one deployment, not independently deployed microfrontends. Nx tags enforce imports; feature libraries cannot depend on siblings. `domain` contains contracts, fixtures, and pure pricing. `data-access` owns API and browser state. `ui` owns primitives. The optional Three.js photo stage is a separate lazy library.

Signals hold view state. RxJS debounces reservation search. Components use OnPush. Templates, styles, API adapters, chart configuration, SEO, and Lab instruments live in focused files. AG Grid Community uses no Enterprise features; map, chart, animation, and 3D libraries load on demand.

## ADR 2: Equivalent SSR content, explicit cache isolation

Humans and bots receive the same meaningful HTML. Only the `X-Render-Audience` diagnostic header differs. `Vary: User-Agent, Cookie` and `private, no-store` prevent cross-user HTML caching. Angular hydrates and replays early interactions. Public properties use request-scoped TransferState; private API calls are excluded from HTTP transfer caching. Browser preferences load after hydration. Hostnames are explicitly allowlisted. The Lab compares server headings to an actual hydrated same-origin iframe; Playwright detects NG05xx errors and checks property HTML without JavaScript.

## ADR 3: Persistence follows the runtime

Local development uses Node's SQLite API with parameterized SQL, WAL, an index, and `BEGIN IMMEDIATE` overlap checks. Vercel uses Upstash Redis. A Lua script atomically checks and reserves dates. Session records expire after an hour. Redis booking storage omits names and email addresses. Admin APIs return redacted booking records. Redis absence on Vercel fails closed; local SQLite is never treated as hosted persistence.

Local demo roles are self-service. Hosted owner/admin sessions require a private server-verified access code with rate limiting and constant-time comparison. This is not a full real-customer identity service. Do not use real guest details. The UI role is a preference; authorization comes from an HttpOnly SameSite server session. There are no real payments, email delivery, channel-manager integrations, or unclaimed live provider data.

## ADR 4: Paid AI fails closed

Four read-only assistant modes use the Anthropic server SDK, strict Zod input validation, server-checked roles, a 1,600-character prompt limit, a 3,000-input-token limit, and a 512-output-token cap. The model is pinned to `claude-haiku-4-5-20251001`. Its published base rates are $1/M input tokens and $5/M output tokens, verified against [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing?m=1) on December 4, 2026.

Redis atomically reserves twice the calculated worst-case cost, including an input buffer, before generation. The lifetime application cutoff is $3.50 in integer microdollars. It uses a stable application-wide Redis key, independent of API credentials, with no expiration. A $4 total budget leaves a $0.50 safety buffer. Settlement is idempotent. Unknown provider outcomes consume the full reservation; a failed settlement leaves money reserved. Automatic SDK retries are disabled. Cached answers retain their original timestamp and token evidence and incur no new generation. The cutoff applies to this application; set a $4 provider-side limit and use a dedicated API key so unrelated API usage cannot bypass it. Reverify rates before changing the pinned model.

## Operational limits

This is a personal demonstration deployment. Live Upstash tests verify the atomic cutoff, reservation race, idempotent settlement, non-expiring budget script, booking conflicts, adjacent stays, and cache round-trip using isolated verification keys. Live Claude verification on December 4, 2026 passed all four modes, server role restrictions, cache reuse, rate limiting, and ledger settlement; four fresh generations cost $0.005976. The provider workspace has a separately configured $4 monthly cap, which was not exhausted for testing. The application ledger remains a $3.50 lifetime cutoff without automatic reset. Local tests do not prove remote integrations. Photo-stage depth is an interactive perspective effect, not a 360° scan. AI visibility requires manually recorded citations; no search-engine visibility integration is claimed. External map tiles, stock photographs, and web fonts require connectivity. Canonical URLs use the actual request origin; configure `PUBLIC_ORIGIN` for sitemap URLs.

## Dependency licensing review

Installed package manifests identify Angular, Nx, AG Grid Community, PrimeNG Community, Three.js, Lenis, Tailwind, Zod, and Upstash Redis as MIT; Lucide as ISC; MapLibre as BSD-3-Clause; ECharts, RxJS, and the Anthropic SDK as Apache-2.0. GSAP uses its separate Standard “no charge” license, not MIT. No Enterprise AG Grid or commercial PrimeNG components are used. The production dependency audit is recorded in verification evidence.

## Hosted security boundaries

Credentials remain in Vercel Secret variables and an ignored, mode-0600 local server environment. Scans compare configured secret values against tracked source, browser output, and all Git history. Hosted privileged roles require the private access code; a client-side role preference never authorizes an API request. Unexpected server/provider errors return a generic response. CSP restricts scripts to the application origin, denies objects, limits framing to the same origin, and allows only the external map/font/image sources the product uses. Browser tests run with an isolated local adapter and cannot invoke paid AI, even when developer credentials exist.
