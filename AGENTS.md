# AGENTS.md

This file is the source of truth for AI agents and contributors working in the **Nikka** monorepo.

---

## Mandatory Rules

### 0. Always Keep `AGENTS.md` Up to Date (Living Document)
- **Whenever the project evolves**, you MUST update `AGENTS.md` as part of the same task.
- Update this file whenever you:
  - Add, rename, or remove apps, packages, routes, or major features.
  - Add or change Zustand stores, `islandcn` activities, Supabase tables/hooks, or environment variables.
  - Introduce new scripts, tooling, conventions, or architectural patterns.
- Keep descriptions factual and aligned with the actual files in the repository.

### 1. Always Utilize Hairline UI Components
- **Always** use components from `@workspace/hairline/components/*` (Hairline UI), icons from `@workspace/hairline/icons/*` (static & `live-*` animated icons, or `lucide-react` when needed), and the mascot from `@workspace/hairline/mascot` for all UI elements instead of hand-rolling custom primitives or introducing competing UI libraries.
- Consult [`packages/hairline/COMPONENTS.md`](packages/hairline/COMPONENTS.md) for the complete catalog of installed Hairline UI components, live animated icons, static icons, and mascot exports.
- If a newly released Hairline UI component is needed, install or update it into `packages/hairline` (and update `packages/hairline/COMPONENTS.md`):
  ```bash
  bunx --bun shadcn@latest add @hairline/<component> -c packages/hairline
  ```
- Only fall back to `@workspace/ui/components/*` (shadcn/ui `base-luma`) if Hairline UI does not provide a required primitive. Continue using `@workspace/ui` for shared theme styles (`globals.css`), hooks (`useDetectDevice`, etc.), and `islandcn`.

### 2. Prioritize Utilizing Zustand When State Is Needed
- Whenever client-side, cross-component, or shared UI/domain state is needed, **prioritize Zustand (`zustand` v5)** over prop-drilling or new React Context providers.
- Follow the store pattern in `packages/island/src/stores/` (`create<StoreState>((set, get) => ...)`).
- Use atomic selectors (`useStore((s) => s.field)`) in React components to minimize re-renders, and call `useStore.getState()` inside callbacks/effects when subscribing is unnecessary.
- Use `@tanstack/react-query` for remote/server state and Zustand for client/app/UI orchestration state.

### 3. Always Utilize `islandcn` for All Operations (Toast-Like Behavior)
- **All user-facing operations** (mutations, async requests, auth sign-in/sign-up/sign-out, saves, errors, warnings, confirmations, background tasks, and status updates) MUST report feedback through **islandcn** (`@workspace/island` / `@workspace/ui/lib/island`) rather than standard toasts (`packages/ui/src/components/toast.tsx`), browser `alert()`, or silent state changes.
- **Toast-like behavior requirements:**
  - Trigger operations through `useIslandStore` (or a dedicated Zustand-backed activity mounted under `IslandStoreBridge`).
  - **Predefined `islandcn` activities MUST be reusable:** Always reuse or cleanly extend an existing predefined activity (such as `ConfirmationActivity` or `OperationActivity`) before creating a new one. Only add a new predefined activity in `@workspace/island` (Zustand store in `packages/island/src/stores/`, headless activity in `packages/island/src/activities/`, mounted in `IslandStoreBridge`, exported from `@workspace/island`, and documented in `AGENTS.md`) when a genuinely distinct, reusable interaction pattern emerges across apps — avoid one-off or single-page activities.
  - Surface immediate feedback on start/completion/error using `alert: true` so the island briefly expands to notify the user and then settles cleanly.
  - Auto-dismiss completed/transient operation notifications after a short delay (e.g., `2500ms–3500ms`) via `end(id)`, while also supporting manual dismissal or interactive actions in the expanded view when appropriate.
  - **Split & Queuing conventions:**
    - `islandcn` automatically splits when 2 activities run concurrently (highest `priority` → attached pill; next → `62.18 pt` detached capsule).
    - **Let 3+ concurrent activities queue natively** in `islandcn` (leave `group` unset unless strict single-slot handoff is explicitly desired) — queued activities stay live in `island.activities`, alert briefly on `alert: true`, and automatically promote into the split as higher-priority/earlier activities finish.
    - Use `ISLAND_PRIORITY` from `@workspace/island` (`CONFIRMATION: 100`, `ONGOING: 20`, `OPERATION: 10`, `IDLE: 0`) so wider trailing content sits in the attached pill and compact 1–2 char / icon trailing content sits in the detached capsule. Always provide a crisp single-icon `minimal` fallback.
  - Always apply the `dark` class to rendered island slot content so shadcn/ui CSS variables (`text-foreground`, `text-muted-foreground`, `bg-muted`, `var(--primary)`, etc.) render with proper contrast on the dark island pill.

