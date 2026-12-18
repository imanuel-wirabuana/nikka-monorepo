# Phase 2 — `@workspace/render` (`json-render` + Hairline UI) (**Done**)

**Goal:** Build the shared `@workspace/render` package that bridges [`json-render`](https://json-render.dev/) (`@json-render/core` + `@json-render/react`) with `@workspace/hairline` components so both **Routine Input Forms** (`input_schema` with defaults) and **Routine Output Views** (`output_schema` with actions) render safely across `apps/nikka`, `apps/nikka-admin`, and `apps/nikka-pwa`.

---

## 1. Dependencies & Workspace Setup

Add to root `package.json` workspace catalog:
- `@json-render/core`
- `@json-render/react`
- `zod`

Create new workspace package: `packages/render/`
- `packages/render/package.json` (`@workspace/render`)
- `packages/render/tsconfig.json`
- `packages/render/eslint.config.js`
- `packages/render/src/index.ts`

---

## 2. Schema Contracts (`packages/render/src/types.ts`)

Mirror the exact `modules.input_schema` and `modules.output_schema` JSONB structures defined in [`PLAN-PHASE-1.md`](./PLAN-PHASE-1.md):

- `ModuleInputField` & `ModuleInputSchema` (every field carries a `default` value, validation rules, and optional `visibleWhen`).
- `ModuleOutputActionDef` & `ModuleOutputSchema` (carries `dataShape` and whitelisted `actions` with optional `confirm` prompt metadata for `islandcn`).

---

## 3. `json-render` Catalog & Hairline UI Registry

Use `defineCatalog(schema, { components, actions })` (`@json-render/core`) and `defineRegistry(catalog, { components })` (`@json-render/react`).

### Input Form Components (`useBoundProp` + `$bindState`)
| Catalog Component | Hairline UI Primitive |
| :--- | :--- |
| `FormSection` | Grouped field layout |
| `TextField` | `@workspace/hairline/components/field` + `input` |
| `TextAreaField` | `@workspace/hairline/components/field` + `textarea` |
| `PromptField` | `@workspace/hairline/components/prompt-composer` |
| `NumberField` | `@workspace/hairline/components/stepper-input` / `slider` |
| `SwitchField` | `@workspace/hairline/components/switch` |
| `CheckboxField` | `@workspace/hairline/components/checkbox` |
| `SelectField` | `@workspace/hairline/components/select` |
| `MultiSelectField` | `@workspace/hairline/components/multi-select` / `pill-select` |
| `TagInputField` | `@workspace/hairline/components/tag-input` |
| `CronField` | `@workspace/hairline/components/cron-input` |
| `TimezoneField` | `@workspace/hairline/components/timezone-picker` |

### Output Display & Action Components (`$state`, `$template`, `emit("press")`)
| Catalog Component | Hairline UI Primitive |
| :--- | :--- |
| `RoutineCard` | `@workspace/hairline/components/task-card` / surface card |
| `Stack` | Flex layout container (`row` / `col`, `gap`) |
| `Heading` / `Text` | Styled typography |
| `QuoteBlock` | `@workspace/hairline/components/citation` |
| `Badge` | `@workspace/hairline/components/badge` |
| `Alert` | `@workspace/hairline/components/alert` |
| `Accordion` | `@workspace/hairline/components/accordion` |
| `Metric` | `@workspace/hairline/components/stats-band` / `dot-meter` |
| `CodeBlock` | `@workspace/hairline/components/code-block` |
| `ActionBar` | Action button group |
| `ActionButton` | `@workspace/hairline/components/action-button` / `button` |
| `CopyButton` | `@workspace/hairline/components/copy-button` |
| `ReactionBar` | `@workspace/hairline/components/reactions` |
| `RatingInput` | `@workspace/hairline/components/rating-input` |

### Whitelisted Catalog Actions
`submit_form`, `mark_complete`, `copy_content`, `regenerate`, `bookmark`, `open_url`, `set_state`.

---

## 4. `input_schema` → `json-render` Spec Compiler (`packages/render/src/compile-input-spec.ts`)

- `extractDefaultValues(inputSchema)` → default state object (`/form/<key>`).
- `mergeInputValues(inputSchema, routineValues)` → merges module defaults with saved `routines.input_values`.
- `compileInputSchemaToSpec(inputSchema)` → builds a valid `json-render` Spec (`root`, `elements`, `state`) with `$bindState`, `checks` validation, and `visible` conditions.
- If `module.input_ui_spec` is present, render it directly while still hydrating `initialState` with `mergeInputValues(...)`.

---

## 5. Renderers & Prompt Builder

- **`RoutineFormRenderer`** — wraps `JSONUIProvider` (`StateProvider`, `ValidationProvider`, `VisibilityProvider`, `ActionProvider`) + `<Renderer />`. Supports controlled `createStateStore`.
- **`RoutineOutputRenderer`** — wraps `JSONUIProvider` + `<Renderer />`, enforces `module.output_schema.actions` allowlist, triggers `@workspace/island` `confirmAction` when `confirm` is configured, and falls back to a clean Hairline card if a spec fails validation.
- **`buildOutputSystemPrompt(outputSchema)`** — wraps `catalog.prompt()` so Phase 3's AI runner only emits valid Output components and allowed actions.

---

## 6. Verification Checklist

- [x] `bun run typecheck` passes across all workspaces including `@workspace/render`.
- [x] Unit tests verify `extractDefaultValues`, `compileInputSchemaToSpec`, and `buildOutputSystemPrompt`.
- [x] Sample `ai-generate` input schema compiles into a Hairline form spec pre-filled with defaults.
- [x] Sample Horoscope & Bible Verse output specs validate with allowlisted actions (`mark_complete`, `copy_content`, `regenerate`).
