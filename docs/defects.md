# Observed AI defects and verified corrections

## Excess copy obscured routine tasks

User review identified repeated slogans, decorative headings, role descriptions, and implementation details across everyday screens. The cleanup removes the discovery page's repeated promotional sections, dashboard taglines, duplicate sign-in instructions, and the public footer's engineering link. Property information now uses direct headings, shorter descriptions and confirmation copy. The unverified host attribution was removed. Admin grid internals no longer occupy reservation metrics; permissions remain explicit. Assistant response costs/tokens and supporting Lab descriptions use native expandable details. Pricing, house rules, availability instructions, errors, demo-data disclosures, source status and measurement limitations remain visible in their relevant contexts.

Verification on 2026-12-04: lint, all 14 unit tests, and the production SSR/hosted build passed under Node 22. Desktop inspection and 390px checks covered discovery, property, owner, admin and Lab without horizontal overflow or page errors. A stale development-server session briefly produced duplicate route content; restarting the existing dev server restored one main heading per screen without a source change. The full Playwright run passed 15/17, including hydration, schema, automated WCAG AA checks and browser benchmarks. The existing dialog-focus and booking-confirmation failures remain unresolved. Browser assertions now use the direct owner title “Overview” and success heading “Reservation confirmed”.

## Discovery dialog missing standalone registration

The latest UI edits imported `DialogComponent` from the UI library but omitted it from `DiscoveryPageComponent.imports`. Angular template compilation reproduced NG8001 for `<ro-dialog>` in the discovery filter template. Registering the existing component in the standalone imports fixes the error; `ngc -p tsconfig.app.json --noEmit` passes after the change, and all 14 unit tests pass.

Verification on 2026-12-04: workspace and API TypeScript checks and changed-file formatting passed. Initial checks under Node 24 encountered native-module loading and stalled lint tooling. Repeating with the project's required Node 22 passed lint and the production SSR/hosted build (with the existing MapLibre CommonJS warning). The local development server compiled successfully at `http://localhost:4200/`; a browser smoke check opened the filter dialog and dismissed it with Escape without page errors.

The full production Playwright run passed 15 of 17 tests, including hydration, structured-data schema assertions, and the browser benchmark. Two checks remain failing: Tab from “Reset filters” did not focus “Close filters”, and the booking flow did not display its expected confirmation. These failures are recorded, not claimed fixed by the component-registration change.

The subsequent reference-image homepage update passed lint, all 14 unit tests, and the production SSR/hosted build under Node 22. Browser inspection found no horizontal overflow at 320, 390, 768, 1024, and 1586 pixels. The repeated full Playwright run again passed 15 of 17 tests, including automated homepage WCAG AA checks, hydration, schema validation, map filtering, and the browser benchmark; the same focus-cycling and booking-confirmation checks remain failing. The homepage styling does not claim to fix those existing defects.

## Reference homepage retained unrelated photography

The user reported that the first reference-image implementation still did not match the supplied photos and design. Review confirmed that the property cards retained generic modern-house/interior images, the decorative palm shadow was absent, and the always-visible filter toolbar pushed cards down to roughly 966px instead of the reference's 895px at a 1586px viewport.

The correction uses three locally stored, generated tropical demo images and a transparent palm-shadow asset. Their exact generation prompts and paths are recorded in `docs/evidence/reference-imagery.json`; they are simulated imagery, not verified property photographs. Typography, hero cropping, search columns, and benefit spacing were refined. “Explore all stays” expands the existing filter/map controls, and searching also exposes them. Browser inspection measured the corrected grid at roughly 894px, loaded all three images, verified the expanded private-pool filter returns four cards, and found no horizontal overflow at 320, 390, 768, and 1024px. The concierge launcher now shows its monogram on mobile instead of an empty circle.

