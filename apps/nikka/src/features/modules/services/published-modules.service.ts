import {
  parseModuleInputSchema,
  parseModuleOutputSchema,
} from "@workspace/render"

import { supabase } from "@/lib/supabase"

import type { PublishedModuleRow } from "../types"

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

function mapRow(raw: RawModuleRow): PublishedModuleRow {
  return {
    ...raw,
    input_schema: parseModuleInputSchema(raw.input_schema),
    output_schema: parseModuleOutputSchema(raw.output_schema),
  }
}

export async function listPublishedModules(): Promise<PublishedModuleRow[]> {
  const { data, error } = await supabase
    .from("modules")
    .select(
      "id, slug, name, description, category, runner_type, input_schema, output_schema, is_published, created_at, updated_at"
    )
    .eq("is_published", true)
    .order("created_at", { ascending: false })

  if (error) {
    throw error
  }

  return ((data ?? []) as RawModuleRow[]).map(mapRow)
}

export function subscribePublishedModules(onChange: () => void): () => void {
  const channel = supabase
    .channel("nikka-published-modules-realtime")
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
