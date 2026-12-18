import { describe, expect, it } from "bun:test"

import {
  buildFallbackOutputSpec,
  buildOutputSystemPrompt,
  compileInputSchemaToSpec,
  extractDefaultValues,
  mergeInputValues,
  validateOutputSpec,
} from "./index"
import type { ModuleInputSchema, ModuleOutputSchema } from "./types"

const aiGenerateInputSchema: ModuleInputSchema = {
  version: 1,
  fields: [
    {
      key: "topic",
      type: "string",
      label: "Topic",
      default: "",
      required: true,
      minLength: 2,
    },
    {
      key: "tone",
      type: "select",
      label: "Tone",
      default: "concise",
      options: [
        { label: "Concise", value: "concise" },
        { label: "Mystical", value: "mystical" },
      ],
    },
    {
      key: "includeQuote",
      type: "boolean",
      label: "Include Quote",
      default: true,
    },
  ],
}

const aiGenerateOutputSchema: ModuleOutputSchema = {
  version: 1,
  description: "Daily AI generated card",
  dataShape: {
    title: "string",
    quote: "string?",
    body: "string",
  },
  actions: [
    { name: "mark_complete", label: "Mark Done", variant: "primary" },
    { name: "copy_content", label: "Copy", variant: "secondary" },
    { name: "regenerate", label: "Regenerate", variant: "ghost" },
  ],
}

describe("@workspace/render", () => {
  it("extracts default values and merges saved routine overrides", () => {
    expect(extractDefaultValues(aiGenerateInputSchema)).toEqual({
      topic: "",
      tone: "concise",
      includeQuote: true,
    })

    expect(
      mergeInputValues(aiGenerateInputSchema, {
        topic: "Pisces daily horoscope",
        tone: "mystical",
      })
    ).toEqual({
      topic: "Pisces daily horoscope",
      tone: "mystical",
      includeQuote: true,
    })
  })

  it("compiles input_schema into a json-render Spec with $bindState and checks", () => {
    const spec = compileInputSchemaToSpec(aiGenerateInputSchema, {
      initialValues: { topic: "Daily Bible verse" },
    })

    expect(spec.root).toBe("form-root")
    expect(spec.state).toEqual({
      form: {
        topic: "Daily Bible verse",
        tone: "concise",
        includeQuote: true,
      },
    })
    expect(spec.elements["field-topic"]?.type).toBe("TextField")
    expect(spec.elements["field-topic"]?.props).toMatchObject({
      label: "Topic",
      value: { $bindState: "/form/topic" },
      required: true,
    })
    expect(spec.elements["field-tone"]?.type).toBe("SelectField")
    expect(spec.elements["field-includeQuote"]?.type).toBe("SwitchField")
  })

  it("builds an output system prompt constrained to output_schema actions", () => {
    const prompt = buildOutputSystemPrompt(aiGenerateOutputSchema)
    expect(prompt).toContain("RoutineCard")
    expect(prompt).toContain("mark_complete")
    expect(prompt).toContain("copy_content")
    expect(prompt).toContain("regenerate")
    expect(prompt).not.toContain("TextField")
  })

  it("validates valid output specs and rejects disallowed actions", () => {
    const fallback = buildFallbackOutputSpec(
      "Horoscope",
      {
        title: "Pisces — Dec 18",
        quote: "Trust quiet intuition today.",
        body: "Focus on one meaningful creative task.",
        tags: ["pisces", "daily"],
      },
      aiGenerateOutputSchema
    )

    const ok = validateOutputSpec(fallback, aiGenerateOutputSchema)
    expect(ok.valid).toBe(true)

    const disallowed = validateOutputSpec(
      {
        root: "card",
        elements: {
          card: {
            type: "RoutineCard",
            props: { title: "Bad" },
            children: ["btn"],
          },
          btn: {
            type: "ActionButton",
            props: { label: "Hack" },
            on: { press: { action: "open_url", params: { url: "https://example.com" } } },
            children: [],
          },
        },
      },
      aiGenerateOutputSchema
    )
    expect(disallowed.valid).toBe(false)
    expect(disallowed.errors[0]).toContain("disallowed action")
  })
})
