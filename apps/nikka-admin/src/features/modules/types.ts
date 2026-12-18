import type { ModuleInputSchema, ModuleOutputSchema } from "@workspace/render"

export interface ModuleRow {
  id: number
  slug: string
  name: string
  description: string | null
  category: string | null
  runner_type: string
  input_schema: ModuleInputSchema
  output_schema: ModuleOutputSchema
  is_published: boolean
  created_at: string
  updated_at: string | null
}

export interface ModuleDraft {
  id: number | null
  slug: string
  name: string
  description: string
  category: string
  runner_type: string
  input_schema: ModuleInputSchema
  output_schema: ModuleOutputSchema
  is_published: boolean
}

export interface ModuleWritePayload {
  slug: string
  name: string
  description: string | null
  category: string | null
  runner_type: string
  input_schema: ModuleInputSchema
  output_schema: ModuleOutputSchema
  is_published: boolean
  updated_at?: string
}

export type EditorSection = "general" | "input" | "output"
export type EditorMode = "visual" | "json"
export type PreviewTab = "input-form" | "output-ui" | "prompt"
export type ModuleStatusFilter = "all" | "published" | "draft"

export interface PreviewActionLogEntry {
  id: string
  actionName: string
  params: Record<string, unknown>
  at: string
}

export const moduleQueryKeys = {
  all: ["admin-modules"] as const,
  list: () => [...moduleQueryKeys.all, "list"] as const,
}