### 4. Single-Viewport Only (`apps/nikka` Web View, No Page Overflow)
- **`apps/nikka` MUST fit strictly within a single viewport** (`h-dvh w-full overflow-hidden flex flex-col`) with `body` locked to `overflow-hidden` in `apps/nikka/index.html` — never allow document/page-level scrolling or overflow.
- All layout children inside the shell must use `min-h-0` and `overflow-hidden` (bounded internal scrolling inside a specific sub-pane is only allowed when explicitly required, never overflowing the outer viewport).
- Always reserve top-center clearance in the header for the `islandcn` viewport Dynamic Island pill so header controls never collide with active or expanded island states.

### 5. Use Tabs for Navigation (`apps/nikka`)
- Primary navigation in `apps/nikka` MUST use Hairline UI tabs (`@workspace/hairline/components/tabs` or `@workspace/hairline/components/liquid-tabs`) rather than sidebars or multi-page scrolling layouts.
- Manage active tab state in a Zustand store (`apps/nikka/src/stores/use-nav-store.ts`) per Rule #2.

### 6. Strictly Enforce Separation of Concerns (SoC) Architecture
- **Strict Layer Boundaries (No Cross-Layer Leakage):**
  - **UI / Presentation (`components/`, `features/<name>/components/`):** Purely declarative rendering and event delegation. MUST NOT call Supabase (`supabase.from(...)`), `fetch`, browser redirects, or `islandcn` side effects directly.
  - **Orchestration / Hooks (`hooks/`, `features/<name>/hooks/`):** Bridge UI to remote state via **`@tanstack/react-query`** (`useQuery` for reads, `useMutation` for writes — never raw `useEffect` + `useState` fetching), client state via **Zustand**, and user feedback via **`@workspace/island`** (`runOperation`, `confirmAction`).
  - **Client State (`stores/`, `features/<name>/stores/`):** Focused Zustand v5 stores strictly for client/UI orchestration state — zero JSX and zero direct UI rendering.
  - **Data Access / Services (`services/`, `features/<name>/services/`):** Pure TypeScript modules encapsulating all Supabase queries, mutations, realtime subscriptions, and external API calls. Zero React imports, zero JSX, and zero UI/`islandcn` calls.
  - **Domain Logic & Pure Utilities (`lib/`, `utils/`, `types/`):** Framework-agnostic pure functions, formatters, validators, constants, query-key factories, and types — zero React hooks or side effects.
  - **Composition Roots (`App.tsx`, `main.tsx`):** Thin wiring layers only (providers, top-level gating, mounting feature shells) — no inline business logic, data fetching, or orchestration.
- **Strict One-Way Dependency Flow:**
  - `Shell / App` → `UI Components` → `Hooks (React Query / Island) & Stores (Zustand)` → `Services (Supabase/API)` → `Lib & Types`
  - Lower layers MUST NEVER import from higher layers.
- **Feature Modularity & Single Responsibility:**
  - Organize growing domains under `src/features/<feature>/` (`components/`, `hooks/`, `services/`, `stores/`, `types.ts`) and keep every file, hook, and component focused on a single responsibility.

---

