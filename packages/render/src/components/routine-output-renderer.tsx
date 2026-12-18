import * as React from "react"
import type { Spec } from "@json-render/core"
import { JSONUIProvider, Renderer } from "@json-render/react"
import { confirmAction, notifyOperation } from "@workspace/island"

import { buildFallbackOutputSpec, validateOutputSpec } from "../prompt"
import { nikkaRegistry } from "../registry"
import {
  parseModuleOutputSchema,
  type ModuleOutputActionDef,
  type ModuleOutputSchema,
  type RoutineOutputActionEvent,
} from "../types"

export interface RoutineOutputRendererProps {
  spec: Spec | unknown
  outputData?: Record<string, unknown> | null
  outputSchema?: ModuleOutputSchema | unknown
  fallbackTitle?: string
  loading?: boolean
  className?: string
  onAction?: (event: RoutineOutputActionEvent) => void | Promise<void>
}

function isSafeExternalUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false
  try {
    const parsed = new URL(raw)
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}

/**
 * Renders a daily routine run's generative UI (`routine_runs.output_spec`)
 * with Hairline UI components, validating against `nikkaOutputCatalog` and
 * wiring `output_schema.actions` through `ActionProvider` + `islandcn`.
 */
export function RoutineOutputRenderer({
  spec: rawSpec,
  outputData,
  outputSchema: rawOutputSchema,
  fallbackTitle = "Routine Output",
  loading = false,
  className = "",
  onAction,
}: RoutineOutputRendererProps) {
  const outputSchema = React.useMemo(
    () => (rawOutputSchema ? parseModuleOutputSchema(rawOutputSchema) : undefined),
    [rawOutputSchema]
  )

  const actionDefsByName = React.useMemo(() => {
    const map = new Map<string, ModuleOutputActionDef>()
    for (const def of outputSchema?.actions ?? []) {
      map.set(def.name, def)
    }
    return map
  }, [outputSchema])

  const resolvedSpec = React.useMemo<Spec>(() => {
    const validated = validateOutputSpec(rawSpec, outputSchema)
    if (validated.valid && validated.spec) {
      return validated.spec
    }
    return buildFallbackOutputSpec(fallbackTitle, outputData, outputSchema)
  }, [rawSpec, outputSchema, fallbackTitle, outputData])

  const initialState = React.useMemo<Record<string, unknown>>(
    () => ({
      ...(resolvedSpec.state ?? {}),
      output: outputData ?? {},
    }),
    [resolvedSpec.state, outputData]
  )

  const dispatchAction = React.useCallback(
    async (actionName: string, params: Record<string, unknown>) => {
      const def = actionDefsByName.get(actionName)
      if (outputSchema && outputSchema.actions.length > 0 && !def) {
        notifyOperation({
          title: "Action not permitted",
          description: `"${actionName}" is not declared in this module's output schema.`,
          status: "error",
          autoDismissMs: 2800,
        })
        return
      }

      const execute = async () => {
        if (actionName === "copy_content" && typeof params.text === "string") {
          try {
            await navigator.clipboard.writeText(params.text)
            notifyOperation({
              title:
                typeof params.label === "string"
                  ? `Copied ${params.label}`
                  : "Copied to clipboard",
              status: "success",
              autoDismissMs: 2200,
            })
          } catch {
            notifyOperation({
              title: "Could not copy to clipboard",
              status: "error",
              autoDismissMs: 2500,
            })
          }
        }

        if (actionName === "open_url") {
          if (isSafeExternalUrl(params.url)) {
            window.open(params.url, "_blank", "noopener,noreferrer")
          } else {
            notifyOperation({
              title: "Blocked unsafe URL",
              status: "error",
              autoDismissMs: 2500,
            })
            return
          }
        }

        await onAction?.({
          actionName,
          params,
          definition: def,
        })
      }

      if (def?.confirm) {
        await confirmAction({
          title: def.confirm.title,
          description: def.confirm.description,
          confirmLabel: def.confirm.confirmLabel ?? def.label,
          cancelLabel: def.confirm.cancelLabel ?? "Cancel",
          variant: def.confirm.variant ?? "default",
          onConfirm: execute,
        })
        return
      }

      await execute()
    },
    [actionDefsByName, onAction, outputSchema]
  )

  const handlers = React.useMemo(
    () => ({
      mark_complete: (params: Record<string, unknown>) =>
        dispatchAction("mark_complete", params ?? {}),
      copy_content: (params: Record<string, unknown>) =>
        dispatchAction("copy_content", params ?? {}),
      bookmark: (params: Record<string, unknown>) =>
        dispatchAction("bookmark", params ?? {}),
      regenerate: (params: Record<string, unknown>) =>
        dispatchAction("regenerate", params ?? {}),
      open_url: (params: Record<string, unknown>) =>
        dispatchAction("open_url", params ?? {}),
      custom_action: (params: Record<string, unknown>) => {
        const name =
          typeof params?.name === "string" ? params.name : "custom_action"
        const payload =
          params?.payload && typeof params.payload === "object"
            ? (params.payload as Record<string, unknown>)
            : {}
        return dispatchAction(name, payload)
      },
    }),
    [dispatchAction]
  )

  return (
    <div className={className}>
      <JSONUIProvider
        registry={nikkaRegistry}
        initialState={initialState}
        handlers={handlers}
      >
        <Renderer
          spec={resolvedSpec}
          registry={nikkaRegistry}
          loading={loading}
        />
      </JSONUIProvider>
    </div>
  )
}
