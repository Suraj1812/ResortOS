# ResortOS engineering contract

- Inspect current files and run focused verification before changing behavior.
- Angular 20 standalone components, strict TypeScript, OnPush, Signals for local state, RxJS for asynchronous event streams.
- Feature libraries may import domain, data-access and UI; never import sibling features. UI and domain must not import features or infrastructure.
- Keep server state per request. Never transfer authenticated responses or cache private HTML across users.
- All SQL is parameterized. Validate API inputs on the server. Never trust a browser role as server authorization.
- External visibility data must be labeled measured, manual, simulated, or unavailable. Never invent results, integrations, citations, or test passes.
- Never put secrets in source, logs, browser storage, or generated evidence.
- Preserve semantic HTML, labeled controls, keyboard access, responsive layouts, reduced-motion support, and WCAG AA contrast.
- Do not install packages without a concrete use. Lazy-load map, grid, chart, and 3D code.
- Record actual AI defects and verified fixes in docs/defects.md. Label deliberately constructed examples.
- Before delivery run lint, unit tests, production SSR build, Playwright, hydration checks, schema checks, and benchmarks. Record failures honestly.