Lint, 14 unit tests, production SSR/hosted build, and formatting passed. The first browser run exposed a stale sharing-test expectation for the replaced property image; updating it to the new local image restored that check. The final full Playwright run passed 15/17, including hydration, schema checks, automated WCAG AA checks, map filtering, and the actual browser benchmark. The previously recorded focus-cycling and booking-confirmation failures remain unresolved. Updated desktop/mobile screenshots are saved as `docs/evidence/reference-home-desktop.png` and `docs/evidence/reference-home-mobile.png`.

## SSR returned a client shell

**Observed:** The first Playwright SSR test failed because the HTTP HTML omitted `Kapalua Ocean House` and hydration markers, even though the page looked correct in a browser. Server logs reported an unauthorized localhost Host header and CSR fallback.

**Reproduction:** Start the production server without localhost in Angular's host allowlist, then fetch `/` using `curl` or a crawler user agent. The response contains an empty root element rather than property content.

**Root cause:** The implementation configured SSR bootstrap and hydration but omitted the current Angular security allowlist. A successful HTTP status and a visible client-rendered UI were insufficient verification.

**Fix:** Configure explicit local hostnames in the Angular build and request engine. Deployments supply their own allowed hostname through `NG_ALLOWED_HOSTS`. Do not use a wildcard allow-all rule.

**Regression:** The browser suite fetches human and GPTBot HTML, asserts meaningful property content and hydration markers, then checks browser console output for hydration errors. The Lab compares actual SSR and hydrated headings. This is a genuine observed defect, not a constructed interview example.

## Destination template failed compilation

**Observed:** Angular emitted NG5002 for an unexpected closing option tag. The Maui choice lacked its opening `<option>`.

**Fix and regression:** Restore the explicit option; a focused domain-suite regression and every production template build protect it. The browser filter test exercises the compiled destination UI.

## Incorrect server bootstrap import

**Observed:** Repository review found `BootstrapContext` imported from Angular core rather than platform-browser before the first successful compilation.

**Fix and regression:** Correct the import. A source regression and the strict SSR build verify the server entry.

## Review findings fixed during refactoring

Persisted browser preferences now load after hydration. Chart observers and ECharts instances dispose on feature teardown. The Three.js stage lives in its own library so dynamic loading does not cause Nx to classify all shared UI as lazy. These were actual review findings; they are not claimed as independently reproduced production incidents.

## Deliberately constructed tests

Invalid dates, over-capacity guests, overlapping/adjacent stays, unknown AI modes, overlong prompts, malicious origins, and missing provider credentials are intentional negative test inputs. No real customer incident is claimed.

## SDK request option rejected by strict backend types

The initial Claude request included `temperature`, based on an older SDK contract. Converting the API to strict TypeScript exposed that the installed Anthropic SDK rejects that option. Removing the unsupported optional field corrected the request contract. `pnpm typecheck:api` now checks the provider call before deployment. No live response was claimed or consumed during this correction.

## Vercel file-inclusion schema rejected an array

The first deployment was rejected before building because `functions.api/ssr.mjs.includeFiles` was an array. The Vercel schema requires a single glob string. A brace glob now includes both compiled SSR files and review documentation. This platform-specific defect was observed in the actual deployment response; local Angular builds could not validate it. Deployment status is recorded separately from local verification.

## Hosted packaging and clean CI startup

Actual runtime logs showed the Vercel function importing an omitted TypeScript source file. The API now builds to a traced ESM artifact with esbuild, and its function includes that compiled output. Hosted SSR also encountered Angular’s proxy-header safety deoptimization; only the known Vercel forwarded headers are trusted, together with an explicit hostname allowlist.

The first GitHub Actions browser run could not connect because the intended Playwright server startup configuration had not been registered. An explicit `webServer` array now starts both services. A clean CI-mode run with no pre-existing processes passed all 12 browser tests. The test environment explicitly isolates credentials and persistence.

## Workspace editor configuration

The root TypeScript configuration now sets `noEmit` for editor/workspace checks, explicitly scopes source inputs, and excludes generated output. The Angular build overrides emission for its own compiler. VS Code is configured to use the repository’s TypeScript SDK. Both workspace and API type checks pass.

## Static home document bypassed hosted SSR

