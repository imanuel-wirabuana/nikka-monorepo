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
- If a newly released Hairline UI component is needed, install or update it into `packages/hairline`:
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
    - Use `ISLAND_PRIORITY` from `@workspace/island` (`CONFIRMATION: 100`, `ONGOING: 20`, `OPERATION: 10`) so wider trailing content sits in the attached pill and compact 1–2 char / icon trailing content sits in the detached capsule. Always provide a crisp single-icon `minimal` fallback.
  - Always apply the `dark` class to rendered island slot content so shadcn/ui CSS variables (`text-foreground`, `text-muted-foreground`, `bg-muted`, `var(--primary)`, etc.) render with proper contrast on the dark island pill.

---

## Current Project State

### Tech Stack & Tooling
- **Monorepo:** Turborepo (`turbo`) + Bun workspaces (`bun@1.4.2`, catalog dependencies in root `package.json`)
- **Framework:** React `19.3.1`, Vite `8`, TypeScript `~6.0.2`
- **Styling & UI:** Tailwind CSS `v4` (`@tailwindcss/vite`), Hairline UI (`@workspace/hairline` — primary UI components, static/live icons & WebGL2 mascot), shadcn/ui (`@workspace/ui` — `base-luma` theme tokens, hooks, `islandcn`, and fallback primitives), `lucide-react`, `@fontsource-variable/outfit`
- **State & Data:** Zustand `v5`, TanStack React Query `v5`
- **Backend / Auth:** Supabase (`@supabase/supabase-js` `v2`)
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
│   └── ui/              # @workspace/ui — shadcn/ui components, hooks, globals.css, islandcn core
├── .env                 # Shared root env (loaded by all apps via Vite envDir: "../..")
├── package.json         # Root scripts & Bun workspace catalog
└── turbo.json           # Turborepo task pipeline
```

### Apps

1. **`apps/nikka`** (`http://localhost:5173`)
   - Main desktop web application.
   - Detects mobile devices via `useDetectDevice()` and renders `MobileRedirectPage` on mobile (prompts **Go to Nikka PWA** inside `islandcn` via `confirmAction` with `allowUnauthenticated: true`).
   - Auth-gated via `@workspace/auth` (`AuthCard` when signed out).
   - Currently includes demo integrations for `@workspace/island`'s `useDailyRoutineStore` (`Start Morning Routine`, `Complete Next`, `End Routine`), `runOperation` (`Run Background Sync` — demonstrates split & 3+ activity queuing), `confirmAction` on Sign Out, and dark mode toggle (`d` key via `ThemeProvider`).

2. **`apps/nikka-admin`** (`http://localhost:5174`)
   - Admin dashboard application.
   - Auth-gated via `@workspace/auth` plus role verification via `src/hooks/use-is-admin.ts` (Sign Out uses `@workspace/island`'s `confirmAction`).
   - `useIsAdmin` queries Supabase table `public.user_metadatas` (`user_id`, `metadata.role === "admin"`, `deleted_at IS NULL`) and subscribes to realtime `postgres_changes` for live role updates. Non-admin users see `NotAdminPage`, which presents **Go to Nikka** and **Sign Out** actions inside `islandcn` via `confirmAction`.

3. **`apps/nikka-pwa`** (`http://localhost:5175`)
   - Mobile Progressive Web App (`public/manifest.webmanifest`).
   - Detects non-mobile devices via `useDetectDevice()` and renders `DesktopRedirectPage` on desktop (prompts **Go to Nikka Web** inside `islandcn` via `confirmAction` with `allowUnauthenticated: true`).
   - Auth-gated via `@workspace/auth` (Sign Out uses `@workspace/island`'s `confirmAction`).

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
     - `./hooks/*` — `use-detect-device.ts`, `use-mobile.ts`, `use-highlighted-code.ts`
     - `./lib/highlighter` — Shiki syntax highlighter
     - `./lib/island` — Full `islandcn` engine (`IslandProvider`, `Island`, `IslandView`, `useIsland`, `useIslandActions`, `useIslandReducedMotion`, `IslandNumber`, `IslandProgress`, spring/choreography/metrics/motion engine; see `packages/ui/src/lib/island/README.md`)

2. **`packages/auth` (`@workspace/auth`)**
   - Exports `AuthProvider`, `useAuth`, `AuthCard`, and related types.
   - Wraps Supabase email/password auth (`signIn`, `signUp`, `signOut`, session tracking).

3. **`packages/island` (`@workspace/island`)**
   - Exports:
     - `ISLAND_PRIORITY` — Shared priority tiers (`CONFIRMATION: 100`, `ONGOING: 20`, `OPERATION: 10`) governing attached pill vs. detached capsule placement in split mode.
     - `IslandStoreBridge` — Auth-guarded by default (`requireAuth = true` via `@workspace/auth`); mounts `<Island placement="viewport" />` and all shared global predefined activities (`<DailyRoutineActivity />`, `<OperationActivity />`, `<ConfirmationActivity />`) when `!loading && Boolean(user)`, allows mounting `<Island />` + `<ConfirmationActivity />` only when an `allowUnauthenticated: true` confirmation prompt is active (keeping `AuthCard` island-free), registers `useIslandActions()` into `useIslandStore`, syncs `presentation` and `activeIds`, and resets authenticated island Zustand stores on sign-out.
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
   - Exports:
     - `./components/*` — All 314 free Hairline UI components (437 source files)
     - `./icons/*` — All 1,201 static icons (`icon-base.tsx` + `<name>.tsx`) and 90 live animated icons (`icon-live.tsx` + `live-<name>.tsx`)
     - `./mascot` — Free WebGL2 starter mascot (*Munch the Plush Cat*, zero Three.js)
     - `./styles.css` — Consolidated Hairline `@keyframes` (automatically imported and scanned via `@source` in `packages/ui/src/styles/globals.css`)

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
