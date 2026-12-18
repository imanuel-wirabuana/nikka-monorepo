import { defineCatalog } from "@json-render/core"
import { schema } from "@json-render/react/schema"
import { z } from "zod"

const optionSchema = z.object({
  label: z.string(),
  value: z.string(),
  description: z.string().optional(),
})

const validationCheckSchema = z.object({
  type: z.string(),
  message: z.string(),
  args: z.record(z.string(), z.unknown()).optional(),
})

export const outputComponentDefs = {
  RoutineCard: {
    props: z.object({
      title: z.string().optional(),
      subtitle: z.string().optional(),
      badge: z.string().optional(),
      badgeTone: z
        .enum(["neutral", "primary", "success", "warning", "danger"])
        .optional(),
    }),
    slots: ["default"],
    description:
      "Primary container card for a daily routine output with optional title, subtitle, and status badge.",
  },
  Stack: {
    props: z.object({
      direction: z.enum(["col", "row"]).optional(),
      gap: z.enum(["xs", "sm", "md", "lg"]).optional(),
      align: z.enum(["start", "center", "end", "stretch"]).optional(),
      wrap: z.boolean().optional(),
    }),
    slots: ["default"],
    description: "Flex layout container for arranging child elements.",
  },
  Heading: {
    props: z.object({
      text: z.string(),
      level: z.enum(["h2", "h3", "h4"]).optional(),
    }),
    description: "Section or card heading text.",
  },
  Text: {
    props: z.object({
      content: z.string(),
      tone: z.enum(["default", "muted"]).optional(),
      size: z.enum(["xs", "sm", "md"]).optional(),
    }),
    description: "Body copy paragraph.",
  },
  QuoteBlock: {
    props: z.object({
      quote: z.string(),
      attribution: z.string().optional(),
    }),
    description:
      "Highlighted quote or scripture/affirmation block with optional attribution.",
  },
  Badge: {
    props: z.object({
      label: z.string(),
      tone: z
        .enum(["neutral", "primary", "success", "warning", "danger"])
        .optional(),
      outline: z.boolean().optional(),
      size: z.enum(["sm", "md"]).optional(),
    }),
    description: "Compact pill badge for tags, categories, or status labels.",
  },
  Alert: {
    props: z.object({
      title: z.string(),
      description: z.string().optional(),
      tone: z.enum(["info", "success", "warning", "danger"]).optional(),
    }),
    description: "Highlighted callout banner for notes, tips, or warnings.",
  },
  Accordion: {
    props: z.object({
      items: z.array(
        z.object({
          value: z.string(),
          title: z.string(),
          subtitle: z.string().optional(),
          content: z.string(),
        })
      ),
      type: z.enum(["single", "multiple"]).optional(),
      variant: z.enum(["rows", "cards"]).optional(),
    }),
    description: "Collapsible sections for deeper breakdowns or reflections.",
  },
  Metric: {
    props: z.object({
      label: z.string(),
      value: z.union([z.string(), z.number()]),
      hint: z.string().optional(),
    }),
    description: "Compact key-value metric display (e.g. lucky number, score).",
  },
  CodeBlock: {
    props: z.object({
      code: z.string(),
      language: z.string().optional(),
      filename: z.string().optional(),
    }),
    description: "Formatted code or structured snippet block with copy support.",
  },
  Divider: {
    props: z.object({
      label: z.string().optional(),
    }),
    description: "Subtle hairline horizontal divider with optional label.",
  },
  ActionBar: {
    props: z.object({
      align: z.enum(["start", "end", "between"]).optional(),
    }),
    slots: ["default"],
    description: "Horizontal bar grouping interactive output action buttons.",
  },
  ActionButton: {
    props: z.object({
      label: z.string(),
      variant: z
        .enum(["primary", "secondary", "outline", "ghost", "destructive"])
        .optional(),
      size: z.enum(["xs", "sm", "md"]).optional(),
      disabled: z.boolean().optional(),
    }),
    description:
      "Interactive button that emits the 'press' event to invoke a declared output action.",
  },
  CopyButton: {
    props: z.object({
      text: z.string(),
      label: z.string().optional(),
      copiedLabel: z.string().optional(),
      showLabel: z.boolean().optional(),
      variant: z.enum(["secondary", "outline", "ghost"]).optional(),
      size: z.enum(["xs", "sm", "md"]).optional(),
    }),
    description: "One-click copy-to-clipboard button.",
  },
  RatingInput: {
    props: z.object({
      label: z.string().optional(),
      value: z.number().nullable().optional(),
      max: z.number().int().min(1).max(10).optional(),
      showValue: z.boolean().optional(),
    }),
    description: "Interactive star rating bound to state.",
  },
}