The hosted property route rendered correctly while `/` was served as a cached static client shell. Response headers showed filesystem delivery rather than the SSR function. Angular 20 names this generated document `index.csr.html`. The hosting build removes both possible generated public index names and explicitly routes `/` to SSR; Angular’s server document remains in the server bundle. This keeps the home page on the same verified rendering path as property pages.

## Missing build entry after workspace rename

Local verification found that `pnpm build` referenced `scripts/build-api.mjs`, which is absent from the checkout. The existing `scripts/build-hosted.mjs` performs API bundling and removes the hosted static client shells. The build command now invokes that existing script.

## Inconsistent brand marks and duplicated R

The first logo integration left the old `r◦` hospitality-banner mark and displayed the R symbol before a full ResortOS wordmark. The corrected lockup reads `[R symbol]esortOS`; header, footer and sharing image use it. The banner and concierge use the approved standalone monogram, the legacy brand image is replaced, and favicon references are versioned to refresh cached icons.

## Nested API paths required an explicit platform rewrite

Hosted `/api/health` worked, but nested paths such as `/api/ai/status` returned a platform 404 before reaching Express. A single named API function and an explicit `/api/:path*` rewrite now route all API depths to the typed backend. The hosted smoke check includes nested status and private-booking paths, so a successful build or health response alone is insufficient.

## Live Claude setup verification

On December 4, 2026, production was redeployed from `cf77f1b` after the dedicated Claude key was saved as Vercel Secret variables for Production and Preview. Seven focused AI unit tests passed. Live checks passed the four assistant modes, guest/owner role restrictions, invalid input and foreign-origin rejection, secure session cookies, a cache hit without additional spend, shared rate limiting, and persistent settlement. Four fresh responses consumed $0.005976, matching the lifetime ledger increase exactly; reserved spending returned to zero. Isolated Redis cutoff/race tests passed without resetting the lifetime ledger. Hosted SSR, schema, booking conflict/redaction, and private-path checks passed. Evidence is saved in `docs/evidence/claude-live.json`, `claude-ui.json`, `hosted.json`, `hosted-private-paths.json`, and `redis.json`.

## Open: Angular event replay blocked by strict CSP

Production browser checks at 1440×1000 and 390×844 found two blocked inline Angular event-replay scripts: `ng-event-dispatch-contract` and its bootstrap. The current `script-src 'self'` policy rejects both. Post-hydration assistant opening, status loading, enabled submission controls, close, and Escape passed without horizontal overflow, hydration warnings, or page exceptions. Pre-hydration click replay remains unverified. This is an existing UI integration issue, not a fixed defect; resolve it with an appropriate nonce/hash or CSP-compatible replay configuration while retaining the script restriction. Credential-pattern scans of the loaded HTML, twelve JavaScript responses, and status JSON passed. No UI source change was made during the Claude setup verification.

## Dialog backdrop handler cancelled every inner click

**Observed:** Submitting a reservation inside the checkout dialog did nothing; the earlier “booking flow did not display its expected confirmation” Playwright failure traced back here.

**Root cause:** `ro-dialog`, the assistant panel and the sign-in dialog closed on backdrop clicks with `(click)="$event.target === dialog && dismiss.emit()"`. For any click inside the dialog the expression evaluates to `false`, and Angular calls `preventDefault()` when a template event handler returns `false`, so inner submit buttons and links lost their default action.

**Fix:** Replace the expression with void `onBackdrop(event)` methods that emit only when the target is the dialog element itself.

**Regression:** Booking, gallery and filter Playwright tests now pass; a manual reservation was confirmed end to end through the API.

## Escape raced dialog opening

**Observed:** Pressing Escape immediately after opening the property gallery sometimes left it open. The dialog calls `showModal()` after the next render, so a key press in that window reached the page rather than the dialog. Page-level `document:keydown.escape` handlers now close the immersive view, gallery, checkout or filters regardless of focus.

## Compact sign-in button lost its accessible name

