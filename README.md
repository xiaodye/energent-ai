# Author：LAN SEN

# Energent.ai Task Workbench

English | [简体中文](./README.zh-CN.md)

A strict TypeScript React frontend workbench for inspecting Energent.ai agent task runs — featuring a searchable conversation list, normalized rich chat stream (Markdown replies, clarification question cards with answer matching, collapsible plan cards, inline lazy-loaded subagent steps, output file grids, and backward cursor pagination), a resizable multi-tab detail side panel, and an interactive Three.js 3D CAD viewer for `.step` / `.3mf` / mesh deliverables.

---

## Tech Stack & Why

| Layer                 | Choice                                                                                      | Rationale                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Build & Core**      | **Vite 6 + React 19 + TypeScript (strict)**                                                 | The app is a pure client-side interactive workbench integrated with an ESM browser Service Worker mock (`msw/browser`) on port `3000`. Vite avoids SSR/hydration conflicts with MSW and WebGL, boots instantaneously, and shares one pipeline with Vitest. Strict TS (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`) catches data-contract edge cases at compile time.                                                                                          |
| **Styling & UI**      | **Tailwind CSS v4 + shadcn/ui (`@radix-ui/react-switch`) + Lucide Icons**                   | Matches Energent.ai's crisp, hairline-bordered engineering workspace aesthetic without heavy runtime styling overhead, while keeping accessible UI primitives and full light/dark theming lightweight and React 19 compatible.                                                                                                                                                                                                                                           |
| **Server State**      | **TanStack Query v5**                                                                       | `useInfiniteQuery` maps cleanly onto cursor-based backward pagination (`limit=100&cursor=`), automatically cancels stale requests during rapid conversation switching, and `useQuery({ enabled: open, staleTime: Infinity })` enables lazy-loaded, cached subagent steps on accordion expansion.                                                                                                                                                                         |
| **Client UI State**   | **Zustand**                                                                                 | Manages active conversation, multi-tab side panel state, panel width/maximize state, compact view, and persisted light/dark theme with fine-grained subscriptions so resizing panels never triggers re-renders of long chat histories.                                                                                                                                                                                                                                   |
| **3D CAD Viewer**     | **Three.js + React Three Fiber v9 + Drei + `occt-import-js` (Web Worker)**                  | Real agent deliverables include CAD `.step` files (and `.3mf` assemblies) that Three.js cannot natively parse. Running `occt-import-js` (OpenCASCADE WASM) in a dedicated Web Worker tessellates STEP geometry off the main thread without freezing UI interactions, while R3F + Drei provide OrbitControls, auto-centering, grid/axes, and wireframe toggles. Both the canvas and loaders are dynamically imported so Three.js is code-split out of the initial bundle. |
| **Content Rendering** | **`react-markdown` + `remark-gfm` + Pure Event Normalizer**                                 | Safely renders rich Markdown (tables, headings, code blocks) without `dangerouslySetInnerHTML`. A pure domain normalizer flattens paginated events, pairs `tool_action`/`tool_result` by `tool_use_id`, strips `<system_instruction>`, maps `<question_answers>` back to question cards, groups consecutive files, and silently ignores unknown types/actions.                                                                                                           |
| **Mock Backend**      | **MSW v2 (`src/mock-backend.mjs`)**                                                         | Intercepts all API contract endpoints in the browser via `public/mockServiceWorker.js`. `src/main.tsx` awaits `startMock()` before mounting React to guarantee deterministic first-load interception.                                                                                                                                                                                                                                                                    |
| **Testing & CI**      | **Vitest + React Testing Library + MSW (`msw/node`) + Happy DOM + ESLint + GitHub Actions** | Integration tests exercise the full React/Query/Zustand stack at the HTTP seam via MSW, complemented by pure unit tests for the event normalizer and 3D bounding-box/format helpers, plus a narrow 3D viewport seam for non-WebGL test runs. GitHub Actions gates every PR with typecheck, lint, tests, and production build.                                                                                                                                            |

---

## Prerequisites

- **Node.js** >= 20 (tested on Node 22 / 24)
- **pnpm** >= 10 (configured via `packageManager` in `package.json`)
- **Port `3000` must be available** when running the dev server (required by the official MSW mock backend CORS policy).

---

## Quick Start

```bash
# 1. Install dependencies (automatically copies occt-import-js WASM assets to public/occt/)
pnpm install

# 2. Start the development server on http://localhost:3000
pnpm dev
```

Once started, open `http://localhost:3000`. Wait briefly for `Energent mock backend is ready now.` in the browser console; the conversation list will load automatically.

---

## Available Scripts

| Command            | Description                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `pnpm dev`         | Syncs OCCT WASM assets (`predev`) and starts Vite dev server strictly on port `3000`.            |
| `pnpm test`        | Runs the full Vitest unit & MSW integration test suite once (`vitest run`).                      |
| `pnpm test:watch`  | Runs Vitest in interactive watch mode for TDD.                                                   |
| `pnpm typecheck`   | Runs strict TypeScript checking across app and Node configs (`tsc -b --noEmit`).                 |
| `pnpm lint`        | Runs ESLint across all TypeScript/TSX source files.                                              |
| `pnpm build`       | Syncs OCCT WASM assets, runs TypeScript project build, and bundles production assets to `dist/`. |
| `pnpm preview`     | Serves the production `dist/` build locally on port `3000`.                                      |
| `pnpm copy:occt`   | Manually copies `occt-import-js.js` and `occt-import-js.wasm` into `public/occt/`.               |

---

## Verification & CI

Run the exact same full verification pipeline enforced by GitHub Actions (`.github/workflows/ci.yml`):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

---

## Product Evaluation

From a frontend perspective, AI agent products differ from traditional CRUD apps due to long-running asynchronous orchestration, high-frequency streaming updates, deep nested histories, and heavy artifact rendering (images, Markdown, 3D CAD). Below are the three primary frontend metrics we use to evaluate and govern product quality.

### Core Frontend Metrics

| Metric | What It Is | Why It Matters | How to Measure (Tool / Device / Network / Cache / Runs) | Baseline | Target |
| --- | --- | --- | --- | --- | --- |
| **1. Time to First Meaningful Feedback (TTFT / Perceived Latency)** | Elapsed time from user action (initial page load, switching conversation, or expanding a subagent card) until the first meaningful status/content paints on screen (first message cards, plan card, or subagent steps after `requestAnimationFrame`). | Agent runs can span minutes; users lose trust quickly if the UI appears frozen or blank. Fast initial feedback establishes responsiveness and control even while backend tasks continue executing. | **Tools:** Chrome DevTools Performance + User Timing API (`performance.mark`/`measure`) + Lighthouse.<br>**Device:** Desktop 1440×900 (MacBook Pro M-series, 4× CPU slowdown for constrained profile).<br>**Network:** Fast 4G (`10 Mbps` down / `1.5 Mbps` up, `40 ms` RTT) & Slow 4G (`1.6 Mbps`, `150 ms` RTT).<br>**Cache:** Cold cache (`Disable cache` + cleared Site Data, except MSW worker registration) for initial load; Warm cache for repeat switches & cached subagent re-opens.<br>**Runs:** Median & P95 across **5 consecutive runs** per scenario. | **Pending lab baseline** *(to be recorded as 5-run median on target test machine).*<br>Current build baseline: initial JS `274.7 kB` gzip (Three.js + OCCT loader code-split lazily out of initial bundle). | Cold load P75 `< 1.2 s` (Fast 4G);<br>Cached conversation switch / subagent reopen `< 150 ms`;<br>First lazy subagent fetch P95 `< 600 ms`. |
| **2. Interaction Fluency (INP, Long Tasks & 3D/Scroll FPS)** | Responsiveness of user interactions (**Interaction to Next Paint / INP**), main-thread blocking duration (`longtask > 50 ms`), and frame rate (FPS) during long-history scrolling, panel resizing, streaming updates, and 3D `.step` parsing/orbiting. | High-frequency token updates, hundreds of nested Markdown/tool cards (e.g., robotic dog run), and browser-side WASM CAD tessellation can lock the main thread, causing janky scrolling, laggy clicks, or tab crashes. | **Tools:** `web-vitals` (`onINP`), Chrome DevTools Performance (`PerformanceObserver` for `longtask`, Frame/FPS meter, Memory heap snapshot).<br>**Device:** Desktop 1440×900 with 4× CPU slowdown + Mobile emulation 390×844 (drawer interactions).<br>**Network:** Fast 4G (after initial payload load, CPU-bound stress test on longest conversation + `.step` model).<br>**Cache:** Warm cache (focuses on runtime rendering, parsing & interaction cost).<br>**Runs:** **5 scripted interaction passes** (scroll full history, toggle compact view, drag panel splitter, open & orbit `.step` 3D model, switch light/dark theme). | **Pending lab baseline** *(to be recorded as 5-run P75/median on target test machine).*<br>Architectural safeguards already active: `.step` WASM runs in dedicated Web Worker; Zustand isolates panel resize state; `React.memo` wraps cards. | INP P75 `< 200 ms` (Core Web Vitals "Good");<br>`0` main-thread Long Tasks `> 200 ms` during `.step` parsing & scrolling;<br>Scroll & 3D orbit `≥ 55 fps` (`< 2%` jank frames);<br>No monotonic GPU/JS heap leak after 10 tab open/close cycles. |
| **3. Stream Integrity & Artifact Render Reliability** | End-to-end correctness and resilience of event normalization (`tool_action` ↔ `tool_result` pairing, cross-page cursor consistency, `<question_answers>` matching, unknown event tolerance) and artifact preview success rate (images, Markdown, 3D models) without uncaught crashes. | Silent state corruption (dropped/unpaired events, stale responses overwriting newly selected conversations, or a failed WebGL/STEP parse crashing the whole page) destroys user trust far worse than a visible retryable error. | **Tools:** Vitest + React Testing Library + MSW (`msw/node` fault injection: HTTP 500, delayed stale responses, cross-page pairs, unknown types) + RUM error tracking (`ErrorBoundary` & `window.onerror`).<br>**Device:** CI Linux runner (GitHub Actions) + Desktop Chrome (live 3-conversation check).<br>**Network:** Simulated normal, slow/delayed (`200 ms+` race), and failed (`500`/offline) responses via MSW.<br>**Cache:** Fresh isolated QueryClient + Zustand state per test run (cold state).<br>**Runs:** Automated on **every PR** (21 test cases across 8 suites) + **≥ 20 fault-injection iterations** / live pass across all 3 mock conversations. | **21/21 (100%)** automated unit & MSW integration tests passing in CI (`0` unhandled exceptions);<br>Production RUM error/3D parse rate: **Pending deployment baseline (TBD)**. | `0` unhandled JS exceptions or white-screen crashes;<br>`100%` stale-request race isolation & cross-page `tool_use_id` pairing;<br>`≥ 99.5%` image/Markdown render success;<br>`≥ 98%` 3D `.step`/`.3mf` parse success with `100%` graceful retry & download fallback on error. |

### Engineering Instrumentation & Governance

- **Measurement Hooks**: Instrument conversation switch, subagent expansion, and 3D parse lifecycle boundaries with `performance.mark` / `performance.measure`, aggregate `web-vitals` (`onINP`) and `PerformanceObserver` (`longtask`) metrics, and report P50/P75/P95 percentiles to RUM telemetry.
- **Main-Thread Protection**: Offload OpenCASCADE `.step` tessellation to `public/occt-step-worker.js`, isolate panel resize and settings state in Zustand, memoize timeline cards, and explicitly dispose Three.js geometries and materials on tab close/switch.
- **Resilience by Construction**: Enforce strict TypeScript + pure defensive event normalization at the data boundary, wrap WebGL rendering in a dedicated `ErrorBoundary`, and gate every PR via GitHub Actions CI (`typecheck`, `lint`, `test`, `build`).

