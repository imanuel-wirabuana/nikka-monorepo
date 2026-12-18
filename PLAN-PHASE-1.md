# Phase 1 — Supabase Table Schema, RLS, Realtime & Seed

**Goal:** Define the complete PostgreSQL / Supabase database schema for **Modules**, **Routines**, **Daily Runs**, **Step-by-Step Trace Events**, and **Output Action Audits**, following Supabase security and Postgres performance best practices.

> **Status:** Planning only (not yet applied to Supabase).

---

## 1. Schema Overview & Relationships

```mermaid
erDiagram
  modules ||--o{ routines : "1 module -> many routines"
  routines ||--o{ routine_runs : "daily cron & manual runs"
  routine_runs ||--o{ routine_run_events : "append-only trace log"
  routine_runs ||--o{ routine_run_actions : "outputSchema action audit"

  modules {
    uuid id PK
    text slug UK
    text name
    text description
    text icon
    text category
    text runner_type
    jsonb input_schema
    jsonb input_ui_spec
    jsonb output_schema
    int version
    boolean is_published
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
  }

  routines {
    uuid id PK
    uuid user_id FK
    uuid module_id FK
    text name
    text description
    jsonb input_values
    text schedule_cron
    text timezone
    boolean is_active
    timestamptz next_run_at
    timestamptz last_run_at
    timestamptz created_at
    timestamptz updated_at
  }

  routine_runs {
    uuid id PK
    uuid routine_id FK
    uuid user_id FK
    uuid module_id FK
    date run_date
    text trigger_type
    text status
    jsonb input_snapshot
    jsonb output_data
    jsonb output_spec
    timestamptz user_completed_at
    boolean is_bookmarked
    text error_code
    text error_message
    int attempt
    int max_attempts
    int duration_ms
    timestamptz started_at
    timestamptz completed_at
    timestamptz created_at
  }

  routine_run_events {
    uuid id PK
    uuid run_id FK
    text step
    text status
    text message
    jsonb metadata
    timestamptz created_at
  }

  routine_run_actions {
    uuid id PK
    uuid run_id FK
    uuid user_id FK
    text action_name
    jsonb payload
    text result_status
    timestamptz created_at
  }
```

---

## 2. Complete Supabase SQL Schema

### 2.1 Private Admin Helper & `updated_at` Trigger

> Keeps `security definer` functions in an unexposed `private` schema with `set search_path = ''` (Supabase security best practice). Uses the existing `public.user_metadatas` table (`metadata->>'role' = 'admin'` and `deleted_at is null`) already used by `apps/nikka-admin`.

```sql
-- 1. Unexposed private schema for privileged RLS helpers
create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_metadatas um
    where um.user_id = (select auth.uid())
      and um.deleted_at is null
      and um.metadata ->> 'role' = 'admin'
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- 2. Shared updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
```

---

### 2.2 Table: `public.modules`

Reusable blueprints that define:
- `input_schema` (fields + **default values** + validation rules)
- `input_ui_spec` (optional hand-authored `json-render` Spec override)
- `output_schema` (expected data shape + whitelisted **actions**)

```sql
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default 'sparkles',
  category text not null default 'general',
  runner_type text not null,
  input_schema jsonb not null default '{"version": 1, "fields": []}'::jsonb,
  input_ui_spec jsonb,
  output_schema jsonb not null default '{"version": 1, "description": "", "dataShape": {}, "actions": []}'::jsonb,
  version integer not null default 1 check (version >= 1),
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint modules_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint modules_input_schema_object check (jsonb_typeof(input_schema) = 'object'),
  constraint modules_output_schema_object check (jsonb_typeof(output_schema) = 'object')
);

create index if not exists idx_modules_published_category
  on public.modules (category, created_at desc)
  where is_published = true;

create index if not exists idx_modules_created_by
  on public.modules (created_by);

drop trigger if exists trg_modules_updated_at on public.modules;
create trigger trg_modules_updated_at
  before update on public.modules
  for each row execute function public.handle_updated_at();

alter table public.modules enable row level security;

-- Published modules visible to all authenticated users; drafts visible to admins
create policy "modules_select_published_or_admin"
  on public.modules
  for select
  to authenticated
  using (is_published = true or (select private.is_admin()));

create policy "modules_insert_admin"
  on public.modules
  for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "modules_update_admin"
  on public.modules
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "modules_delete_admin"
  on public.modules
  for delete
  to authenticated
  using ((select private.is_admin()));
```

