import * as React from "react"
import {
  defineRegistry,
  useBoundProp,
  useFieldValidation,
} from "@json-render/react"
import { Accordion } from "@workspace/hairline/components/accordion"
import { Alert } from "@workspace/hairline/components/alert"
import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { Checkbox } from "@workspace/hairline/components/checkbox"
import { CodeBlock } from "@workspace/hairline/components/code-block"
import { CopyButton } from "@workspace/hairline/components/copy-button"
import { CronInput } from "@workspace/hairline/components/cron-input"
import { Field, useFieldIds } from "@workspace/hairline/components/field"
import { Input } from "@workspace/hairline/components/input"
import { MultiSelect } from "@workspace/hairline/components/multi-select"
import { RatingInput } from "@workspace/hairline/components/rating-input"
import { Select } from "@workspace/hairline/components/select"
import { StepperInput } from "@workspace/hairline/components/stepper-input"
import { Switch } from "@workspace/hairline/components/switch"
import {
  TagInput,
  type TagInputTag,
} from "@workspace/hairline/components/tag-input"
import { Textarea } from "@workspace/hairline/components/textarea"
import { TimezonePicker } from "@workspace/hairline/components/timezone-picker"

import { nikkaCatalog } from "./catalog"

const GAP_CLASS = {
  xs: "gap-1.5",
  sm: "gap-2.5",
  md: "gap-4",
  lg: "gap-6",
} as const

const ALIGN_CLASS = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
} as const

function useOptionalFieldError(
  bindingPath: string | undefined,
  checks:
    | Array<{
        type: string
        message: string
        args?: Record<string, unknown>
      }>
    | undefined
) {
  const path = bindingPath ?? "__unbound__"
  const config = React.useMemo(
    () => (bindingPath && checks?.length ? { checks } : undefined),
    [bindingPath, checks]
  )
  const validation = useFieldValidation(path, config)

  if (!bindingPath || !checks?.length) {
    return { error: undefined, onBlur: undefined, onChangeValidate: undefined }
  }

  return {
    error: validation.errors[0],
    onBlur: () => {
      validation.touch()
      validation.validate()
    },
    onChangeValidate: () => {
      if (validation.state.touched || validation.state.validated) {
        validation.validate()
      }
    },
  }
}

function StepperFieldWrapper({
  label,
  value,
  hint,
  error,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string
  value: number
  hint?: string
  error?: string
  min?: number
  max?: number
  step?: number
  unit?: string
  onChange: (next: number) => void
}) {
  const ids = useFieldIds()
  return (
    <Field id={ids.id} label={label} hint={hint} error={error}>
      <StepperInput
        label={label}
        value={value}
        onValueChange={onChange}
        min={min}
        max={max}
        step={step}
        unit={unit}
        variant="field"
      />
    </Field>
  )
}

function TagsFieldWrapper({
  label,
  value,
  placeholder,
  hint,
  max,
  onChange,
}: {
  label: string
  value: string[]
  placeholder?: string
  hint?: string
  max?: number
  onChange: (next: string[]) => void
}) {
  const tags = React.useMemo<TagInputTag[]>(
    () => value.map((item) => ({ id: item, value: item, label: item })),
    [value]
  )

  return (
    <TagInput
      label={label}
      value={tags}
      placeholder={placeholder}
      hint={hint}
      max={max}
      onValueChange={(nextTags) => onChange(nextTags.map((t) => t.value))}
    />
  )
}

const noopAction = async () => {}

