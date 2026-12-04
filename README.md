LAN SEN

# Energent.ai Task Workbench

English | [简体中文](./README.zh-CN.md)

A strict TypeScript React frontend workbench for inspecting Energent.ai agent task runs — featuring a searchable conversation list, normalized rich chat stream (Markdown replies, clarification question cards with answer matching, collapsible plan cards, inline lazy-loaded subagent steps, output file grids, and backward cursor pagination), a resizable multi-tab detail side panel, and an interactive Three.js 3D CAD viewer for `.step` / `.3mf` / mesh deliverables.

---

## Tech Stack & Why

| Layer | Choice | Rationale |
| --- | --- | --- |
| **Build & Core** | **Vite 6 + React 19 + TypeScript (strict)** | The app is a pure client-side interactive workbench integrated with an ESM browser Service Worker mock (`msw/browser`) on port `3000`. Vite avoids SSR/hydration conflicts with MSW and WebGL, boots instantaneously, and shares one pipeline with Vitest. Strict TS (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`) catches data-contract edge cases at compile time. |
| **Styling & UI** | **Tailwind CSS v4 + shadcn/ui (`@radix-ui/react-switch`) + Lucide Icons** | Matches Energent.ai's crisp, hairline-bordered engineering workspace aesthetic without heavy runtime styling overhead, while keeping accessible UI primitives and full light/dark theming lightweight and React 19 compatible. |
| **Server State** | **TanStack Query v5** | `useInfiniteQuery` maps cleanly onto cursor-based backward pagination (`limit=100&cursor=`), automatically cancels stale requests during rapid conversation switching, and `useQuery({ enabled: open, staleTime: Infinity })` enables lazy-loaded, cached subagent steps on accordion expansion. |
| **Client UI State** | **Zustand** | Manages active conversation, multi-tab side panel state, panel width/maximize state, compact view, and persisted light/dark theme with fine-grained subscriptions so resizing panels never triggers re-renders of long chat histories. |
| **3D CAD Viewer** | **Three.js + React Three Fiber v9 + Drei + `occt-import-js` (Web Worker)** | Real agent deliverables include CAD `.step` files (and `.3mf` assemblies) that Three.js cannot natively parse. Running `occt-import-js` (OpenCASCADE WASM) in a dedicated Web Worker tessellates STEP geometry off the main thread without freezing UI interactions, while R3F + Drei provide OrbitControls, auto-centering, grid/axes, and wireframe toggles. Both the canvas and loaders are dynamically imported so Three.js is code-split out of the initial bundle. |
| **Content Rendering** | **`react-markdown` + `remark-gfm` + Pure Event Normalizer** | Safely renders rich Markdown (tables, headings, code blocks) without `dangerouslySetInnerHTML`. A pure domain normalizer flattens paginated events, pairs `tool_action`/`tool_result` by `tool_use_id`, strips `<system_instruction>`, maps `<question_answers>` back to question cards, groups consecutive files, and silently ignores unknown types/actions. |
| **Mock Backend** | **MSW v2 (`src/mock-backend.mjs`)** | Intercepts all API contract endpoints in the browser via `public/mockServiceWorker.js`. `src/main.tsx` awaits `startMock()` before mounting React to guarantee deterministic first-load interception. |
| **Testing & CI** | **Vitest + React Testing Library + MSW (`msw/node`) + Happy DOM + ESLint + GitHub Actions** | Integration tests exercise the full React/Query/Zustand stack at the HTTP seam via MSW, complemented by pure unit tests for the event normalizer and 3D bounding-box/format helpers, plus a narrow 3D viewport seam for non-WebGL test runs. GitHub Actions gates every PR with typecheck, lint, tests, and production build. |

---

## Prerequisites

- **Node.js** >= 20 (tested on Node 22 / 24)
- **npm** >= 10
- **Port `3000` must be available** when running the dev server (required by the official MSW mock backend CORS policy).

---

## Quick Start

```bash
# 1. Install dependencies (automatically copies occt-import-js WASM assets to public/occt/)
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

Once started, open `http://localhost:3000`. Wait briefly for `Energent mock backend is ready now.` in the browser console; the conversation list will load automatically.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Syncs OCCT WASM assets (`predev`) and starts Vite dev server strictly on port `3000`. |
| `npm run test` | Runs the full Vitest unit & MSW integration test suite once (`vitest run`). |
| `npm run test:watch` | Runs Vitest in interactive watch mode for TDD. |
| `npm run typecheck` | Runs strict TypeScript checking across app and Node configs (`tsc -b --noEmit`). |
| `npm run lint` | Runs ESLint across all TypeScript/TSX source files. |
| `npm run build` | Syncs OCCT WASM assets, runs TypeScript project build, and bundles production assets to `dist/`. |
| `npm run preview` | Serves the production `dist/` build locally on port `3000`. |
| `npm run copy:occt` | Manually copies `occt-import-js.js` and `occt-import-js.wasm` into `public/occt/`. |

---

## Verification & CI

Run the exact same full verification pipeline enforced by GitHub Actions (`.github/workflows/ci.yml`):

```bash
npm run typecheck && npm run lint && npm run test && npm run build
```