---

### 2.3 Table: `public.routines`

User-configured instances created from a module (**1 Module → Many Routines**).

```sql
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete restrict,
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  input_values jsonb not null default '{}'::jsonb,
  schedule_cron text not null default '0 7 * * *',
  timezone text not null default 'UTC',
  is_active boolean not null default true,
  next_run_at timestamptz,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint routines_input_values_object check (jsonb_typeof(input_values) = 'object')
);

create index if not exists idx_routines_user_id
  on public.routines (user_id, created_at desc);

create index if not exists idx_routines_module_id
  on public.routines (module_id);

-- Hot index for daily cron dispatcher polling due routines
create index if not exists idx_routines_due_active
  on public.routines (next_run_at)
  where is_active = true and next_run_at is not null;

drop trigger if exists trg_routines_updated_at on public.routines;
create trigger trg_routines_updated_at
  before update on public.routines
  for each row execute function public.handle_updated_at();

alter table public.routines enable row level security;

create policy "routines_select_own_or_admin"
  on public.routines
  for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "routines_insert_own"
  on public.routines
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "routines_update_own"
  on public.routines
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "routines_delete_own"
  on public.routines
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
```

---

### 2.4 Table: `public.routine_runs`

Every scheduled daily cron execution or manual/retry run — the core traceability table.

```sql
create table if not exists public.routine_runs (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete restrict,
  run_date date not null,
  trigger_type text not null default 'cron'
    check (trigger_type in ('cron', 'manual', 'retry')),
  status text not null default 'pending'
    check (status in ('pending', 'queued', 'running', 'success', 'failed', 'timed_out', 'cancelled')),
  input_snapshot jsonb not null default '{}'::jsonb,
  output_data jsonb,
  output_spec jsonb,
  user_completed_at timestamptz,
  is_bookmarked boolean not null default false,
  error_code text,
  error_message text,
  attempt integer not null default 1 check (attempt >= 1),
  max_attempts integer not null default 3 check (max_attempts >= 1),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),

  constraint routine_runs_input_snapshot_object check (jsonb_typeof(input_snapshot) = 'object')
);

-- Guarantees idempotency: at most 1 automatic daily cron run per routine per local date
create unique index if not exists uq_routine_runs_daily_cron
  on public.routine_runs (routine_id, run_date)
  where trigger_type = 'cron';

-- Fast "My Routine" daily view per user
create index if not exists idx_routine_runs_user_date
  on public.routine_runs (user_id, run_date desc, created_at desc);

-- Fast history per routine
create index if not exists idx_routine_runs_routine_date
  on public.routine_runs (routine_id, run_date desc, created_at desc);

-- Fast background worker claiming & admin status monitoring
create index if not exists idx_routine_runs_status_created
  on public.routine_runs (status, created_at asc)
  where status in ('pending', 'queued', 'running');

create index if not exists idx_routine_runs_module_id
  on public.routine_runs (module_id);

alter table public.routine_runs enable row level security;

create policy "routine_runs_select_own_or_admin"
  on public.routine_runs
  for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

-- Users may update interaction state (e.g. user_completed_at, is_bookmarked) on their own runs;
-- cron/runner writes status/output_spec using service_role (bypasses RLS)
create policy "routine_runs_update_own"
  on public.routine_runs
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

---

### 2.5 Table: `public.routine_run_events`

Append-only execution trace log capturing every lifecycle step and diagnostic detail.

```sql
create table if not exists public.routine_run_events (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.routine_runs(id) on delete cascade,
  step text not null
    check (step in (
      'scheduled',
      'queued',
      'started',
      'runner_invoked',
      'spec_validated',
      'completed',
      'failed',
      'retry_scheduled',
      'timed_out',
      'cancelled'
    )),
  status text not null default 'info'
    check (status in ('info', 'ok', 'warn', 'error')),
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),

  constraint routine_run_events_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create index if not exists idx_routine_run_events_run_created
  on public.routine_run_events (run_id, created_at asc);

alter table public.routine_run_events enable row level security;