export const { registry: nikkaRegistry } = defineRegistry(nikkaCatalog, {
  components: {
    // ── Output Display & Action Components ─────────────────────────────────
    RoutineCard: ({ props, children }) => (
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs">
        {(props.title || props.subtitle || props.badge) && (
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              {props.title && (
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {props.title}
                </h2>
              )}
              {props.subtitle && (
                <p className="text-xs text-muted-foreground">
                  {props.subtitle}
                </p>
              )}
            </div>
            {props.badge && (
              <Badge tone={props.badgeTone ?? "primary"} size="sm">
                {props.badge}
              </Badge>
            )}
          </header>
        )}
        <div className="flex flex-col gap-3.5">{children}</div>
      </section>
    ),

    Stack: ({ props, children }) => {
      const direction = props.direction === "row" ? "flex-row" : "flex-col"
      const gap = GAP_CLASS[props.gap ?? "sm"]
      const align = ALIGN_CLASS[props.align ?? "stretch"]
      const wrap = props.wrap ? "flex-wrap" : ""
      return (
        <div className={`flex ${direction} ${gap} ${align} ${wrap}`}>
          {children}
        </div>
      )
    },

    Heading: ({ props }) => {
      const level = props.level ?? "h3"
      if (level === "h2") {
        return (
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {props.text}
          </h2>
        )
      }
      if (level === "h4") {
        return (
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {props.text}
          </h4>
        )
      }
      return (
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          {props.text}
        </h3>
      )
    },

    Text: ({ props }) => {
      const tone =
        props.tone === "muted" ? "text-muted-foreground" : "text-foreground"
      const size =
        props.size === "xs"
          ? "text-xs leading-relaxed"
          : props.size === "md"
            ? "text-[15px] leading-relaxed"
            : "text-sm leading-relaxed"
      return (
        <p className={`whitespace-pre-line ${tone} ${size}`}>{props.content}</p>
      )
    },

    QuoteBlock: ({ props }) => (
      <blockquote className="rounded-xl border-l-2 border-primary/60 bg-muted/40 px-4 py-3">
        <p className="text-sm leading-relaxed font-medium text-foreground italic">
          “{props.quote}”
        </p>
        {props.attribution && (
          <footer className="mt-1.5 text-xs text-muted-foreground">
            — {props.attribution}
          </footer>
        )}
      </blockquote>
    ),

    Badge: ({ props }) => (
      <Badge
        tone={props.tone ?? "neutral"}
        outline={props.outline}
        size={props.size ?? "sm"}
      >
        {props.label}
      </Badge>
    ),

    Alert: ({ props }) => (
      <Alert tone={props.tone ?? "info"} title={props.title}>
        {props.description}
      </Alert>
    ),

    Accordion: ({ props }) => (
      <Accordion
        items={props.items.map((item) => ({
          value: item.value,
          title: item.title,
          subtitle: item.subtitle,
          content: (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {item.content}
            </p>
          ),
        }))}
        type={props.type ?? "single"}
        variant={props.variant ?? "rows"}
      />
    ),

    Metric: ({ props }) => (
      <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
        <span className="text-[11px] font-medium text-muted-foreground">
          {props.label}
        </span>
        <span className="font-mono text-base font-semibold text-foreground">
          {String(props.value)}
        </span>
        {props.hint && (
          <span className="text-[11px] text-muted-foreground">
            {props.hint}
          </span>
        )}
      </div>
    ),

    CodeBlock: ({ props }) => (
      <CodeBlock
        code={props.code}
        language={props.language}
        filename={props.filename}
      />
    ),

    Divider: ({ props }) =>
      props.label ? (
        <div className="flex items-center gap-3 py-1">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-medium text-muted-foreground">
            {props.label}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>
      ) : (
        <hr className="border-border" />
      ),

    ActionBar: ({ props, children }) => {
      const justify =
        props.align === "end"
          ? "justify-end"
          : props.align === "between"
            ? "justify-between"
            : "justify-start"
      return (
        <div
          className={`flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 ${justify}`}
        >
          {children}
        </div>
      )
    },

    ActionButton: ({ props, emit }) => (
      <Button
        type="button"
        variant={props.variant ?? "secondary"}
        size={props.size ?? "sm"}
        disabled={props.disabled}
        onClick={() => emit("press")}
      >
        {props.label}
      </Button>
    ),

    CopyButton: ({ props }) => (
      <CopyButton
        text={props.text}
        label={props.label}
        copiedLabel={props.copiedLabel}
        showLabel={props.showLabel ?? true}
        variant={props.variant ?? "secondary"}
        size={props.size ?? "sm"}
      />
    ),

    RatingInput: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<number | null>(
        props.value ?? null,
        bindings?.value
      )
      return (
        <RatingInput
          label={props.label}
          value={value ?? null}
          max={props.max ?? 5}
          showValue={props.showValue}
          onValueChange={(next) => setValue(next)}
        />
      )
    },

    // ── Input Form Components ──────────────────────────────────────────────
    FormSection: ({ props, children }) => (
      <div className="flex flex-col gap-4">
        {(props.title || props.description) && (
          <div className="space-y-0.5">
            {props.title && (
              <h3 className="text-sm font-semibold text-foreground">
                {props.title}
              </h3>
            )}
            {props.description && (
              <p className="text-xs text-muted-foreground">
                {props.description}
              </p>
            )}
          </div>
        )}
        <div className="flex flex-col gap-4">{children}</div>
      </div>
    ),

    TextField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string>(
        props.value,
        bindings?.value
      )
      const { error, onBlur, onChangeValidate } = useOptionalFieldError(
        bindings?.value,
        props.checks
      )
      return (
        <Input
          label={props.label}
          value={value ?? ""}
          placeholder={props.placeholder}
          hint={props.hint}
          error={error}
          required={props.required}
          clearable={props.clearable}
          onBlur={onBlur}
          onValueChange={(next) => {
            setValue(next)
            onChangeValidate?.()
          }}
        />
      )
    },

    TextAreaField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string>(
        props.value,
        bindings?.value
      )
      const { error, onBlur, onChangeValidate } = useOptionalFieldError(
        bindings?.value,
        props.checks
      )
      return (
        <Textarea
          label={props.label}
          value={value ?? ""}
          placeholder={props.placeholder}
          hint={props.hint}
          error={error}
          required={props.required}
          minRows={props.minRows ?? 3}
          maxRows={props.maxRows ?? 10}
          maxLength={props.maxLength}
          onBlur={onBlur}
          onValueChange={(next) => {
            setValue(next)
            onChangeValidate?.()
          }}
        />
      )
    },

    NumberField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<number>(
        props.value,
        bindings?.value
      )
      const { error, onChangeValidate } = useOptionalFieldError(
        bindings?.value,
        props.checks
      )
      return (
        <StepperFieldWrapper
          label={props.label}
          value={typeof value === "number" ? value : (props.min ?? 0)}
          hint={props.hint}
          error={error}
          min={props.min}
          max={props.max}
          step={props.step}
          unit={props.unit}
          onChange={(next) => {
            setValue(next)
            onChangeValidate?.()
          }}
        />
      )
    },

    SwitchField: ({ props, bindings }) => {
      const [checked, setChecked] = useBoundProp<boolean>(
        props.checked,
        bindings?.checked
      )
      return (
        <Switch
          label={props.label}
          description={props.description}
          checked={Boolean(checked)}
          labelPosition="start"
          onCheckedChange={(next) => setChecked(next)}
        />
      )
    },

    CheckboxField: ({ props, bindings }) => {
      const [checked, setChecked] = useBoundProp<boolean>(
        props.checked,
        bindings?.checked
      )
      return (
        <Checkbox
          label={props.label}
          description={props.description}
          checked={Boolean(checked)}
          onCheckedChange={(next) => setChecked(next)}
        />
      )
    },

    SelectField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string | null>(
        props.value ?? null,
        bindings?.value
      )
      const { error, onChangeValidate } = useOptionalFieldError(
        bindings?.value,
        props.checks
      )
      return (
        <Select
          label={props.label}
          value={value ?? null}
          placeholder={props.placeholder}
          hint={props.hint}
          error={error}
          options={props.options}
          onValueChange={(next) => {
            setValue(next)
            onChangeValidate?.()
          }}
        />
      )
    },

    MultiSelectField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string[]>(
        props.value,
        bindings?.value
      )
      const { error, onChangeValidate } = useOptionalFieldError(
        bindings?.value,
        props.checks
      )
      return (
        <MultiSelect
          label={props.label}
          value={Array.isArray(value) ? value : []}
          placeholder={props.placeholder}
          hint={props.hint}
          error={error}
          options={props.options}
          onValueChange={(next) => {
            setValue(next)
            onChangeValidate?.()
          }}
        />
      )
    },

    TagInputField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string[]>(
        props.value,
        bindings?.value
      )
      return (
        <TagsFieldWrapper
          label={props.label}
          value={Array.isArray(value) ? value : []}
          placeholder={props.placeholder}
          hint={props.hint}
          max={props.max}
          onChange={(next) => setValue(next)}
        />
      )
    },

    CronField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string>(
        props.value,
        bindings?.value
      )
      return (
        <CronInput
          label={props.label ?? "Schedule"}
          value={value ?? "0 7 * * *"}
          timeZone={props.timeZone}
          runs={props.runs ?? 3}
          onValueChange={(expression) => setValue(expression)}
        />
      )
    },

    TimezoneField: ({ props, bindings }) => {
      const [value, setValue] = useBoundProp<string>(
        props.value,
        bindings?.value
      )
      return (
        <TimezonePicker
          label={props.label ?? "Timezone"}
          value={value ?? "UTC"}
          placeholder={props.placeholder}
          onChange={(iana) => setValue(iana)}
        />
      )
    },
  },
  actions: {
    submit_form: noopAction,
    mark_complete: noopAction,
    copy_content: noopAction,
    bookmark: noopAction,
    regenerate: noopAction,
    open_url: noopAction,
    custom_action: noopAction,
  },
})