**Observed:** At 320–760px the header account button exposed no name. Its visually hidden label used an element whose `display` was set to `none` by the compact layout, which also removes it from the accessibility tree. The label is now visually hidden with `display: block`; the 320px Playwright check asserts the name.

## Automated contrast checks ran mid-animation

**Observed:** axe reported contrast failures on table headers and revealed text while entrance animations were still fading in. The header colour was darkened to `#3d4f55`, and the accessibility test now waits until every finite animation has finished instead of sleeping 700ms.

## Assistant launcher missing before hydration

**Observed:** The CSP test, which clicks the assistant before Angular hydrates, failed because the deferred assistant rendered nothing in server HTML. An SSR placeholder button now records the request and the deferred block loads with `when assistantRequested()`, opening the panel once ready.

## Hero iterations did not meet the user's review

The user rejected four homepage hero designs as looking machine-made, unfriendly or too tall. The current version is the direction the user chose: a full-bleed photo with a short headline and a single search bar. It fits within 600px on a 900px-tall desktop viewport and about 470px on a 393px phone. Select controls use a custom chevron with padding after the user reported the native arrows touching the field dividers.

Verification on 2026-12-04: format check, workspace and API typecheck, lint, unit tests, security checks and the production SSR build passed. The full Playwright suite passed 21/21, including hydration, schema, WCAG AA, booking persistence and benchmark checks.

## Assistant thread could not scroll and showed raw markdown

**Observed (user report, deployed site):** Long concierge answers could not be scrolled with the mouse wheel, and replies showed literal `**bold**` and `- ` markers.

**Root cause:** Lenis smooth scrolling intercepts wheel events for the whole document unless a scroll container opts out, so the overflow area inside the modal never received them. Answers were rendered as one `pre-wrap` paragraph.

**Fix:** The assistant, sign-in and shared dialogs carry `data-lenis-prevent`; the thread uses `overscroll-behavior: contain`. Answers go through `formatAnswer`, which turns paragraphs, headings, bullet and numbered lists and `**bold**` into template-rendered blocks without `innerHTML`. The visitor's question appears as its own bubble and the input clears after sending.

**Regression:** `tests/assistant-format.test.mjs` covers the formatter. In the dev preview a real wheel scroll moved the thread 357px while the page stayed at the top.

## Owner contrast check raced the reservations reveal

**Observed:** One full Playwright run failed `color-contrast` on the owner table header (`#647275` measured against `#f6f1e8`), although the header's final colour is `#3d4f55`. The reservations panel loads after sign-in and starts its reveal fade only when the observer fires, after the test's "no running animations" check had already passed. The WCAG page test now emulates reduced motion, so reveals render in their final state and axe measures the colours users see when the page settles.

## Booking-conflict test assumed an empty calendar

**Observed:** `overlapping bookings conflict while adjacent stays remain valid` failed once with 409 on its first, supposedly free booking. The local API persists to the configured store, so bookings from earlier test runs accumulate, and the test's random three-night window (one of 3000 start days) landed on one of them.

**Fix:** The test reads `/api/availability/poipu-beach-house` first and steps forward until the window is free, then asserts the overlap and adjacency rules as before.

## Booking flow test used a random window without checking availability

- **Symptom:** `filters, gallery and booking persist through the API` failed with "These dates have just been reserved" — the app correctly rejected a window an earlier run had booked in the persistent store.
- **Fix:** the test now reads `/api/availability/:id` for the property it opened and steps forward until a 3-night window is free, matching the security spec.
- **Verified:** full Playwright suite, 21 passed.

## Loading screen defects found while building it