create policy "routine_run_events_select_own_or_admin"
  on public.routine_run_events
  for select
  to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1
      from public.routine_runs rr
      where rr.id = routine_run_events.run_id
        and rr.user_id = (select auth.uid())
    )
  );
```

---

### 2.6 Table: `public.routine_run_actions`

Audit trail of every interactive `output_schema` action triggered by the user from the `json-render` Output UI.

```sql
create table if not exists public.routine_run_actions (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.routine_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_name text not null,
  payload jsonb not null default '{}'::jsonb,
  result_status text not null default 'ok'
    check (result_status in ('ok', 'error')),
  created_at timestamptz not null default now(),

  constraint routine_run_actions_payload_object check (jsonb_typeof(payload) = 'object')
);

create index if not exists idx_routine_run_actions_run_created
  on public.routine_run_actions (run_id, created_at desc);

create index if not exists idx_routine_run_actions_user_id
  on public.routine_run_actions (user_id, created_at desc);

alter table public.routine_run_actions enable row level security;

create policy "routine_run_actions_select_own_or_admin"
  on public.routine_run_actions
  for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "routine_run_actions_insert_own"
  on public.routine_run_actions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.routine_runs rr
      where rr.id = routine_run_actions.run_id
        and rr.user_id = (select auth.uid())
    )
  );
```

---

### 2.7 Realtime Publication

```sql
alter publication supabase_realtime add table public.routine_runs;
alter publication supabase_realtime add table public.routine_run_events;
```

---

## 3. Seed Example: `ai-generate` Module

One `ai-generate` module powers multiple routines (e.g., **Horoscope Generator** and **Bible Verse of the Day**):

```sql
insert into public.modules (
  slug,
  name,
  description,
  icon,
  category,
  runner_type,
  input_schema,
  output_schema,
  is_published
) values (
  'ai-generate',
  'AI Generate',
  'Generate personalized daily content and interactive cards using AI.',
  'sparkles',
  'ai',
  'ai-generate',
  '{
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
        "description": "Supports {{topic}} and {{run_date}} placeholders.",
        "default": "Create today'\''s daily entry for {{topic}} on {{run_date}}.",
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
        "key": "language",
        "type": "string",
        "label": "Language",
        "default": "English"
      },
      {
        "key": "includeQuote",
        "type": "boolean",
        "label": "Include Highlight Quote",
        "default": true
      }
    ]
  }'::jsonb,
  '{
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
          "title": "Regenerate today'\''s entry?",
          "description": "This will create a new run for today."
        }
      }
    ]
  }'::jsonb,
  true
)
on conflict (slug) do nothing;
```

### Example Routine Instances (1 Module → 2 Routines)
- **Routine 1 — Horoscope Generator**:
  ```json
  {
    "name": "Horoscope Generator",
    "schedule_cron": "0 7 * * *",
    "timezone": "Asia/Jakarta",
    "input_values": {
      "topic": "Pisces daily horoscope",
      "promptTemplate": "Write a {{tone}} daily horoscope for {{topic}} on {{run_date}} with lucky focus and advice.",
      "tone": "mystical",
      "language": "English",
      "includeQuote": true
    }
  }
  ```
- **Routine 2 — Bible Verse of the Day**:
  ```json
  {
    "name": "Bible Verse of the Day",
    "schedule_cron": "0 6 * * *",
    "timezone": "Asia/Jakarta",
    "input_values": {
      "topic": "Daily Bible verse (ESV)",
      "promptTemplate": "Select one meaningful Bible verse for {{run_date}} with a short practical reflection.",
      "tone": "reflective",
      "language": "English",
      "includeQuote": true
    }
  }
  ```

---

## 4. Verification Checklist (When Ready to Execute)

- [ ] Run SQL against Supabase and verify with `supabase db advisors` (zero security/RLS warnings).
- [ ] Confirm non-admin users can read published `modules` and only their own `routines` / `routine_runs` / `routine_run_events` / `routine_run_actions`.
- [ ] Confirm admin users (via `public.user_metadatas`) can CRUD `modules` and read all `routine_runs`.
- [ ] Confirm `uq_routine_runs_daily_cron` blocks duplicate `cron` runs for the same `(routine_id, run_date)` while still permitting `manual` / `retry` runs.
- [ ] Confirm Realtime broadcasts `routine_runs` and `routine_run_events` updates.
