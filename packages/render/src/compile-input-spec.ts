import type { Spec, VisibilityCondition } from "@json-render/core"

import type {
  ModuleInputField,
  ModuleInputSchema,
  RoutineFormValues,
} from "./types"

function normalizeDefaultForType(field: ModuleInputField): unknown {
  if (field.default !== undefined) {
    return field.default
  }

  switch (field.type) {
    case "boolean":
    case "checkbox":
      return false
    case "number":
      return field.min ?? 0
    case "multi-select":
    case "tags":
      return []
    case "select":
      return field.options?.[0]?.value ?? null
    case "cron":
      return "0 7 * * *"
    case "timezone":
      return "UTC"
    default:
      return ""
  }
}

/**
 * Extracts default values from a module's `input_schema`.
 */
export function extractDefaultValues(
  inputSchema: ModuleInputSchema
): RoutineFormValues {
  const defaults: RoutineFormValues = {}
  for (const field of inputSchema.fields) {
    defaults[field.key] = normalizeDefaultForType(field)
  }
  return defaults
}

/**
 * Merges module `input_schema` defaults with saved `routines.input_values`.
 */
export function mergeInputValues(
  inputSchema: ModuleInputSchema,
  savedValues?: RoutineFormValues | null
): RoutineFormValues {
  const defaults = extractDefaultValues(inputSchema)
  if (!savedValues) {
    return defaults
  }

  const merged: RoutineFormValues = { ...defaults }
  for (const [key, value] of Object.entries(savedValues)) {
    if (value !== undefined) {
      merged[key] = value
    }
  }
  return merged
}

function buildChecks(field: ModuleInputField) {
  const checks: Array<{
    type: string
    message: string
    args?: Record<string, unknown>
  }> = []

  if (field.required) {
    checks.push({
      type: "required",
      message: `${field.label} is required`,
    })
  }
  if (field.minLength !== undefined) {
    checks.push({
      type: "minLength",
      message: `${field.label} must be at least ${field.minLength} characters`,
      args: { min: field.minLength },
    })
  }
  if (field.maxLength !== undefined) {
    checks.push({
      type: "maxLength",
      message: `${field.label} must be at most ${field.maxLength} characters`,
      args: { max: field.maxLength },
    })
  }
  if (field.min !== undefined) {
    checks.push({
      type: "min",
      message: `${field.label} must be at least ${field.min}`,
      args: { min: field.min },
    })
  }
  if (field.max !== undefined) {
    checks.push({
      type: "max",
      message: `${field.label} must be at most ${field.max}`,
      args: { max: field.max },
    })
  }
  if (field.pattern) {
    checks.push({
      type: "pattern",
      message: `${field.label} format is invalid`,
      args: { pattern: field.pattern },
    })
  }

  return checks.length > 0 ? checks : undefined
}

function buildVisibility(
  field: ModuleInputField
): VisibilityCondition | undefined {
  if (!field.visibleWhen) {
    return undefined
  }

  const path = `/form/${field.visibleWhen.field}`
  if (field.visibleWhen.eq !== undefined) {
    return {
      $state: path,
      eq: field.visibleWhen.eq as string | number | boolean | null,
    }
  }
  if (field.visibleWhen.neq !== undefined) {
    return {
      $state: path,
      neq: field.visibleWhen.neq as string | number | boolean | null,
    }
  }
  return { $state: path }
}

function mapFieldToElement(field: ModuleInputField): Spec["elements"][string] {
  const bindPath = `/form/${field.key}`
  const checks = buildChecks(field)
  const visible = buildVisibility(field)

  const baseMeta = visible ? { visible } : {}

  switch (field.type) {
    case "textarea":
    case "prompt":
      return {
        type: "TextAreaField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
          hint: field.description,
          required: field.required,
          minRows: field.type === "prompt" ? 4 : 3,
          maxLength: field.maxLength,
          checks,
        },
        children: [],
        ...baseMeta,
      }
    case "number":
      return {
        type: "NumberField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          hint: field.description,
          min: field.min,
          max: field.max,
          step: field.step,
          unit: field.unit,
          checks,
        },
        children: [],
        ...baseMeta,
      }
    case "boolean":
      return {
        type: "SwitchField",
        props: {
          label: field.label,
          description: field.description,
          checked: { $bindState: bindPath },
        },
        children: [],
        ...baseMeta,
      }
    case "checkbox":
      return {
        type: "CheckboxField",
        props: {
          label: field.label,
          description: field.description,
          checked: { $bindState: bindPath },
        },
        children: [],
        ...baseMeta,
      }
    case "select":
      return {
        type: "SelectField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
          hint: field.description,
          options: field.options ?? [],
          checks,
        },
        children: [],
        ...baseMeta,
      }
    case "multi-select":
      return {
        type: "MultiSelectField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
          hint: field.description,
          options: field.options ?? [],
          checks,
        },
        children: [],
        ...baseMeta,
      }
    case "tags":
      return {
        type: "TagInputField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
          hint: field.description,
          max: field.max,
        },
        children: [],
        ...baseMeta,
      }
    case "cron":
      return {
        type: "CronField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
        },
        children: [],
        ...baseMeta,
      }
    case "timezone":
      return {
        type: "TimezoneField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
        },
        children: [],
        ...baseMeta,
      }
    case "string":
    default:
      return {
        type: "TextField",
        props: {
          label: field.label,
          value: { $bindState: bindPath },
          placeholder: field.placeholder,
          hint: field.description,
          required: field.required,
          clearable: true,
          checks,
        },
        children: [],
        ...baseMeta,
      }
  }
}

export interface CompileInputSpecOptions {
  title?: string
  description?: string
  initialValues?: RoutineFormValues | null
}

/**
 * Compiles a module's `input_schema` (with default values) into a ready-to-render
 * `json-render` Spec bound to `/form/<field.key>`.
 */
export function compileInputSchemaToSpec(
  inputSchema: ModuleInputSchema,
  options?: CompileInputSpecOptions
): Spec {
  const elements: Spec["elements"] = {}
  const childIds: string[] = []

  for (const field of inputSchema.fields) {
    const id = `field-${field.key}`
    elements[id] = mapFieldToElement(field)
    childIds.push(id)
  }

  elements["form-root"] = {
    type: "FormSection",
    props: {
      ...(options?.title ? { title: options.title } : {}),
      ...(options?.description ? { description: options.description } : {}),
    },
    children: childIds,
  }

  return {
    root: "form-root",
    elements,
    state: {
      form: mergeInputValues(inputSchema, options?.initialValues),
    },
  }
}
