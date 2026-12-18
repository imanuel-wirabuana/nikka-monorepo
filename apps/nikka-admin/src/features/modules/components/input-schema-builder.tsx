import * as React from "react"
import { Alert } from "@workspace/hairline/components/alert"
import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { Checkbox } from "@workspace/hairline/components/checkbox"
import { Input } from "@workspace/hairline/components/input"
import { Select } from "@workspace/hairline/components/select"
import { Switch } from "@workspace/hairline/components/switch"
import { Textarea } from "@workspace/hairline/components/textarea"
import { ArrowDownIcon } from "@workspace/hairline/icons/arrow-down"
import { ArrowUpIcon } from "@workspace/hairline/icons/arrow-up"
import { PlusIcon } from "@workspace/hairline/icons/plus"
import { TrashIcon } from "@workspace/hairline/icons/trash"
import {
  MODULE_INPUT_FIELD_TYPES,
  moduleInputSchemaValidator,
  type ModuleInputField,
  type ModuleInputFieldType,
  type ModuleInputSchema,
} from "@workspace/render"

import { createDefaultField } from "../lib/module-presets"
import type { EditorMode } from "../types"

const FIELD_TYPE_OPTIONS = MODULE_INPUT_FIELD_TYPES.map((type) => ({
  value: type,
  label: type,
}))

function parseOptionsText(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [rawValue, rawLabel] = line.split("|").map((part) => part.trim())
      const value = rawValue || ""
      const label = rawLabel || value
      return { value, label }
    })
}

function serializeOptionsText(
  options: Array<{ label: string; value: string }> | undefined
) {
  if (!options?.length) return ""
  return options
    .map((opt) =>
      opt.label === opt.value ? opt.value : `${opt.value} | ${opt.label}`
    )
    .join("\n")
}

function coerceDefaultForType(
  nextType: ModuleInputFieldType,
  currentDefault: unknown
): unknown {
  if (nextType === "boolean" || nextType === "checkbox") {
    return Boolean(currentDefault)
  }
  if (nextType === "number") {
    const num = Number(currentDefault)
    return Number.isFinite(num) ? num : 0
  }
  if (nextType === "multi-select" || nextType === "tags") {
    return Array.isArray(currentDefault) ? currentDefault : []
  }
  if (nextType === "cron") {
    return typeof currentDefault === "string" && currentDefault
      ? currentDefault
      : "0 7 * * *"
  }
  if (nextType === "timezone") {
    return typeof currentDefault === "string" && currentDefault
      ? currentDefault
      : "UTC"
  }
  return typeof currentDefault === "string" ? currentDefault : ""
}

export interface InputSchemaBuilderProps {
  schema: ModuleInputSchema
  mode: EditorMode
  onChange: (next: ModuleInputSchema) => void
}