## Current Project State

### Tech Stack & Tooling
- **Monorepo:** Turborepo (`turbo`) + Bun workspaces (`bun@1.4.2`, catalog dependencies in root `package.json`)
- **Framework:** React `19.3.1`, Vite `8`, TypeScript `~6.0.2`
- **Styling & UI:** Tailwind CSS `v4` (`@tailwindcss/vite`), Hairline UI (`@workspace/hairline` — primary UI components, static/live icons & WebGL2 mascot), shadcn/ui (`@workspace/ui` — `base-luma` theme tokens, hooks, `islandcn`, and fallback primitives), `lucide-react`, `@fontsource-variable/outfit`
- **State & Data:** Zustand `v5`, TanStack React Query `v5`
- **Backend / Auth:** Supabase (`@supabase/supabase-js` `v2`)
- **Generative UI:** `json-render` (`@json-render/core`, `@json-render/react`) + `zod` wrapped with Hairline UI in `@workspace/render`
- **Dynamic Island:** `islandcn` core engine (`@workspace/ui/lib/island`) bridged to Zustand (`@workspace/island`)
- **Code Quality:** ESLint `v10`, Prettier (`prettier-plugin-tailwindcss`)

### Workspace Structure

```text
nikka/
├── apps/
│   ├── nikka/           # Main desktop web app (port 5173)
│   ├── nikka-admin/     # Admin web app (port 5174)
│   └── nikka-pwa/       # Mobile Progressive Web App (port 5175)
├── packages/
│   ├── auth/            # @workspace/auth — Supabase AuthProvider, useAuth, AuthCard
│   ├── hairline/        # @workspace/hairline — Hairline UI free components, static/live icons & WebGL2 mascot
│   ├── island/          # @workspace/island — Zustand island bridge, stores & activities
│   ├── render/          # @workspace/render — json-render Hairline catalog, registry & routine form/output renderers
│   └── ui/              # @workspace/ui — shadcn/ui components, hooks, globals.css, islandcn core
├── .env                 # Shared root env (loaded by all apps via Vite envDir: "../..")
├── package.json         # Root scripts & Bun workspace catalog
└── turbo.json           # Turborepo task pipeline
```

### Apps

1. **`apps/nikka`** (`http://localhost:5173`)
   - Main desktop web application — strictly single-viewport (`h-dvh overflow-hidden`, `body.overflow-hidden`).
   - Detects mobile devices via `useDetectDevice()` and renders `MobileRedirectPage` on mobile (prompts **Go to Nikka PWA** inside `islandcn` via `confirmAction` with `allowUnauthenticated: true`).
   - Auth-gated via `@workspace/auth` (`AuthCard` when signed out); sign-out orchestrated via `src/hooks/use-sign-out.ts` (`useMutation` + `confirmAction`).
   - Authenticated shell features a fixed-height `AppHeader` (`BrandLogo` using Hairline `LiveGenerateIcon`, `TextMorph`, and `Badge`, plus compact `Avatar` `DropdownMenu` with theme toggle, Settings, and Sign Out via `confirmAction`, with top-center clearance for `islandcn`) and Zustand-backed Hairline `Tabs` navigation (`useNavStore`) across:
     - **My Routine** (`src/features/routines/`): Consumer-friendly full-width masonry card grid (`RoutineMasonryCard` with Hairline `StatusCapsule`, `RelativeTime`, inline output previews, friendly `"Daily · 7:00 AM"` schedule via `lib/schedule-utils.ts`, and quick Generate) backed by pure `services/routines.service.ts` (CRUD + Realtime on `public.routines` & `public.routine_runs`), Zustand store `stores/use-routine-workspace-store.ts`, and React Query + Realtime hooks. Clicking any card opens a Hairline `Sheet` drawer (`RoutineDetailPane`) with 2 everyday tabs: **Today** (`RoutineOutputRenderer` + `output_schema` actions persisted into `routine_runs.actions`) and **Edit** (`DailyTimePicker` + `RoutineFormRenderer` + pause/delete).
     - **Explore Modules** (`src/features/modules/`): Clean consumer masonry card grid (`ModuleMasonryCard` with icon, title, category, plain description, and routine count) backed by `services/published-modules.service.ts` + Realtime on `public.modules`; clicking any module card opens a Hairline `Sheet` drawer (`CreateRoutinePanel`) with routine name, `DailyTimePicker` (auto-converting to daily cron + browser timezone), and `RoutineFormRenderer` pre-filled with module defaults.
     - **Settings** (`src/features/settings/`): Clean account, Light/Dark/System appearance switcher, and Sign Out panel.

