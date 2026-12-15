# shadcn/ui monorepo template

This is a Vite monorepo template with shadcn/ui.

## Apps

- `apps/nikka` — Main web app (port `5173`)
- `apps/nikka-admin` — Admin app (port `5174`)
- `apps/nikka-pwa` — Progressive Web App (port `5175`)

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
