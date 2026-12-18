import * as React from "react"
import {
  createStateStore,
  JSONUIProvider,
  Renderer,
  useStateStore,
  useValidation,
} from "@json-render/react"
import { Button } from "@workspace/hairline/components/button"
import { notifyOperation } from "@workspace/island"

import {
  compileInputSchemaToSpec,
  extractDefaultValues,
  mergeInputValues,
} from "../compile-input-spec"
import { nikkaRegistry } from "../registry"
import {
  parseModuleInputSchema,
  type ModuleInputSchema,
  type RoutineFormValues,
} from "../types"

export interface RoutineFormRendererProps {
  inputSchema: ModuleInputSchema | unknown
  initialValues?: RoutineFormValues | null
  title?: string
  description?: string
  submitLabel?: string
  showReset?: boolean
  isSubmitting?: boolean
  hideSubmitButton?: boolean
  className?: string
  onValuesChange?: (values: RoutineFormValues) => void
  onSubmit?: (values: RoutineFormValues) => void | Promise<void>
}

function RoutineFormInner({
  inputSchema,
  spec,
  submitLabel,
  showReset,
  isSubmitting,
  hideSubmitButton,
  onSubmit,
  onValuesChange,
}: {
  inputSchema: ModuleInputSchema
  spec: ReturnType<typeof compileInputSchemaToSpec>
  submitLabel: string
  showReset: boolean
  isSubmitting: boolean
  hideSubmitButton: boolean
  onSubmit?: (values: RoutineFormValues) => void | Promise<void>
  onValuesChange?: (values: RoutineFormValues) => void
}) {
  const { getSnapshot, set } = useStateStore()
  const { validateAll } = useValidation()

  const readFormValues = React.useCallback((): RoutineFormValues => {
    const snapshot = getSnapshot()
    const formObj = snapshot.form
    if (formObj && typeof formObj === "object" && !Array.isArray(formObj)) {
      return formObj as RoutineFormValues
    }
    return extractDefaultValues(inputSchema)
  }, [getSnapshot, inputSchema])

  const handleSubmit = React.useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault()
      const valid = validateAll()
      if (!valid) {
        notifyOperation({
          title: "Check form inputs",
          description: "Please fix the highlighted fields before continuing.",
          status: "error",
          autoDismissMs: 2800,
        })
        return
      }
      await onSubmit?.(readFormValues())
    },
    [onSubmit, readFormValues, validateAll]
  )

  const handleReset = React.useCallback(() => {
    const defaults = extractDefaultValues(inputSchema)
    set("/form", defaults)
    onValuesChange?.(defaults)
  }, [inputSchema, onValuesChange, set])

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
      <Renderer spec={spec} registry={nikkaRegistry} />

      {!hideSubmitButton && (
        <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-4">
          {showReset && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={handleReset}
            >
              Reset defaults
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={isSubmitting}
          >
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  )
}

/**
 * Renders a routine configuration form from a module's `input_schema` (with
 * default values hydrated automatically) using `@json-render/react` and
 * `@workspace/hairline` form components.
 */
export function RoutineFormRenderer({
  inputSchema: rawSchema,
  initialValues,
  title,
  description,
  submitLabel = "Save Routine",
  showReset = true,
  isSubmitting = false,
  hideSubmitButton = false,
  className = "",
  onValuesChange,
  onSubmit,
}: RoutineFormRendererProps) {
  const inputSchema = React.useMemo(
    () => parseModuleInputSchema(rawSchema),
    [rawSchema]
  )

  const mergedInitial = React.useMemo(
    () => mergeInputValues(inputSchema, initialValues),
    [inputSchema, initialValues]
  )

  const spec = React.useMemo(
    () =>
      compileInputSchemaToSpec(inputSchema, {
        title,
        description,
        initialValues: mergedInitial,
      }),
    [inputSchema, title, description, mergedInitial]
  )

  const store = React.useMemo(
    () => createStateStore({ form: mergedInitial }),
    [mergedInitial]
  )

  React.useEffect(() => {
    if (!onValuesChange) return
    return store.subscribe(() => {
      const snapshot = store.getSnapshot()
      if (snapshot.form && typeof snapshot.form === "object") {
        onValuesChange(snapshot.form as RoutineFormValues)
      }
    })
  }, [onValuesChange, store])

  const handlers = React.useMemo(
    () => ({
      submit_form: async () => {
        const snapshot = store.getSnapshot()
        const formValues =
          snapshot.form && typeof snapshot.form === "object"
            ? (snapshot.form as RoutineFormValues)
            : extractDefaultValues(inputSchema)
        await onSubmit?.(formValues)
      },
    }),
    [inputSchema, onSubmit, store]
  )

  return (
    <div className={className}>
      <JSONUIProvider
        registry={nikkaRegistry}
        store={store}
        handlers={handlers}
      >
        <RoutineFormInner
          inputSchema={inputSchema}
          spec={spec}
          submitLabel={submitLabel}
          showReset={showReset}
          isSubmitting={isSubmitting}
          hideSubmitButton={hideSubmitButton}
          onSubmit={onSubmit}
          onValuesChange={onValuesChange}
        />
      </JSONUIProvider>
    </div>
  )
}