2. **`apps/nikka-admin`** (`http://localhost:5174`)
   - Admin dashboard application featuring the **Module Studio** (`src/features/modules/`).
   - Auth-gated via `@workspace/auth` plus role verification via `src/hooks/use-is-admin.ts` (`useQuery` + realtime cache sync backed by pure `src/services/user-metadata.service.ts`), with sign-out (`useAdminSignOut` via `useMutation` + `confirmAction`) and non-admin prompt (`useNotAdminPrompt`) separated from presentational views.
   - `user-metadata.service.ts` queries Supabase table `public.user_metadatas` (`user_id`, `metadata.role === "admin"`, `deleted_at IS NULL`) and subscribes to realtime `postgres_changes` for live role updates. Non-admin users see `NotAdminPage`, which presents **Go to Nikka** and **Sign Out** actions inside `islandcn` via `confirmAction`.
   - **Module Studio** (`src/features/modules/`): 3-pane single-viewport studio (**Module List** | **Visual/JSON Schema Editor** | **Live `json-render` Preview**) backed by pure `services/modules.service.ts` (CRUD + Realtime on `public.modules`), Zustand store `stores/use-module-studio-store.ts`, React Query hooks (`use-modules-query.ts`, `use-module-mutations.ts` with `islandcn` `runOperation`/`confirmAction`), and `@workspace/render` (`RoutineFormRenderer`, `RoutineOutputRenderer`, `buildOutputSystemPrompt`). Includes a 1-click **Load AI Starter** (`ai-generate`) preset.

