import * as React from "react"
import { Alert } from "@workspace/hairline/components/alert"
import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { Input } from "@workspace/hairline/components/input"
import { Select } from "@workspace/hairline/components/select"
import { Switch } from "@workspace/hairline/components/switch"
import { Textarea } from "@workspace/hairline/components/textarea"
import { PlusIcon } from "@workspace/hairline/icons/plus"
import { TrashIcon } from "@workspace/hairline/icons/trash"
import {
  moduleOutputSchemaValidator,
  type ModuleOutputActionDef,
  type ModuleOutputSchema,
} from "@workspace/render"

import { createDefaultAction } from "../lib/module-presets"
import type { EditorMode } from "../types"

const ACTION_VARIANT_OPTIONS = [
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "outline", label: "Outline" },
  { value: "ghost", label: "Ghost" },
  { value: "destructive", label: "Destructive" },
]

export interface OutputSchemaBuilderProps {
  schema: ModuleOutputSchema
  mode: EditorMode
  onChange: (next: ModuleOutputSchema) => void
}

export function OutputSchemaBuilder({
  schema,
  mode,
  onChange,
}: OutputSchemaBuilderProps) {
  const serializedSchema = React.useMemo(
    () => JSON.stringify(schema, null, 2),
    [schema]
  )
  const serializedShape = React.useMemo(
    () => JSON.stringify(schema.dataShape, null, 2),
    [schema.dataShape]
  )

  const [rawJsonDraft, setRawJsonDraft] = React.useState<{
    base: string
    text: string
    error: string | null
  } | null>(null)

  const [rawShapeDraft, setRawShapeDraft] = React.useState<{
    base: string
    text: string
    error: string | null
  } | null>(null)

  const jsonText =
    rawJsonDraft && rawJsonDraft.base === serializedSchema
      ? rawJsonDraft.text
      : serializedSchema
  const jsonError =
    rawJsonDraft && rawJsonDraft.base === serializedSchema
      ? rawJsonDraft.error
      : null

  const shapeText =
    rawShapeDraft && rawShapeDraft.base === serializedShape
      ? rawShapeDraft.text
      : serializedShape
  const shapeError =
    rawShapeDraft && rawShapeDraft.base === serializedShape
      ? rawShapeDraft.error
      : null

  const updateAction = (index: number, patch: Partial<ModuleOutputActionDef>) => {
    const actions = schema.actions.map((action, idx) =>
      idx === index ? { ...action, ...patch } : action
    )
    onChange({ ...schema, actions })
  }

  const removeAction = (index: number) => {
    onChange({
      ...schema,
      actions: schema.actions.filter((_, idx) => idx !== index),
    })
  }

  const addAction = () => {
    onChange({
      ...schema,
      actions: [...schema.actions, createDefaultAction(schema.actions.length)],
    })
  }

  if (mode === "json") {
    return (
      <div className="flex flex-col gap-3">
        {jsonError && (
          <Alert tone="danger" title="Invalid output_schema JSON">
            {jsonError}
          </Alert>
        )}
        <Textarea
          label="output_schema JSON"
          hint="Must match { version, description, dataShape, actions }."
          minRows={14}
          maxRows={24}
          textareaClassName="font-mono text-xs"
          value={jsonText}
          onValueChange={(nextText) => {
            try {
              const parsed = JSON.parse(nextText)
              const validated = moduleOutputSchemaValidator.safeParse(parsed)
              if (!validated.success) {
                setRawJsonDraft({
                  base: serializedSchema,
                  text: nextText,
                  error: validated.error.issues
                    .map((i) => `${i.path.join(".")}: ${i.message}`)
                    .join("; "),
                })
                return
              }
              setRawJsonDraft(null)
              onChange(validated.data)
            } catch (err) {
              setRawJsonDraft({
                base: serializedSchema,
                text: nextText,
                error:
                  err instanceof Error ? err.message : "Invalid JSON syntax",
              })
            }
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Input
        size="sm"
        label="Output Description"
        hint="Included in the LLM prompt so generated UI specs follow your intent."
        value={schema.description}
        onValueChange={(next) => onChange({ ...schema, description: next })}
      />

      <Textarea
        label="Expected Data Shape (JSON)"
        hint="Describes keys in routine_runs.output_data."
        error={shapeError ?? undefined}
        minRows={5}
        maxRows={12}
        textareaClassName="font-mono text-xs"
        value={shapeText}
        onValueChange={(nextText) => {
          try {
            const parsed = JSON.parse(nextText)
            if (
              !parsed ||
              typeof parsed !== "object" ||
              Array.isArray(parsed)
            ) {
              setRawShapeDraft({
                base: serializedShape,
                text: nextText,
                error: "dataShape must be a JSON object",
              })
              return
            }
            setRawShapeDraft(null)
            onChange({
              ...schema,
              dataShape: parsed as Record<string, unknown>,
            })
          } catch (err) {
            setRawShapeDraft({
              base: serializedShape,
              text: nextText,
              error: err instanceof Error ? err.message : "Invalid JSON syntax",
            })
          }
        }}
      />

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Allowed Output Actions
            </h3>
            <p className="text-xs text-muted-foreground">
              Only these actions can be emitted by json-render output specs.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            icon={<PlusIcon className="size-3.5" />}
            onClick={addAction}
          >
            Add Action
          </Button>
        </div>

        {schema.actions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
            No actions configured. Add actions such as{" "}
            <code>mark_complete</code>, <code>copy_content</code>,{" "}
            <code>bookmark</code>, or <code>regenerate</code>.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {schema.actions.map((action, index) => (
              <div
                key={`${action.name}-${index}`}
                className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral" size="sm">
                      {`#${index + 1}`}
                    </Badge>
                    <span className="font-mono text-xs font-medium text-foreground">
                      {action.name}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    aria-label="Remove action"
                    icon={<TrashIcon className="size-3.5" />}
                    onClick={() => removeAction(index)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    size="sm"
                    label="Action Name"
                    value={action.name}
                    onValueChange={(next) =>
                      updateAction(index, {
                        name: next.replace(/\s+/g, "_").toLowerCase(),
                      })
                    }
                  />
                  <Input
                    size="sm"
                    label="Button Label"
                    value={action.label}
                    onValueChange={(next) =>
                      updateAction(index, { label: next })
                    }
                  />
                  <Select
                    size="sm"
                    label="Variant"
                    value={action.variant ?? "secondary"}
                    options={ACTION_VARIANT_OPTIONS}
                    onValueChange={(next) =>
                      updateAction(index, {
                        variant: next as ModuleOutputActionDef["variant"],
                      })
                    }
                  />
                </div>

                <Switch
                  size="sm"
                  label="Require islandcn confirmation before running"
                  checked={Boolean(action.confirm)}
                  onCheckedChange={(checked) =>
                    updateAction(index, {
                      confirm: checked
                        ? {
                            title: `${action.label}?`,
                            description: "Confirm this action to continue.",
                          }
                        : undefined,
                    })
                  }
                />

                {action.confirm && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-border/60 bg-background/60 p-3 sm:grid-cols-2">
                    <Input
                      size="sm"
                      label="Confirm Title"
                      value={action.confirm.title}
                      onValueChange={(next) =>
                        updateAction(index, {
                          confirm: { ...action.confirm!, title: next },
                        })
                      }
                    />
                    <Input
                      size="sm"
                      label="Confirm Description"
                      value={action.confirm.description ?? ""}
                      onValueChange={(next) =>
                        updateAction(index, {
                          confirm: {
                            ...action.confirm!,
                            description: next || undefined,
                          },
                        })
                      }
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
