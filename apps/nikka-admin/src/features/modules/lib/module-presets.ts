import {
  parseModuleInputSchema,
  parseModuleOutputSchema,
  type ModuleInputField,
  type ModuleOutputActionDef,
} from "@workspace/render"

import type { ModuleDraft, ModuleRow, ModuleWritePayload } from "../types"

export function slugifyModuleName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function createEmptyModuleDraft(): ModuleDraft {
  return {
    id: null,
    slug: "",
    name: "",
    description: "",
    category: "ai",
    runner_type: "ai-generate",
    input_schema: {
      version: 1,
      fields: [],
    },
    output_schema: {
      version: 1,
      description: "",
      dataShape: {
        title: "string",
        body: "string",
      },
      actions: [
        { name: "mark_complete", label: "Mark Done", variant: "primary" },
        { name: "copy_content", label: "Copy", variant: "secondary" },
      ],
    },
    is_published: false,
  }
}

export function createAiGeneratePreset(existingId: number | null = null): ModuleDraft {
  return {
    id: existingId,
    slug: "ai-generate",
    name: "AI Generate",
    description:
      "Generate personalized daily content and interactive cards using AI (e.g. Horoscope Generator, Bible Verse of the Day).",
    category: "ai",
    runner_type: "ai-generate",
    input_schema: {
      version: 1,
      fields: [
        {
          key: "topic",
          type: "string",
          label: "Topic",
          placeholder: "e.g. Pisces daily horoscope or Daily Bible verse",
          default: "",
          required: true,
          minLength: 2,
        },
        {
          key: "promptTemplate",
          type: "prompt",
          label: "Prompt Instructions",
          description: "Supports {{topic}} and {{run_date}} placeholders.",
          default: "Create today's daily entry for {{topic}} on {{run_date}}.",
          required: true,
        },
        {
          key: "tone",
          type: "select",
          label: "Tone",
          default: "concise",
          options: [
            { label: "Concise", value: "concise" },
            { label: "Inspiring", value: "inspiring" },
            { label: "Mystical", value: "mystical" },
            { label: "Reflective", value: "reflective" },
          ],
        },
        {
          key: "language",
          type: "string",
          label: "Language",
          default: "English",
        },
        {
          key: "includeQuote",
          type: "boolean",
          label: "Include Highlight Quote",
          default: true,
        },
      ],
    },
    output_schema: {
      version: 1,
      description: "Structured daily AI card with interactive actions.",
      dataShape: {
        title: "string",
        subtitle: "string?",
        quote: "string?",
        body: "string",
        tags: "string[]",
      },
      actions: [
        { name: "mark_complete", label: "Mark Done", variant: "primary" },
        { name: "copy_content", label: "Copy", variant: "secondary" },
        { name: "bookmark", label: "Save", variant: "ghost" },
        {
          name: "regenerate",
          label: "Regenerate",
          variant: "ghost",
          confirm: {
            title: "Regenerate today's entry?",
            description: "This will create a fresh run for today.",
            confirmLabel: "Regenerate",
            cancelLabel: "Cancel",
          },
        },
      ],
    },
    is_published: false,
  }
}

export function createDefaultField(index: number): ModuleInputField {
  return {
    key: `field_${index + 1}`,
    type: "string",
    label: `Field ${index + 1}`,
    placeholder: "",
    default: "",
    required: false,
  }
}

export function createDefaultAction(index: number): ModuleOutputActionDef {
  return {
    name: `action_${index + 1}`,
    label: `Action ${index + 1}`,
    variant: "secondary",
  }
}

export function moduleRowToDraft(row: ModuleRow): ModuleDraft {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    category: row.category ?? "general",
    runner_type: row.runner_type,
    input_schema: parseModuleInputSchema(row.input_schema),
    output_schema: parseModuleOutputSchema(row.output_schema),
    is_published: row.is_published,
  }
}

export function draftToWritePayload(draft: ModuleDraft): ModuleWritePayload {
  return {
    slug: slugifyModuleName(draft.slug || draft.name),
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    category: draft.category.trim() || null,
    runner_type: draft.runner_type.trim() || "ai-generate",
    input_schema: draft.input_schema,
    output_schema: draft.output_schema,
    is_published: draft.is_published,
    updated_at: new Date().toISOString(),
  }
}

export function buildSampleOutputData(draft: ModuleDraft): Record<string, unknown> {
  return {
    title: draft.name.trim()
      ? `${draft.name.trim()} — Today's Preview`
      : "Daily Routine Output Preview",
    subtitle: `${draft.runner_type || "ai-generate"} · Sample generated run`,
    quote:
      "Small daily rhythms compound into remarkable clarity when you show up consistently.",
    body: "This is a live preview of how your module's output_schema renders inside Nikka using json-render and Hairline UI. Click any action button below to verify its handler and islandcn confirmation flow.",
    tags: [draft.category || "daily", draft.slug || "preview"],
  }
}
