# AGENTS.md — Energent.ai Task Workbench

Strict TypeScript React frontend workbench for inspecting Energent.ai agent runs (conversation list, normalized chat stream, inline lazy-loaded subagent steps, resizable multi-tab detail panel, and interactive Three.js 3D CAD viewer).

## Commands (`pnpm` Only)

- `pnpm install` — install dependencies and sync `occt-import-js` WASM assets into `public/occt/` (`postinstall`)
- `pnpm dev` — start Vite dev server strictly on port `3000` (required by the official mock backend)
- `pnpm typecheck` — strict TypeScript check (`tsc -b --noEmit`)
- `pnpm lint` — ESLint across `src/`
- `pnpm test` / `pnpm test:watch` — Vitest unit & MSW integration suite (`happy-dom`)
- `pnpm build` — copy OCCT assets, typecheck, and build production bundle to `dist/`

Full pre-handoff gate:

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Hard Workflow Rules (Non-Negotiable)

1. **Human confirmation before Git writes**: Never run `git commit`, `git push`, `gh pr create`, or `gh pr merge` until the user explicitly reviews and confirms the local changes.
2. **Never develop on `main`**: Do all work on a dedicated branch (`feat/...`, `fix/...`, `refactor/...`, `docs/...`, `chore/...`) and land via a GitHub PR with **What changed / Why / How it was tested** after CI passes.
3. **Conventional Commits**: Prefix commit messages with `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, or `test:`.
4. **`pnpm` strictly**: Never use `npm` or `yarn`, and never commit `package-lock.json`. Keep `packageManager` in `package.json` and `pnpm-lock.yaml` in sync.
5. **Green gate required**: Always run `pnpm typecheck && pnpm lint && pnpm test && pnpm build` before asking for commit confirmation.

## Architecture & Guardrails

### Mock Backend & Boot
- `src/mock-backend.mjs` is the official read-only MSW v2 mock script — **do not modify it**.
- Dev and preview servers must stay on port `3000` (upstream CORS allowlist).
- `src/main.tsx` must `await startMock()` before mounting React so initial requests are never missed.

### Data Flow, Pagination & Event Normalization
- **Server state** (`GET /api/conversations`, `GET /api/v1/shared/:id/messages`, `GET /api/v1/shared/:id/subagents/:call_id/messages`) belongs in **TanStack Query v5** (`src/api/client.ts`).
- **Client UI state** (active conversation, sidebar/panel layout, multi-tab state, compact view, dark mode) belongs in **Zustand** (`src/store/workbench-store.ts`). Keep fine-grained selectors so panel dragging does not re-render long chat lists.
- **Backward cursor pagination**: `GET /api/v1/shared/:id/messages?limit=100&cursor=` returns the **newest** page first and `next_cursor` paginates **backward** into older history. Always reverse `pages` before flattening so cross-page `tool_use_id` pairs resolve in chronological order.
- **Single normalization boundary**: All `tool_action` ↔ `tool_result` pairing, `<system_instruction>` stripping, `<question_answers>` mapping, consecutive `present` file grouping, compact-view filtering (`filterCompactTimeline`), and silent ignoring of unknown `type`/`action` must live in `src/lib/event-normalizer.ts`. Never scatter XML regexes or raw event filters in UI components.

### 3D CAD Viewer Pipeline
- `.step` / `.stp` tessellation must run off the main thread in `public/occt-step-worker.js` using `occt-import-js`. Never commit binary WASM files to Git (`public/occt/` is gitignored and synced via `scripts/copy-occt.mjs`).
- Keep `Model3DCanvas` and `model-3d-loader` dynamically imported so Three.js remains code-split out of the initial bundle.
- Every 3D viewport must remain wrapped in an `ErrorBoundary`, adapt to both light and dark themes, auto-center on bounding-box height (`targetY`), and call `dispose()` on unmount/tab switch.
- Never import hoisted phantom dependencies (e.g. `three-stdlib`); derive types via `ComponentRef<typeof ...>` or declared dependencies so strict pnpm `node_modules` stays green.

### UI & TypeScript Standards
- All UI chrome, labels, empty states, and errors are in **Simplified Chinese**; render conversation content verbatim with `react-markdown` + `remark-gfm`.
- Style with Tailwind CSS v4, Radix primitives in `src/components/ui/`, and `lucide-react`. Keep `lg:relative` on `DetailSidePanel` so the vertical resize splitter anchors to the panel edge on desktop.
- TypeScript strictness (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`) is mandatory; do not use `any`, `@ts-ignore`, or `eslint-disable` in application code.

## Testing Seams & Conventions

- Test **external observable behavior** via accessible roles and visible Chinese labels; never mock TanStack Query or Zustand internals.
- Write tests only at the two agreed seams (plus pure domain unit tests for `src/lib/event-normalizer.ts` and `src/lib/model-3d.ts`):
  1. **HTTP seam (`msw/node`)**: Render `<App />` with `renderWithProviders` (`src/test/render.tsx`) in `happy-dom` and intercept only the API endpoints via `src/test/server.ts`.
  2. **3D viewport seam**: Inject `loader` and `ViewportComponent` props into `Model3DViewer` to verify loading, toolbar toggles, camera reset, and error/retry/download fallback without WebGL.

## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.
