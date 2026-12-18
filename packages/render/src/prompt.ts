import type { Spec } from "@json-render/core"

import { nikkaOutputCatalog } from "./catalog"
import type { ModuleOutputSchema } from "./types"

/**
 * Builds the system prompt for a module runner (e.g. `ai-generate`) so the LLM
 * emits a valid `json-render` Spec strictly constrained to Nikka's Output Catalog
 * and the module's declared `output_schema.actions`.
 */
export function buildOutputSystemPrompt(
  outputSchema: ModuleOutputSchema
): string {
  const basePrompt = nikkaOutputCatalog.prompt({
    mode: "standalone",
    customRules: [
      "Always use RoutineCard as the root element.",
      "Keep the layout concise and readable inside a single desktop pane or mobile card.",
      "Bind dynamic output values via { \"$state\": \"/output/...\" } when appropriate, or pass clean literal strings.",
      "Include an ActionBar at the bottom with ActionButton elements wired to the module's allowed actions only.",
    ],
  })

  const allowedActionsText =
    outputSchema.actions.length > 0
      ? outputSchema.actions
          .map(
            (action) =>
              `- "${action.name}" (label: "${action.label}"${action.variant ? `, variant: "${action.variant}"` : ""})${action.description ? `: ${action.description}` : ""}`
          )
          .join("\n")
      : "- None (do not attach interactive actions)"

  return [
    basePrompt,
    "",
    "## Module Output Contract",
    outputSchema.description ? `Description: ${outputSchema.description}` : "",
    `Expected output_data shape: ${JSON.stringify(outputSchema.dataShape)}`,
    "",
    "Allowed actions for this module (do NOT invent other action names):",
    allowedActionsText,
  ]
    .filter(Boolean)
    .join("\n")
}

export interface SpecValidationSummary {
  valid: boolean
  spec: Spec | null
  errors: string[]
}

/**
 * Validates an unknown JSON payload as a safe Nikka Output Spec, verifying both
 * structural validity via `nikkaOutputCatalog.validate` and action allowlisting.
 */
export function validateOutputSpec(
  rawSpec: unknown,
  outputSchema?: ModuleOutputSchema
): SpecValidationSummary {
  const validation = nikkaOutputCatalog.validate(rawSpec)
  if (!validation.success || !validation.data) {
    const errors = validation.error
      ? validation.error.issues.map(
          (issue) => `${issue.path.join(".") || "spec"}: ${issue.message}`
        )
      : ["Invalid json-render output spec"]
    return { valid: false, spec: null, errors }
  }

  const spec = validation.data as Spec
  const allowedActionNames = outputSchema
    ? new Set(outputSchema.actions.map((a) => a.name))
    : null

  const errors: string[] = []
  if (allowedActionNames) {
    for (const [elementId, element] of Object.entries(spec.elements)) {
      const bindings = element.on
      if (!bindings) continue

      for (const bindingOrList of Object.values(bindings)) {
        const list = Array.isArray(bindingOrList)
          ? bindingOrList
          : [bindingOrList]
        for (const binding of list) {
          if (
            binding.action === "setState" ||
            binding.action === "pushState" ||
            binding.action === "removeState"
          ) {
            continue
          }
          const actionName =
            binding.action === "custom_action" &&
            typeof binding.params?.name === "string"
              ? binding.params.name
              : binding.action

          if (!allowedActionNames.has(actionName)) {
            errors.push(
              `Element "${elementId}" references disallowed action "${actionName}"`
            )
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, spec: null, errors }
  }

  return { valid: true, spec, errors: [] }
}

/**
 * Builds a deterministic Hairline `RoutineCard` fallback Spec from raw
 * `output_data` + `output_schema.actions` if an LLM spec fails validation.
 */
export function buildFallbackOutputSpec(
  title: string,
  outputData: Record<string, unknown> | null | undefined,
  outputSchema?: ModuleOutputSchema
): Spec {
  const data = outputData ?? {}
  const resolvedTitle =
    typeof data.title === "string" && data.title.trim().length > 0
      ? data.title
      : title
  const subtitle =
    typeof data.subtitle === "string" ? data.subtitle : undefined
  const quote = typeof data.quote === "string" ? data.quote : undefined
  const body =
    typeof data.body === "string"
      ? data.body
      : typeof data.summary === "string"
        ? data.summary
        : Object.keys(data).length > 0
          ? JSON.stringify(data, null, 2)
          : "No output data available yet."
  const tags = Array.isArray(data.tags)
    ? data.tags.filter((t): t is string => typeof t === "string")
    : []

  const elements: Spec["elements"] = {}
  const cardChildren: string[] = []

  if (quote) {
    elements["quote"] = {
      type: "QuoteBlock",
      props: { quote },
      children: [],
    }
    cardChildren.push("quote")
  }

  elements["body"] = {
    type: "Text",
    props: { content: body, size: "sm" },
    children: [],
  }
  cardChildren.push("body")

  if (tags.length > 0) {
    const tagIds: string[] = []
    tags.forEach((tag, idx) => {
      const id = `tag-${idx}`
      elements[id] = {
        type: "Badge",
        props: { label: tag, tone: "neutral", size: "sm" },
        children: [],
      }
      tagIds.push(id)
    })
    elements["tags-row"] = {
      type: "Stack",
      props: { direction: "row", gap: "xs", wrap: true },
      children: tagIds,
    }
    cardChildren.push("tags-row")
  }

  const actions = outputSchema?.actions ?? []
  if (actions.length > 0) {
    const actionIds: string[] = []
    actions.forEach((action, idx) => {
      const id = `action-${idx}`
      const isBuiltIn = [
        "mark_complete",
        "copy_content",
        "bookmark",
        "regenerate",
        "open_url",
      ].includes(action.name)

      elements[id] = {
        type: "ActionButton",
        props: {
          label: action.label,
          variant: action.variant ?? "secondary",
          size: "sm",
        },
        on: {
          press: isBuiltIn
            ? {
                action: action.name,
                params:
                  action.name === "copy_content"
                    ? { text: [resolvedTitle, quote, body].filter(Boolean).join("\n\n") }
                    : {},
              }
            : {
                action: "custom_action",
                params: { name: action.name, payload: {} },
              },
        },
        children: [],
      }
      actionIds.push(id)
    })

    elements["action-bar"] = {
      type: "ActionBar",
      props: { align: "start" },
      children: actionIds,
    }
    cardChildren.push("action-bar")
  }

  elements["root-card"] = {
    type: "RoutineCard",
    props: {
      title: resolvedTitle,
      ...(subtitle ? { subtitle } : {}),
    },
    children: cardChildren,
  }

  return {
    root: "root-card",
    elements,
    state: { output: data },
  }
}
