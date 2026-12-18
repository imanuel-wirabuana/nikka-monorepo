import { z } from "zod"

export const MODULE_INPUT_FIELD_TYPES = [
  "string",
  "textarea",
  "prompt",
  "number",
  "boolean",
  "checkbox",
  "select",
  "multi-select",
  "tags",
  "cron",
  "timezone",
] as const

export type ModuleInputFieldType = (typeof MODULE_INPUT_FIELD_TYPES)[number]

export const moduleInputOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
  description: z.string().optional(),
})

export type ModuleInputOption = z.infer<typeof moduleInputOptionSchema>

export const moduleInputVisibilitySchema = z.object({
  field: z.string(),
  eq: z.unknown().optional(),
  neq: z.unknown().optional(),
})

export type ModuleInputVisibility = z.infer<typeof moduleInputVisibilitySchema>

export const moduleInputFieldSchema = z.object({
  key: z.string().min(1),
  type: z.enum(MODULE_INPUT_FIELD_TYPES),
  label: z.string().min(1),
  description: z.string().optional(),
  placeholder: z.string().optional(),
  default: z.unknown(),
  required: z.boolean().optional(),
  options: z.array(moduleInputOptionSchema).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  unit: z.string().optional(),
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().positive().optional(),
  pattern: z.string().optional(),
  visibleWhen: moduleInputVisibilitySchema.optional(),
})

export type ModuleInputField = z.infer<typeof moduleInputFieldSchema>

export const moduleInputSchemaValidator = z.object({
  version: z.number().int().positive().default(1),
  fields: z.array(moduleInputFieldSchema).default([]),
})

export type ModuleInputSchema = z.infer<typeof moduleInputSchemaValidator>

export const moduleOutputActionConfirmSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  confirmLabel: z.string().optional(),
  cancelLabel: z.string().optional(),
  variant: z.enum(["default", "destructive"]).optional(),
})

export type ModuleOutputActionConfirm = z.infer<
  typeof moduleOutputActionConfirmSchema
>

export const moduleOutputActionDefSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  variant: z
    .enum(["primary", "secondary", "outline", "ghost", "destructive"])
    .optional(),
  confirm: moduleOutputActionConfirmSchema.optional(),
  paramsSchema: z.record(z.string(), z.unknown()).optional(),
})

export type ModuleOutputActionDef = z.infer<typeof moduleOutputActionDefSchema>

export const moduleOutputSchemaValidator = z.object({
  version: z.number().int().positive().default(1),
  description: z.string().default(""),
  dataShape: z.record(z.string(), z.unknown()).default({}),
  actions: z.array(moduleOutputActionDefSchema).default([]),
})

export type ModuleOutputSchema = z.infer<typeof moduleOutputSchemaValidator>

export type RoutineFormValues = Record<string, unknown>

export interface RoutineRunEvent {
  step: string
  status: "info" | "ok" | "warn" | "error"
  message: string
  at: string
  metadata?: Record<string, unknown>
}

export interface RoutineRunActionRecord {
  action: string
  payload: Record<string, unknown>
  status: "ok" | "error"
  at: string
}

export interface RoutineOutputActionEvent {
  actionName: string
  params: Record<string, unknown>
  definition?: ModuleOutputActionDef
}

export function parseModuleInputSchema(raw: unknown): ModuleInputSchema {
  const parsed = moduleInputSchemaValidator.safeParse(raw)
  if (parsed.success) {
    return parsed.data
  }
  return { version: 1, fields: [] }
}

export function parseModuleOutputSchema(raw: unknown): ModuleOutputSchema {
  const parsed = moduleOutputSchemaValidator.safeParse(raw)
  if (parsed.success) {
    return parsed.data
  }
  return { version: 1, description: "", dataShape: {}, actions: [] }
}
