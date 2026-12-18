# Phase 3 — Background Daily Cron, Module Runner & Traceability Engine

**Goal:** Automatically execute every active user routine on its daily schedule in the background, generate validated `json-render` output specs from the module runner, handle retries cleanly, and record full step-by-step traceability (`pending → queued → running → success / failed`).

---

## 1. Execution Runtime Options

Choose one runtime before implementation (both share the exact same runner contract and Postgres tables):

### Option A — Supabase `pg_cron` + Edge Functions *(Recommended)*
- `pg_cron` job runs every **5 minutes** calling a SQL dispatcher function `public.dispatch_due_routines()`.
- `dispatch_due_routines()`:
  1. Finds active routines where `next_run_at <= now()`.
  2. Inserts a `routine_runs` row (`status = 'pending'`, `trigger_type = 'cron'`, frozen `input_snapshot = merge(module.defaults, routine.input_values)`), ignoring conflicts on `(routine_id, run_date)`.
  3. Appends a `scheduled` event to `routine_run_events`.
  4. Advances `routines.next_run_at` to the next cron occurrence in `routine.timezone`.
  5. Invokes Supabase Edge Function `execute-routine-run` via `pg_net` (or enqueues via `pgmq`).
- Also exposes an authenticated Edge Function endpoint `trigger-routine-run` so users can click **Run Now** or **Retry** from the UI.

### Option B — Cloudflare Worker (`apps/nikka-worker`)
- Cloudflare Cron Trigger (`*/5 * * * *`) runs the exact same dispatcher + runner logic using the Supabase service role key.
- Hono HTTP routes handle manual **Run Now** and **Retry** requests validated via the user's Supabase JWT.

---

## 2. Runner Pipeline (Step-by-Step Traceable)

Every execution of `executeRoutineRun(runId)` follows a deterministic state machine:

```mermaid
stateDiagram-v2
  [*] --> pending: Cron / Manual trigger
  pending --> running: Claim run (started_at)
  running --> success: Spec validated & saved
  running --> failed: Error (attempt >= max_attempts)
  running --> pending: Retry scheduled (attempt < max_attempts)
  running --> timed_out: Execution exceeded timeout
  pending --> cancelled: User cancelled
```

### Detailed Steps & Trace Events
1. **Claim Run**
   - Atomically update `routine_runs` from `pending` → `running` (`started_at = now()`).
   - Insert `routine_run_events`: `step = 'started'`, `status = 'ok'`.
2. **Load Context**
   - Fetch `module` (`runner_type`, `output_schema`) + `run.input_snapshot`.
   - Resolve runner handler from registry (`runners[module.runner_type]`).
3. **Execute Runner (`ai-generate`)**
   - Interpolate `promptTemplate` with `input_snapshot` + today's local date (`run_date`).
   - Build system prompt via `buildOutputSystemPrompt(module.output_schema)` from `@workspace/render` (`catalog.prompt()`).
   - Call configured LLM provider requesting JSON with `{ output_data, output_spec }`.
   - Insert `routine_run_events`: `step = 'runner_invoked'`, `status = 'ok'`, `metadata = { model, latencyMs, usage }`.
4. **Validate `json-render` Spec**
   - Validate `output_spec` against `@workspace/render` catalog schema and verify every action referenced in `on.press` exists in `module.output_schema.actions`.
   - If validation fails:
     - Log `step = 'spec_validated'`, `status = 'warn'` with validation errors.
     - Fall back to a deterministic Hairline `RoutineCard` spec built from `output_data` so the user still gets a clean rendered card (never broken UI).
   - Otherwise log `step = 'spec_validated'`, `status = 'ok'`.
5. **Finalize**
   - Update `routine_runs`: `status = 'success'`, `output_data`, `output_spec`, `completed_at = now()`, `duration_ms`.
   - Update `routines.last_run_at = now()`.
   - Insert `routine_run_events`: `step = 'completed'`, `status = 'ok'`.
6. **Error & Retry Handling**
   - On failure: log `step = 'failed'`, `status = 'error'`, `metadata = { error_code, error_message }`.
   - If `attempt < max_attempts`: increment `attempt`, schedule retry (`status = 'pending'`), log `step = 'retry_scheduled'`.
   - Else: set `status = 'failed'`, `error_code`, `error_message`, `completed_at = now()`.

---

## 3. Extending to Future Module Runners

Because execution dispatches on `module.runner_type`, adding new module types later requires zero schema changes:
- `ai-generate` (Phase 3 initial runner — Horoscope, Bible Verse, Daily Journal Prompt, Vocabulary Word, etc.)
- `http-fetch` (future — weather, stocks, RSS, custom webhook)
- `static-checklist` (future — habit checklist routines)

---

## 4. Verification Checklist

- [ ] Due routines are picked up by the cron dispatcher and create exactly 1 `cron` run per `(routine_id, run_date)`.
- [ ] Running **Horoscope Generator** and **Bible Verse of the Day** (both using `ai-generate`) produces distinct, valid `output_spec` JSON trees.
- [ ] Simulated LLM failure records `failed` / `retry_scheduled` events in `routine_run_events` and surfaces `error_message` on `routine_runs`.
- [ ] Manual **Run Now** and **Retry** endpoints work and stream live status updates via Supabase Realtime.
