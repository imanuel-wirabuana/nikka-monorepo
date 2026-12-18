# Phase 4 — `apps/nikka` Desktop Web UI (**Done**)

**Goal:** Wire up the **Explore Modules** and **My Routine** tabs in `apps/nikka` so users can browse modules, create multiple routines per module via `json-render` input forms, interact with daily `json-render` output UIs, and inspect full run traceability — strictly within the single-viewport shell.

---

## 1. Layout & Single-Viewport Architecture

`apps/nikka` remains strictly `h-dvh w-full overflow-hidden flex flex-col`:
- Top `AppHeader` (with center clearance for `islandcn`) + Hairline `Tabs` (`My Routine`, `Explore Modules`, `Settings`).
- Main tab panel uses Hairline **`SplitPane`** (`min-h-0 flex-1 overflow-hidden`) with bounded internal scroll panes where needed — never page overflow.

---

## 2. State Management

### Zustand Stores (`apps/nikka/src/stores/`)
- `use-nav-store.ts` (existing) — `activeTab` (`"my-routine" | "explore-modules" | "settings"`).
- `use-routine-ui-store.ts` (new) — client UI state:
  - `selectedModuleId: number | null`
  - `selectedRoutineId: number | null`
  - `selectedRunId: number | null`
  - `selectedDate: string` (ISO `YYYY-MM-DD`, defaults to today)
  - `inspectorMode: "output" | "trace" | "edit"`

### TanStack React Query + Supabase Realtime (`apps/nikka/src/features/*/hooks/`)
- `useModulesQuery()` — fetches published `modules` + Realtime subscription on `public.modules`.
- `useRoutinesQuery()` — fetches user's `routines` joined with `modules` + Realtime subscription on `public.routines`.
- `useRoutineRunsQuery(date)` — fetches today's (or selected date's) `routine_runs` (including `events` & `actions` JSONB) + Realtime subscription on `public.routine_runs` to invalidate queries and push `islandcn` notifications when a background run finishes or fails.
- Mutations: `useCreateRoutine`, `useUpdateRoutine`, `useDeleteRoutine`, `useTriggerRunNow`, `useExecuteOutputAction`.

---

## 3. Tab 1: **Explore Modules** (Create Routine Flow)

- **Left Pane**: Search (`SearchInput`), category filter (`FilterBar` / `PillSelect`), and list of published modules (showing icon, name, description, and how many routines the user already created from this module).
- **Right Pane**: Selected Module detail + **Create Routine** builder:
  - Routine metadata fields: `Routine Name`, `Description`, `Daily Schedule` (`CronInput`), `Timezone` (`TimezonePicker`).
  - Module parameters rendered dynamically by **`RoutineFormRenderer`** from `@workspace/render` using `module.input_schema` (pre-filled with `default` values).
  - Submit triggers `runOperation` in `islandcn` (`"Creating Horoscope Generator..."` → `"Routine created"`), optionally offers **"Run Now"** immediately, and switches to **My Routine**.

---

## 4. Tab 2: **My Routine** (Daily Feed, Output Actions & Traceability)

- **Left Pane**:
  - Compact date switcher (`DatePicker` / Prev-Next day) + summary stats (`StatsBand` / `StatusCapsule` counts: `Success`, `Pending`, `Running`, `Failed`).
  - List of user's routines for the selected date showing:
    - Routine name & module badge (e.g., `Horoscope Generator` · `AI Generate`, `Bible Verse of the Day` · `AI Generate`).
    - Live status indicator (`RunPulse` when running, `StatusCapsule` for `pending` / `success` / `failed`).
    - Quick actions: **Run Now** / **Retry** (`ActionButton`).
- **Right Pane** (switches cleanly via `SegmentedControl`: `Output` | `Trace` | `Edit`):
  - **`Output` view**:
    - Renders `run.output_spec` via **`RoutineOutputRenderer`** (`@workspace/render`).
    - Wires all `output_schema.actions` (`mark_complete`, `copy_content`, `regenerate`, `bookmark`, etc.):
      - Appends the action record into `routine_runs.actions` & updates `is_bookmarked` / `completed_at` where applicable.
      - Reports every action through `islandcn` (`notifyOperation` / `runOperation` / `confirmAction`).
    - Shows clean Hairline `EmptyState` / `ThinkingIndicator` when `pending` or `running`, or `Alert` + **Retry** button when `failed`.
  - **`Trace` view (Traceability Inspector)**:
    - Displays run metadata (`id`, `trigger_type`, `status`, `created_at`, `completed_at`).
    - Renders `run.events` using Hairline **`StageTimeline`** / **`TraceStrip`**.
    - Expandable **`JsonInspector`** tabs for `input_snapshot`, `output_data`, `output_spec`, and `actions`.
  - **`Edit` view**:
    - Reuses **`RoutineFormRenderer`** pre-populated with `routine.input_values` to update inputs, toggle active/paused, or delete routine (via `confirmAction`).

---

## 5. `islandcn` Integration Rules

- Every mutation (create/edit/delete routine, Run Now, Retry, Mark Done, Regenerate, Copy) uses `@workspace/island`.
- When Realtime detects a `routine_runs` transition to `success` or `failed` while the user has `apps/nikka` open, trigger `notifyOperation` (`alert: true`, auto-dismiss `3000ms`).
- Deleting a routine or regenerating an existing completed run uses `confirmAction`.

---

## 6. Verification Checklist

- [x] No vertical or horizontal page scroll on `apps/nikka` across standard desktop viewports.
- [x] User can create 2+ routines from the same `ai-generate` module (e.g. Horoscope + Bible Verse) with defaults pre-populated.
- [x] Selecting a routine renders its `json-render` output UI with working Hairline action buttons.
- [x] Trace view accurately shows every status transition (`pending → running → success/failed`) and JSON snapshots.
- [x] `bun run typecheck`, `bun run lint`, and `bun run build` pass cleanly.
