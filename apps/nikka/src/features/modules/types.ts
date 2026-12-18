import type { ModuleInputSchema, ModuleOutputSchema } from "@workspace/render"

export interface PublishedModuleRow {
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

export const publishedModuleQueryKeys = {
  all: ["published-modules"] as const,
  list: () => [...publishedModuleQueryKeys.all, "list"] as const,
}
