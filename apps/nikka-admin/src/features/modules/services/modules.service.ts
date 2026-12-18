import { parseModuleInputSchema, parseModuleOutputSchema } from "@workspace/render"

import { supabase } from "@/lib/supabase"

import type { ModuleRow, ModuleWritePayload } from "../types"

interface RawModuleRow {
  id: number
  slug: string
  name: string
  description: string | null
  category: string | null
  runner_type: string
  input_schema: unknown
  output_schema: unknown
  is_published: boolean
  created_at: string
  updated_at: string | null
}

function mapRawRow(raw: RawModuleRow): ModuleRow {
  return {
    ...raw,
    input_schema: parseModuleInputSchema(raw.input_schema),
    output_schema: parseModuleOutputSchema(raw.output_schema),
  }
}

export async function listModules(): Promise<ModuleRow[]> {
  const { data, error } = await supabase
    .from("modules")
    .select(
      "id, slug, name, description, category, runner_type, input_schema, output_schema, is_published, created_at, updated_at"
    )
    .order("created_at", { ascending: false })

  if (error) {
    throw error
  }

  return ((data ?? []) as RawModuleRow[]).map(mapRawRow)
}

export async function createModule(
  payload: ModuleWritePayload
): Promise<ModuleRow> {
  const { data, error } = await supabase
    .from("modules")
    .insert({
      slug: payload.slug,
      name: payload.name,
      description: payload.description,
      category: payload.category,
      runner_type: payload.runner_type,
      input_schema: payload.input_schema,
      output_schema: payload.output_schema,
      is_published: payload.is_published,
    })
    .select(
      "id, slug, name, description, category, runner_type, input_schema, output_schema, is_published, created_at, updated_at"
    )
    .single()

  if (error) {
    throw error
  }

  return mapRawRow(data as RawModuleRow)
}

export async function updateModule(
  id: number,
  payload: Partial<ModuleWritePayload>
): Promise<ModuleRow> {
  const { data, error } = await supabase
    .from("modules")
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(
      "id, slug, name, description, category, runner_type, input_schema, output_schema, is_published, created_at, updated_at"
    )
    .single()

  if (error) {
    throw error
  }

  return mapRawRow(data as RawModuleRow)
}

export async function deleteModule(id: number): Promise<void> {
  const { error } = await supabase.from("modules").delete().eq("id", id)
  if (error) {
    throw error
  }
}

export function subscribeModules(onChange: () => void): () => void {
  const channel = supabase
    .channel("admin-modules-realtime")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "modules",
      },
      () => {
        onChange()
      }
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