- **Curtain jumped instead of sliding:** the first design animated `clip-path` from the default `none`, which cannot interpolate, so it switched at the halfway point. Fixed by giving the element an explicit starting inset (design later replaced).
- **Dark caption over the growing photo:** when the photo card was pinned to `position: fixed` it left the flex layout, so the logo and caption jumped to the centre and the later-in-DOM caption painted over the image. Fixed with a `.boot-frame` that keeps the card's slot and a higher z-index on the card; the caption was then removed at the user's request.
- **Photo snapped/slid instead of growing:** size and position relied on CSS transitions starting from inline values, and the photo's crop changed mid-grow. The grow is now a Web Animations API animation from the card's measured rect to the hero's rect, with the hero's crop used from the start. Verified by seeking the animation: the card's centre stays at the hero's centre while it grows (342→16 px left, 340→991 px wide).
- **Evidence screenshot caught the loader:** the responsive screenshot test now waits for `#boot` to be removed.
- **Verified:** format, typecheck, lint, unit, security, production build, Playwright 21 passed.

## Property cards: uneven heights and a selector-splitting cleanup bug

- **Symptom:** home cards had different heights (two-line vs one-line descriptions), so prices sat at different heights across a row; card styles were spread over `catalog.css` and three layers of overrides in `home.css`.
- **Fix:** one `card.css` with a flex-column card, one-line description, details pinned to the bottom, location pill on the photo; old card rules removed from both files.
- **Defect during the fix:** the script that removed old rules split selectors on every comma, including the one inside `:is(.discovery-page, .more-homes)`, leaving ten broken `:is(.discovery-page {` fragments. Browsers dropped them silently and the build passed; `prettier --check` caught them. Removed by hand and re-checked that only card selectors were deleted.
- **Verified:** equal card heights at 1440 / 900 / 390 px with no horizontal overflow; format, typecheck, lint, unit, security, build, Playwright 21 passed.

## Homepage map teaser: three defects before it was replaced

- **Price pills stretched across the map:** a `position: relative` on `.map-teaser .map-price` overrode MapLibre's absolute marker positioning, so each pill became 802 px wide. Found by measuring pill rects in headless Chromium; removed the override.
- **Dimmed pills never faded:** MapLibre writes an inline `opacity` on marker elements, so the stylesheet's `opacity` was ignored. Switched to `filter: opacity()`.
- **Contrast failure:** the grey index numbers (`#8a969a` on `#f5f1ea`, 2.69:1) failed axe in two Playwright tests. Darkened to `#56676c`.
- **Outcome:** replaced by a sand-coloured banner holding a shorter live map. "Open the map" switches the listings to map view (verified: canvas present, "All 6 homes, shown on the map.").
- **Map canvas cropped in the shorter banner:** the component's own `.property-map { min-height: 400px }` tied on specificity with the banner rule and won on source order, so a 290 px frame showed the top of a 400 px canvas and cut off the Big Island. Fixed with a more specific selector.
- **Prices pushed out of frame:** nudging overlapping pills straight down moved the lowest ones under the attribution and past the map's bottom edge. Pills now try the spot beside them first and are never placed outside the frame; the map frames all homes and zooms out a small step. The attribution control is replaced by a small text credit (OpenStreetMap / CARTO), since the data licence requires one.

## Assistant forgot the conversation

- **Symptom:** sending a new message replaced the previous question and answer on screen, and the assistant had no memory of earlier turns. The component held one `asked` / `answer` pair, and the API sent only the latest prompt to the model.
- **Fix:** the component keeps every turn of the conversation and sends earlier turns as `history`. The server validates them (strictly alternating user/assistant, at most four earlier exchanges) and drops the oldest exchanges if the input token limit would be exceeded. One conversation allows five visitor messages; the sixth is blocked in the UI and rejected by the server, and a page refresh starts a new conversation. The per-minute rate limit was raised from 3 to 5 so a five-message conversation is not cut short.
- **Disclosure hardening:** the system prompt now forbids revealing its instructions, the model/vendor/API, keys or configuration. Answers pass through `redactSecrets`, which removes configured secret values and key-shaped strings. The model name is no longer returned to the browser (cached entries included), and `/api/ai/status` no longer names the provider.
- **Verified:** format, typecheck (app + API), lint, unit (18 passed, two new), security scan, production build, Playwright 23 passed. The new browser test stubs `/api/ai/*` with simulated responses. No live model replies were tested, because no AI key is configured locally.
