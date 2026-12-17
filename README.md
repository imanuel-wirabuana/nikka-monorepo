# shadcn/ui monorepo template

This is a Vite monorepo template with shadcn/ui.

## Apps

- `apps/nikka` — Main web app (port `5173`)
- `apps/nikka-admin` — Admin app (port `5174`)
- `apps/nikka-pwa` — Progressive Web App (port `5175`)
- `apps/nikka-worker` — Cloudflare Worker API powered by Hono + D1 + Zod RPC (port `8787`)

## Worker & D1 Database

Run local D1 migrations for `apps/nikka-worker`:

```bash
bun run --filter nikka-worker db:migrate:local
```

Start the worker in development:

```bash
bun run --filter nikka-worker dev
```

## Adding components

To add components to an app, run the following command (e.g. targeting `apps/nikka`):

```bash
bunx --bun shadcn@latest add button -c apps/nikka
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```
