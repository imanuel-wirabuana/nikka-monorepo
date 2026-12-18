# Nikka — Complete Flow Architecture Plan

This is the master plan for Nikka's end-to-end **Modules → Routines → `json-render` Generative UI → Daily Cron & Traceability** architecture.

Each implementation phase is broken down into its own detailed markdown document in the repository root:

| Phase | Document | Scope |
| :--- | :--- | :--- |
| **Phase 1** | [`PLAN-PHASE-1.md`](./PLAN-PHASE-1.md) | Supabase Postgres table schema (`modules`, `routines`, `routine_runs`, `routine_run_events`, `routine_run_actions`), RLS, Realtime, and `ai-generate` seed. |
| **Phase 2** | [`PLAN-PHASE-2.md`](./PLAN-PHASE-2.md) | `@workspace/render` — `json-render` (`@json-render/core` + `@json-render/react`) catalog & Hairline UI component registry for Input Forms & Output Generative UI. |
| **Phase 3** | [`PLAN-PHASE-3.md`](./PLAN-PHASE-3.md) | Background Daily Cron dispatcher, extensible Module Runner (`ai-generate` + `catalog.prompt()`), retries, and append-only traceability. |
| **Phase 4** | [`PLAN-PHASE-4.md`](./PLAN-PHASE-4.md) | `apps/nikka` single-viewport desktop UI — **Explore Modules** (create routines via `json-render` input form) and **My Routine** (daily outputs, actions, trace inspector). |
| **Phase 5** | [`PLAN-PHASE-5.md`](./PLAN-PHASE-5.md) | `apps/nikka-admin` Module Studio + global Cron/Trace Monitor, `apps/nikka-pwa` mobile daily feed, and final `AGENTS.md` sync. |

---

## Core Flow Summary

1. **Modules (`modules`)** define two core schemas:
   - **`input_schema`** — configurable parameters with **default values**, validation rules, and optional `input_ui_spec`.
   - **`output_schema`** — expected output data shape and **whitelisted interactive actions** (e.g., `mark_complete`, `copy_content`, `regenerate`, `bookmark`).
2. **Routines (`routines`)** are instantiated from Modules (**1 Module → Many Routines**).
   - Example: a single `ai-generate` module powers both a **Horoscope Generator** routine and a **Bible Verse of the Day** routine using different `input_values` and schedules.
3. **Generative UI via [`json-render.dev`](https://json-render.dev/)**:
   - **Input Forms** (routine creation/editing) are rendered from `input_schema` using `@json-render/react` (`$bindState`, `useBoundProp`, `ValidationProvider`, `VisibilityProvider`) backed exclusively by `@workspace/hairline` components.
   - **Output Views** (daily routine results) are rendered from validated `json-render` specs produced by the module runner using `catalog.prompt()`, with interactive `output_schema` actions wired through `ActionProvider` and reported via `islandcn`.
4. **Background Daily Cron & Full Traceability**:
   - Active routines execute daily on schedule, producing immutable `routine_runs` records (`pending`, `queued`, `running`, `success`, `failed`, `timed_out`, `cancelled`), append-only `routine_run_events` step traces, and `routine_run_actions` audit logs.

```mermaid
flowchart LR
  M["Module<br/>input_schema (defaults)<br/>output_schema (actions)"] -->|"1 -> Many"| F["json-render Input Form<br/>(Hairline UI)"]
  F --> R1["Routine: Horoscope"]
  F --> R2["Routine: Bible Verse"]
  R1 --> CRON["Daily Cron"]
  R2 --> CRON
  CRON --> RUN["Module Runner + Trace Log"]
  RUN --> DB[("Supabase Postgres + Realtime")]
  DB --> OUT["json-render Output UI<br/>(Hairline UI + Actions)"]
  OUT --> ISLAND["islandcn Feedback + Action Audit"]
```

---

## Non-Negotiable Repo Conventions

- **Hairline UI First**: Every `json-render` registry component and app view uses `@workspace/hairline/components/*` and `@workspace/hairline/icons/*`.
- **Zustand for Client State**: UI orchestration and selection state live in Zustand v5 stores; server state uses TanStack React Query v5 + Supabase Realtime.
- **`islandcn` for All Operations**: All mutations, async runs, retries, and output actions surface feedback via `@workspace/island` (`runOperation`, `notifyOperation`, `confirmAction`).
- **Single-Viewport `apps/nikka`**: All desktop views stay strictly inside `h-dvh w-full overflow-hidden flex flex-col` with bounded internal panes (`min-h-0`).

---

## Open Decisions to Confirm

1. **Background Cron Runtime (Phase 3)**: Supabase `pg_cron` + Edge Functions *(recommended)* vs. Cloudflare Worker (`apps/nikka-worker`).
2. **AI Provider for `ai-generate` (Phase 3)**: Gemini API, OpenAI, Anthropic, or Vercel AI SDK.
