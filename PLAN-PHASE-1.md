# Phase 1 — Supabase Table Schema, RLS & Realtime (**Done**)

**Status:** Completed by user in Supabase. All 3 tables (`public.modules`, `public.routines`, `public.routine_runs`) are created, RLS-protected (only admins can create/manage `modules`), and **Realtime-enabled**.

---

## 1. Finalized 3-Table Schema

```mermaid
erDiagram
  modules ||--o{ routines : "1 module -> many routines"
  routines ||--o{ routine_runs : "daily cron & manual runs"

  modules {
    bigint id PK
    text slug UK
    text name
    text description
    text category
    text runner_type
    jsonb input_schema
    jsonb output_schema
    boolean is_published
    timestamptz created_at
    timestamptz updated_at
  }

  routines {
    bigint id PK
    uuid user_id
    bigint module_id FK
    text name
    jsonb input_values
    text schedule_cron
    text timezone
    boolean is_active
    timestamptz next_run_at
    timestamptz created_at
    timestamptz updated_at
  }

  routine_runs {
    bigint id PK
    bigint routine_id FK
    uuid user_id
    date run_date
    text status
    text trigger_type
    jsonb input_snapshot
    jsonb output_data
    jsonb output_spec
    jsonb events
    jsonb actions
    boolean is_bookmarked
    timestamptz completed_at
    timestamptz created_at
  }
```

---

## 2. Embedded JSONB Contracts

### `modules.input_schema` (Defaults + Validation)
```json
{
  "version": 1,
  "fields": [
    {
      "key": "topic",
      "type": "string",
      "label": "Topic",
      "placeholder": "e.g. Pisces daily horoscope or Daily Bible verse",
      "default": "",
      "required": true,
      "minLength": 2
    },
    {
      "key": "promptTemplate",
      "type": "prompt",
      "label": "Prompt Instructions",
      "default": "Create today's daily entry for {{topic}} on {{run_date}}.",
      "required": true
    },
    {
      "key": "tone",
      "type": "select",
      "label": "Tone",
      "default": "concise",
      "options": [
        { "label": "Concise", "value": "concise" },
        { "label": "Inspiring", "value": "inspiring" },
        { "label": "Mystical", "value": "mystical" },
        { "label": "Reflective", "value": "reflective" }
      ]
    },
    {
      "key": "includeQuote",
      "type": "boolean",
      "label": "Include Highlight Quote",
      "default": true
    }
  ]
}
```

### `modules.output_schema` (Data Shape + Allowed Actions)
```json
{
  "version": 1,
  "description": "Structured daily AI card with interactive actions.",
  "dataShape": {
    "title": "string",
    "subtitle": "string?",
    "quote": "string?",
    "body": "string",
    "tags": "string[]"
  },
  "actions": [
    { "name": "mark_complete", "label": "Mark Done", "variant": "primary" },
    { "name": "copy_content", "label": "Copy", "variant": "secondary" },
    { "name": "bookmark", "label": "Save", "variant": "ghost" },
    {
      "name": "regenerate",
      "label": "Regenerate",
      "variant": "ghost",
      "confirm": {
        "title": "Regenerate today's entry?",
        "description": "This will create a new run for today."
      }
    }
  ]
}
```

### `routine_runs.events` (Append-Only Trace Array)
Each entry appended as the background cron / runner progresses:
```json
[
  { "step": "scheduled", "status": "info", "message": "Queued by daily cron", "at": "2026-12-18T00:00:00Z", "metadata": {} },
  { "step": "started", "status": "ok", "message": "Runner claimed job", "at": "2026-12-18T00:00:01Z", "metadata": { "attempt": 1 } },
  { "step": "runner_invoked", "status": "ok", "message": "AI response received", "at": "2026-12-18T00:00:04Z", "metadata": { "latencyMs": 2840 } },
  { "step": "spec_validated", "status": "ok", "message": "json-render spec passed catalog validation", "at": "2026-12-18T00:00:04Z", "metadata": {} },
  { "step": "completed", "status": "ok", "message": "Run finished", "at": "2026-12-18T00:00:04Z", "metadata": { "durationMs": 3120 } }
]
```

### `routine_runs.actions` (User Interaction Audit Array)
Each entry appended when the user triggers an `output_schema` action in the UI:
```json
[
  { "action": "copy_content", "payload": {}, "status": "ok", "at": "2026-12-18T01:12:00Z" },
  { "action": "mark_complete", "payload": {}, "status": "ok", "at": "2026-12-18T01:12:15Z" }
]
```

---

## 3. Realtime Subscriptions Enabled

All 3 tables broadcast `postgres_changes`:
- `public.modules` → **Explore Modules** updates live when an admin publishes/edits a module in `apps/nikka-admin`.
- `public.routines` → **My Routine** stays synced across desktop (`apps/nikka`) and mobile (`apps/nikka-pwa`).
- `public.routine_runs` → Live `pending → running → success/failed` status transitions + `events` / `actions` updates push immediately to the UI and `islandcn`.
