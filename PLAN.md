# Nikka — Complete Flow Architecture Plan

This is the master plan for Nikka's end-to-end **Modules → Routines → `json-render` Generative UI → Daily Cron & Traceability** architecture.

Each implementation phase is tracked in its own markdown file at the repository root:

| Phase | Status | Document | Scope |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Done** | [`PLAN-PHASE-1.md`](./PLAN-PHASE-1.md) | Supabase 3-table schema (`public.modules`, `public.routines`, `public.routine_runs` with `bigint` IDs, JSONB `events`/`actions`, admin-only `modules` RLS, and **all 3 tables Realtime-enabled**). |
| **Phase 2** | **Done** | [`PLAN-PHASE-2.md`](./PLAN-PHASE-2.md) | `@workspace/render` — `json-render` (`@json-render/core` + `@json-render/react`) catalog & Hairline UI component registry for Input Forms & Output Generative UI. |
| **Phase 3** | **Next** | [`PLAN-PHASE-3.md`](./PLAN-PHASE-3.md) | Background Daily Cron dispatcher, extensible Module Runner (`ai-generate` + `catalog.prompt()`), retries, and `events` JSONB traceability. |
| **Phase 4** | **Done** | [`PLAN-PHASE-4.md`](./PLAN-PHASE-4.md) | `apps/nikka` single-viewport desktop UI — **Explore Modules** (create routines via `json-render` input form), **My Routine** (daily outputs, actions, trace inspector, configure), and **Settings**. |
| **Phase 5** | Pending | [`PLAN-PHASE-5.md`](./PLAN-PHASE-5.md) | `apps/nikka-admin` Module Studio + global Cron/Trace Monitor, `apps/nikka-pwa` mobile daily feed, and `AGENTS.md` sync. |

---

## Core Flow Summary

1. **Modules (`public.modules`)** — created & managed by **admins only**:
   - **`input_schema`** (`jsonb`) — configurable parameters with **default values** and validation rules.
   - **`output_schema`** (`jsonb`) — expected output data shape and **whitelisted interactive actions** (e.g., `mark_complete`, `copy_content`, `regenerate`, `bookmark`).
2. **Routines (`public.routines`)** — created by users (**1 Module → Many Routines**):
   - Example: a single `ai-generate` module powers both a **Horoscope Generator** routine and a **Bible Verse of the Day** routine with different `input_values`, `schedule_cron`, and `timezone`.
3. **Generative UI via [`json-render.dev`](https://json-render.dev/)**:
   - **Input Forms** (routine creation/editing) are rendered from `input_schema` using `@json-render/react` (`$bindState`, `useBoundProp`, `ValidationProvider`, `VisibilityProvider`) backed exclusively by `@workspace/hairline` components.
   - **Output Views** (daily routine results) are rendered from `routine_runs.output_spec` produced by the module runner using `catalog.prompt()`, with `output_schema` actions wired through `ActionProvider`, persisted into `routine_runs.actions`, and reported via `islandcn`.
4. **Background Daily Cron & Full Traceability (`public.routine_runs`)**:
   - Active routines execute daily on schedule, updating `status` (`pending`, `queued`, `running`, `success`, `failed`, `timed_out`, `cancelled`), appending step traces into `routine_runs.events`, and pushing live updates via **Supabase Realtime** (enabled on all 3 tables).

```mermaid
flowchart LR
  M["public.modules (Admin)<br/>input_schema (defaults)<br/>output_schema (actions)"] -->|"1 -> Many"| F["json-render Input Form<br/>(Hairline UI)"]
  F --> R1["Routine: Horoscope"]
  F --> R2["Routine: Bible Verse"]
  R1 --> CRON["Daily Cron"]
  R2 --> CRON
  CRON --> RUN["Module Runner + events[] trace"]
  RUN --> DB[("Supabase Postgres<br/>(All 3 tables Realtime)")]
  DB --> OUT["json-render Output UI<br/>(Hairline UI + actions[])"]
  OUT --> ISLAND["islandcn Feedback"]
```

---

## Non-Negotiable Repo Conventions

- **Hairline UI First**: Every `json-render` registry component and app view uses `@workspace/hairline/components/*` and `@workspace/hairline/icons/*`.
- **Zustand for Client State**: UI orchestration and selection state live in Zustand v5 stores; server state uses TanStack React Query v5 + Supabase Realtime cache invalidation.
- **`islandcn` for All Operations**: All mutations, async runs, retries, and output actions surface feedback via `@workspace/island` (`runOperation`, `notifyOperation`, `confirmAction`).
- **Single-Viewport `apps/nikka`**: Desktop views stay strictly inside `h-dvh w-full overflow-hidden flex flex-col` with bounded internal panes (`min-h-0`).
- **Strict SoC**: `App / Shell` → `UI Components` → `Hooks (React Query / Island) & Stores (Zustand)` → `Services (Supabase)` → `Lib & Types`.

---

## Current App Status vs. Next Step

- **Done:** Auth, **Phase 1 Supabase 3-table Realtime schema**, **Phase 2 `@workspace/render` (`json-render` + Hairline UI)**, **Admin Module Studio (`apps/nikka-admin`)**, and **Phase 4 `apps/nikka` Main Web App** (**Explore Modules**, **My Routine**, **Settings**).
- **Next (Phase 3):** Implement Background Daily Cron dispatcher & `ai-generate` module runner so queued/scheduled `routine_runs` execute automatically and populate `output_data` + `output_spec` + `events[]`.
- **Open Decisions (needed before Phase 3):**
  1. **Background Cron Runtime**: Supabase `pg_cron` + Edge Functions *(recommended)* vs. Cloudflare Worker (`apps/nikka-worker`).
  2. **AI Provider for `ai-generate`**: Gemini API, OpenAI, Anthropic, or Vercel AI SDK.