export const inputComponentDefs = {
  FormSection: {
    props: z.object({
      title: z.string().optional(),
      description: z.string().optional(),
    }),
    slots: ["default"],
    description: "Vertical section grouping form input controls.",
  },
  TextField: {
    props: z.object({
      label: z.string(),
      value: z.string().optional(),
      placeholder: z.string().optional(),
      hint: z.string().optional(),
      required: z.boolean().optional(),
      clearable: z.boolean().optional(),
      checks: z.array(validationCheckSchema).optional(),
    }),
    description: "Single-line Hairline text input bound via $bindState.",
  },
  TextAreaField: {
    props: z.object({
      label: z.string(),
      value: z.string().optional(),
      placeholder: z.string().optional(),
      hint: z.string().optional(),
      required: z.boolean().optional(),
      minRows: z.number().int().positive().optional(),
      maxRows: z.number().int().positive().optional(),
      maxLength: z.number().int().positive().optional(),
      checks: z.array(validationCheckSchema).optional(),
    }),
    description: "Auto-growing Hairline textarea bound via $bindState.",
  },
  NumberField: {
    props: z.object({
      label: z.string(),
      value: z.number().optional(),
      hint: z.string().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().optional(),
      unit: z.string().optional(),
      checks: z.array(validationCheckSchema).optional(),
    }),
    description: "Tactile Hairline stepper number input bound via $bindState.",
  },
  SwitchField: {
    props: z.object({
      label: z.string(),
      description: z.string().optional(),
      checked: z.boolean().optional(),
    }),
    description: "Hairline boolean toggle switch bound via $bindState.",
  },
  CheckboxField: {
    props: z.object({
      label: z.string(),
      description: z.string().optional(),
      checked: z.boolean().optional(),
    }),
    description: "Hairline checkbox bound via $bindState.",
  },
  SelectField: {
    props: z.object({
      label: z.string(),
      value: z.string().nullable().optional(),
      placeholder: z.string().optional(),
      hint: z.string().optional(),
      options: z.array(optionSchema),
      checks: z.array(validationCheckSchema).optional(),
    }),
    description: "Hairline pill select dropdown bound via $bindState.",
  },
  MultiSelectField: {
    props: z.object({
      label: z.string(),
      value: z.array(z.string()).optional(),
      placeholder: z.string().optional(),
      hint: z.string().optional(),
      options: z.array(optionSchema),
      checks: z.array(validationCheckSchema).optional(),
    }),
    description: "Hairline multi-select dropdown bound via $bindState.",
  },
  TagInputField: {
    props: z.object({
      label: z.string(),
      value: z.array(z.string()).optional(),
      placeholder: z.string().optional(),
      hint: z.string().optional(),
      max: z.number().int().positive().optional(),
    }),
    description: "Hairline tag chip input bound via $bindState.",
  },
  CronField: {
    props: z.object({
      label: z.string().optional(),
      value: z.string().optional(),
      timeZone: z.string().optional(),
      runs: z.number().int().nonnegative().optional(),
    }),
    description: "Hairline human-readable cron schedule input.",
  },
  TimezoneField: {
    props: z.object({
      label: z.string().optional(),
      value: z.string().optional(),
      placeholder: z.string().optional(),
    }),
    description: "Hairline IANA timezone picker.",
  },
}

export const outputActionDefs = {
  mark_complete: {
    params: z.object({
      note: z.string().optional(),
    }),
    description: "Mark today's routine run as completed by the user.",
  },
  copy_content: {
    params: z.object({
      text: z.string(),
      label: z.string().optional(),
    }),
    description: "Copy generated content to the user's clipboard.",
  },
  bookmark: {
    params: z.object({
      bookmarked: z.boolean().optional(),
    }),
    description: "Toggle saved/bookmarked status on this routine run.",
  },
  regenerate: {
    params: z.object({
      reason: z.string().optional(),
    }),
    description: "Trigger a fresh generation run for this routine.",
  },
  open_url: {
    params: z.object({
      url: z.string().url(),
    }),
    description: "Open an external https URL in a new browser tab.",
  },
  custom_action: {
    params: z.object({
      name: z.string(),
      payload: z.record(z.string(), z.unknown()).optional(),
    }),
    description:
      "Invoke a module-specific output action declared in output_schema.actions.",
  },
}

export const formActionDefs = {
  submit_form: {
    params: z.object({}),
    description: "Validate and submit the routine configuration form.",
  },
}

/**
 * Output-only catalog used for LLM system prompts (`catalog.prompt()`) and
 * validating AI-generated daily routine specs so models never emit form controls.
 */
export const nikkaOutputCatalog = defineCatalog(schema, {
  components: outputComponentDefs,
  actions: outputActionDefs,
})

/**
 * Full Nikka catalog covering both Routine Input Forms and Daily Output UIs.
 */
export const nikkaCatalog = defineCatalog(schema, {
  components: {
    ...inputComponentDefs,
    ...outputComponentDefs,
  },
  actions: {
    ...formActionDefs,
    ...outputActionDefs,
  },
})

export type NikkaCatalog = typeof nikkaCatalog
export type NikkaOutputCatalog = typeof nikkaOutputCatalog
