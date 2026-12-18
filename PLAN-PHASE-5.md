# Phase 5 — `apps/nikka-admin` Module Studio, `apps/nikka-pwa` Feed & Docs Sync

**Goal:** Enable admins to author and preview modules with live `json-render` testing, monitor global cron execution health & traces in `apps/nikka-admin`, bring the daily routine feed to mobile in `apps/nikka-pwa`, and update `AGENTS.md`.

---

## 1. `apps/nikka-admin` — Module Studio & Cron Trace Monitor

Use Hairline `Tabs` inside the authenticated admin shell (`Modules`, `Run Traces`):

### 1.1 Module Studio (`Modules` tab) — **Done**
- List all `modules` (draft & published) with search & `All / Live / Draft` filter + Realtime sync on `public.modules`.
- Create / Edit Module editor (`apps/nikka-admin/src/features/modules/`):
  - Metadata: `slug`, `name`, `description`, `category`, `runner_type`, `is_published`, plus 1-click **Load AI Starter** (`ai-generate`).
  - **`input_schema` editor** (Visual field builder + JSON editor with defaults) with a **live `RoutineFormRenderer` preview** right next to it so admins immediately verify how the `json-render` form looks, validates, and submits `input_values`.
  - **`output_schema` editor** (description, `dataShape` JSON + allowed `actions` with optional `islandcn` confirmation) with a **live `RoutineOutputRenderer` preview** + action log + **LLM Prompt** preview (`buildOutputSystemPrompt`).
  - Save / Publish / Unpublish / Delete actions protected via `confirmAction` and reported via `runOperation` in `islandcn`.

### 1.2 Global Cron & Trace Monitor (`Run Traces` tab)
- KPI header (`StatsBand`): Today's Total Runs, Success Rate, Pending/Running, Failed.
- Filterable `DataTable` of `routine_runs` across all users (`status`, `trigger_type`, `module`, `date`).
- Clicking any run opens a Hairline `Sheet` with:
  - `StageTimeline` of `run.events`
  - `JsonInspector` for `input_snapshot`, `output_data`, `output_spec`, and `actions`
  - Admin **Force Retry** button (`confirmAction` + `runOperation`).

---

## 2. `apps/nikka-pwa` — Mobile Daily Routine Feed

- Mobile-first daily view powered by the exact same `@workspace/render` `RoutineOutputRenderer` and Supabase React Query + Realtime hooks.
- Features:
  - Today's routine cards stacked cleanly with live status badges (`Pending`, `Running`, `Success`, `Failed`).
  - Tap a routine to view its generated `json-render` output UI and execute `output_schema` actions (`Mark Done`, `Copy`, `Bookmark`, `Regenerate`) with `islandcn` feedback.
  - Pull/button refresh + Run Now for on-demand execution.

---

## 3. Documentation & Monorepo Sync (`AGENTS.md`)

Per Mandatory Rule #0 in `AGENTS.md`:
- Document `packages/render` (`@workspace/render`), its catalog/registry exports, and `json-render` conventions.
- Document Supabase tables (`modules`, `routines`, `routine_runs` — all 3 Realtime-enabled), cron runtime, and any new environment variables.
- Document new Zustand stores and `apps/nikka`, `apps/nikka-admin`, `apps/nikka-pwa` features.

---

## 4. Verification Checklist

- [ ] Admin can create a new module, preview its `json-render` input & output UI live, publish it, and see it immediately appear in `apps/nikka`'s **Explore Modules**.
- [ ] Admin can inspect any failed or successful run's full trace timeline and trigger a retry.
- [ ] `apps/nikka-pwa` renders daily routine outputs and executes actions cleanly on mobile viewports.
- [ ] `AGENTS.md` is fully up to date with all new packages, tables, stores, and scripts.
- [ ] Root `bun run typecheck`, `bun run lint`, and `bun run build` all pass with zero errors.