export function InputSchemaBuilder({
  schema,
  mode,
  onChange,
}: InputSchemaBuilderProps) {
  const serializedSchema = React.useMemo(
    () => JSON.stringify(schema, null, 2),
    [schema]
  )
  const [rawJsonDraft, setRawJsonDraft] = React.useState<{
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

  const updateField = (index: number, patch: Partial<ModuleInputField>) => {
    const fields = schema.fields.map((field, idx) =>
      idx === index ? { ...field, ...patch } : field
    )
    onChange({ ...schema, fields })
  }

  const removeField = (index: number) => {
    onChange({
      ...schema,
      fields: schema.fields.filter((_, idx) => idx !== index),
    })
  }

  const moveField = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= schema.fields.length) return
    const next = [...schema.fields]
    const [item] = next.splice(index, 1)
    if (!item) return
    next.splice(target, 0, item)
    onChange({ ...schema, fields: next })
  }

  const addField = () => {
    onChange({
      ...schema,
      fields: [...schema.fields, createDefaultField(schema.fields.length)],
    })
  }

  if (mode === "json") {
    return (
      <div className="flex flex-col gap-3">
        {jsonError && (
          <Alert tone="danger" title="Invalid input_schema JSON">
            {jsonError}
          </Alert>
        )}
        <Textarea
          label="input_schema JSON"
          hint="Must match { version: number, fields: ModuleInputField[] }."
          minRows={14}
          maxRows={24}
          textareaClassName="font-mono text-xs"
          value={jsonText}
          onValueChange={(nextText) => {
            try {
              const parsed = JSON.parse(nextText)
              const validated = moduleInputSchemaValidator.safeParse(parsed)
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
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Input Fields & Defaults
          </h3>
          <p className="text-xs text-muted-foreground">
            Each field compiles into a json-render Hairline form control with
            its default value pre-filled.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          icon={<PlusIcon className="size-3.5" />}
          onClick={addField}
        >
          Add Field
        </Button>
      </div>

      {schema.fields.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          No input fields yet. Click <strong>Add Field</strong> or{" "}
          <strong>Load AI Starter</strong> above.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {schema.fields.map((field, index) => {
            const isBoolean =
              field.type === "boolean" || field.type === "checkbox"
            const isNumber = field.type === "number"
            const hasOptions =
              field.type === "select" || field.type === "multi-select"

            return (
              <div
                key={`${field.key}-${index}`}
                className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral" size="sm">
                      {`#${index + 1}`}
                    </Badge>
                    <span className="font-mono text-xs font-medium text-foreground">
                      {field.key || "unnamed"}
                    </span>
                    <Badge tone="primary" size="sm" outline>
                      {field.type}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={index === 0}
                      aria-label="Move field up"
                      icon={<ArrowUpIcon className="size-3.5" />}
                      onClick={() => moveField(index, -1)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={index === schema.fields.length - 1}
                      aria-label="Move field down"
                      icon={<ArrowDownIcon className="size-3.5" />}
                      onClick={() => moveField(index, 1)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      aria-label="Remove field"
                      icon={<TrashIcon className="size-3.5" />}
                      onClick={() => removeField(index)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    size="sm"
                    label="Key"
                    value={field.key}
                    onValueChange={(next) =>
                      updateField(index, { key: next.replace(/\s+/g, "_") })
                    }
                  />
                  <Input
                    size="sm"
                    label="Label"
                    value={field.label}
                    onValueChange={(next) => updateField(index, { label: next })}
                  />
                  <Select
                    size="sm"
                    label="Control Type"
                    value={field.type}
                    options={FIELD_TYPE_OPTIONS}
                    onValueChange={(next) => {
                      const nextType = next as ModuleInputFieldType
                      updateField(index, {
                        type: nextType,
                        default: coerceDefaultForType(nextType, field.default),
                        ...(nextType === "select" ||
                        nextType === "multi-select"
                          ? {
                              options: field.options?.length
                                ? field.options
                                : [
                                    { label: "Option A", value: "option-a" },
                                    { label: "Option B", value: "option-b" },
                                  ],
                            }
                          : {}),
                      })
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {isBoolean ? (
                    <div className="flex items-center pt-5">
                      <Switch
                        label="Default value"
                        checked={Boolean(field.default)}
                        onCheckedChange={(checked) =>
                          updateField(index, { default: checked })
                        }
                      />
                    </div>
                  ) : (
                    <Input
                      size="sm"
                      label="Default Value"
                      placeholder={
                        isNumber
                          ? "0"
                          : field.type === "tags" ||
                              field.type === "multi-select"
                            ? "Comma-separated values"
                            : "Default value..."
                      }
                      value={
                        Array.isArray(field.default)
                          ? field.default.join(", ")
                          : String(field.default ?? "")
                      }
                      onValueChange={(next) => {
                        if (isNumber) {
                          const num = Number(next)
                          updateField(index, {
                            default: Number.isFinite(num) ? num : 0,
                          })
                        } else if (
                          field.type === "tags" ||
                          field.type === "multi-select"
                        ) {
                          updateField(index, {
                            default: next
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        } else {
                          updateField(index, { default: next })
                        }
                      }}
                    />
                  )}

                  <Input
                    size="sm"
                    label="Placeholder"
                    value={field.placeholder ?? ""}
                    onValueChange={(next) =>
                      updateField(index, { placeholder: next || undefined })
                    }
                  />
                </div>

                <Input
                  size="sm"
                  label="Helper Hint"
                  value={field.description ?? ""}
                  onValueChange={(next) =>
                    updateField(index, { description: next || undefined })
                  }
                />

                {hasOptions && (
                  <Textarea
                    label="Options (one per line: value | Label)"
                    minRows={3}
                    maxRows={6}
                    textareaClassName="font-mono text-xs"
                    value={serializeOptionsText(field.options)}
                    onValueChange={(next) =>
                      updateField(index, { options: parseOptionsText(next) })
                    }
                  />
                )}

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Checkbox
                    size="sm"
                    label="Required"
                    checked={Boolean(field.required)}
                    onCheckedChange={(checked) =>
                      updateField(index, { required: checked })
                    }
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