3. **`apps/nikka-pwa`** (`http://localhost:5175`)
   - Mobile Progressive Web App (`public/manifest.webmanifest`).
   - Detects non-mobile devices via `useDetectDevice()` and renders `DesktopRedirectPage` on desktop (orchestrated via `useDesktopRedirect` prompting **Go to Nikka Web** inside `islandcn` via `confirmAction` with `allowUnauthenticated: true`).
   - Auth-gated via `@workspace/auth` (Sign Out orchestrated via `useSignOut` using `useMutation` + `@workspace/island`'s `confirmAction`).

> **Note:** `README.md` references `apps/nikka-worker`, which is not currently present in `apps/`.

### App Root Provider Stack
All three apps (`apps/*/src/main.tsx`) share the same provider hierarchy:
```tsx
<QueryClientProvider client={queryClient}>
  <ThemeProvider>
    <AuthProvider client={supabase}>
      <IslandProvider>
        <IslandStoreBridge />
        <App />
      </IslandProvider>
    </AuthProvider>
  </ThemeProvider>
</QueryClientProvider>
```

### Shared Packages

1. **`packages/ui` (`@workspace/ui`)**
   - Exports:
     - `./globals.css` — Tailwind v4 theme & CSS variables
     - `./components/*` — Full suite of shadcn/ui components (including `accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `button`, `calendar`, `card`, `chart`, `combobox`, `command`, `dialog`, `drawer`, `dropdown-menu`, `field`, `input`, `popover`, `progress`, `select`, `sheet`, `sidebar`, `skeleton`, `spinner`, `switch`, `table`, `tabs`, `tooltip`, etc.)
     - `./hooks/*` — `use-battery.ts`, `use-detect-device.ts`, `use-mobile.ts`, `use-highlighted-code.ts`
     - `./lib/highlighter` — Shiki syntax highlighter
     - `./lib/island` — Full `islandcn` engine (`IslandProvider`, `Island`, `IslandView`, `useIsland`, `useIslandActions`, `useIslandReducedMotion`, `IslandNumber`, `IslandProgress`, spring/choreography/metrics/motion engine; see `packages/ui/src/lib/island/README.md`)

2. **`packages/auth` (`@workspace/auth`)**
   - Exports `AuthProvider`, `useAuth`, `AuthCard`, and related types.
   - Follows SoC: pure Supabase data-access service (`src/services/auth.service.ts`), React Query `useMutation` form hook (`src/hooks/use-auth-form.ts`), and presentational `AuthCard`.

3. **`packages/island` (`@workspace/island`)**
   - Exports:
     - `ISLAND_PRIORITY` — Shared priority tiers (`CONFIRMATION: 100`, `ONGOING: 20`, `OPERATION: 10`, `IDLE: 0`) governing attached pill vs. detached capsule placement in split mode.
     - `IslandStoreBridge` — Auth-guarded by default (`requireAuth = true` via `@workspace/auth`); mounts `<Island placement="viewport" />` and all shared global predefined activities (`<IdleActivity />`, `<DailyRoutineActivity />`, `<OperationActivity />`, `<ConfirmationActivity />`) when `!loading && Boolean(user)`, allows mounting `<Island />` + `<ConfirmationActivity />` only when an `allowUnauthenticated: true` confirmation prompt is active (keeping `AuthCard` island-free), registers `useIslandActions()` into `useIslandStore`, syncs `presentation` and `activeIds`, and resets authenticated island Zustand stores on sign-out.
     - `IdleActivity` — Predefined default/idle ambient activity (`ISLAND_PRIORITY.IDLE`) that automatically yields when any other activity starts and resumes silently in compact mode after `IDLE_RESUME_DELAY_MS` (`800ms`) once all other activities end; displays time-based `SunIcon`/`MoonIcon` + live `HH:MM` clock in compact mode, and greeting (`Good morning`/`Good afternoon`/`Good evening`), full date/time, and top-right battery indicator (`useBattery`, Hairline battery icons + `Badge`) when expanded.
     - `useIslandStore` — Zustand store exposing imperative island controls (`start`, `update`, `end`, `expand`, `collapse`, `clearAll`) and state (`api`, `presentation`, `activeIds`).
     - `useOperationStore` / `notifyOperation` / `runOperation` — Predefined multi-operation Zustand store & imperative helpers (`loading`/`success`/`error`/`info` states with auto-dismiss). Each operation registers its own `islandcn` activity so 3+ concurrent operations queue natively in FIFO order.
     - `OperationActivity` — Predefined headless activity syncing `useOperationStore` to `islandcn` with capsule-friendly compact slots (`ISLAND_PRIORITY.OPERATION`), Hairline UI `Button`, `Badge`, `Spinner`.
     - `useConfirmationStore` / `confirmAction` — Predefined reusable Zustand store & imperative Promise helper (`ask`, `confirm`, `cancel`, `dismiss`) supporting `default`/`destructive` variants, 1-button (`cancelLabel: null`) or 2-button prompts, custom `compactLabel`, optional `allowUnauthenticated`, async `onConfirm` loading/error states, and toast-like auto-dismiss.
     - `ConfirmationActivity` — Predefined headless activity syncing `useConfirmationStore` to `islandcn` (`ISLAND_PRIORITY.CONFIRMATION`, expands immediately on ask, uses Hairline UI `Button`, `Badge`, `Spinner`).
     - `useDailyRoutineStore` — Predefined Zustand domain store managing a 5-habit daily routine with `start`, `completeNext`, `end`, and 3.5s auto-dismiss on completion.
     - `DailyRoutineActivity` — Predefined headless activity syncing `useDailyRoutineStore` to `islandcn` (`ISLAND_PRIORITY.ONGOING`, `IslandNumber`, `IslandProgress`, Hairline UI `Badge` & `Button`).

4. **`packages/hairline` (`@workspace/hairline`)**
   - Primary UI component library across all Nikka apps and shared packages, containing the full free **Hairline UI** (`https://hairlineui.com`) registry kept isolated from `@workspace/ui` (avoiding 33 filename collisions).
   - Configured with `@hairline` registry in `packages/hairline/components.json` (`bunx --bun shadcn@latest add @hairline/<name> -c packages/hairline`).
   - Full component, icon, and mascot catalog: [`packages/hairline/COMPONENTS.md`](packages/hairline/COMPONENTS.md) (kept out of `AGENTS.md` to keep agent context lightweight).
   - Exports:
     - `./components/*` — 347 exportable `.tsx` Hairline UI component modules (+ 91 internal `.ts` helper/type/art modules; 438 files total)
     - `./icons/*` — 1,291 `.tsx` icon modules: 1,200 static icons (`icon-base` + `<name>`) and 89 live animated icons (`icon-live` + `live-<name>`)
     - `./mascot` — Free WebGL2 starter mascot (*Munch the Plush Cat*, zero Three.js; exports `Mascot`, `StarterMascotMood`, `StarterMascotProps`)
     - `./styles.css` — Consolidated Hairline `@keyframes` (automatically imported and scanned via `@source` in `packages/ui/src/styles/globals.css`)

5. **`packages/render` (`@workspace/render`)**
   - Shared Generative UI package wrapping [`@json-render/core`](https://json-render.dev/) + `@json-render/react` + `zod` exclusively with `@workspace/hairline/components/*` primitives (scanned via `@source` in `packages/ui/src/styles/globals.css`).
   - Exports:
     - `nikkaCatalog` & `nikkaOutputCatalog` — Zod-typed component/action catalogs (`nikkaOutputCatalog` restricts LLM prompts to output display/action components only).
     - `nikkaRegistry` — `defineRegistry` mapping all input & output catalog components to Hairline UI primitives (`Input`, `Textarea`, `Select`, `MultiSelect`, `Switch`, `Checkbox`, `StepperInput`, `TagInput`, `CronInput`, `TimezonePicker`, `Button`, `Badge`, `Alert`, `Accordion`, `CodeBlock`, `CopyButton`, `RatingInput`, etc.) with `useBoundProp` and `useFieldValidation`.
     - `compileInputSchemaToSpec`, `extractDefaultValues`, `mergeInputValues` — compiles `modules.input_schema` (with default values, validation checks, and `visibleWhen`) into a `json-render` Spec bound to `/form/<key>`.
     - `buildOutputSystemPrompt`, `validateOutputSpec`, `buildFallbackOutputSpec` — generates constrained LLM system prompts from `modules.output_schema`, validates specs against allowed actions, and builds a safe Hairline fallback card if needed.
     - `RoutineFormRenderer` & `RoutineOutputRenderer` — ready-to-mount React components wiring `JSONUIProvider` (`StateProvider`, `ValidationProvider`, `VisibilityProvider`, `ActionProvider`) + `<Renderer />` with `@workspace/island` (`notifyOperation`, `confirmAction`) feedback.
     - Zod schema validators & TypeScript types for `ModuleInputSchema`, `ModuleOutputSchema`, `RoutineRunEvent`, `RoutineRunActionRecord`, and `RoutineOutputActionEvent`.

---

## Development Workflow

### Environment Variables
All Vite apps load the root `.env` file (`envDir: "../.."`):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

### Common Commands
Run from the repository root:
```bash
bun run dev        # Start all apps in development via Turborepo
bun run build      # Typecheck & build all workspaces
bun run lint       # Run ESLint across all workspaces
bun run format     # Run Prettier across all workspaces
bun run typecheck  # Run TypeScript typechecking across all workspaces
```

Filter a single workspace if needed:
```bash
bun run --filter nikka dev
bun run --filter nikka-admin dev
bun run --filter nikka-pwa dev
```
