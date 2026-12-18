import * as React from "react"
import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { CodeBlock } from "@workspace/hairline/components/code-block"
import { EmptyState } from "@workspace/hairline/components/empty-state"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { EyeIcon } from "@workspace/hairline/icons/eye"
import {
  buildFallbackOutputSpec,
  buildOutputSystemPrompt,
  RoutineFormRenderer,
  RoutineOutputRenderer,
  type RoutineFormValues,
  type RoutineOutputActionEvent,
} from "@workspace/render"

import { buildSampleOutputData } from "../lib/module-presets"
import type {
  ModuleDraft,
  PreviewActionLogEntry,
  PreviewTab,
} from "../types"

export interface ModulePreviewPaneProps {
  draft: ModuleDraft
  previewTab: PreviewTab
  lastSubmittedValues: RoutineFormValues | null
  previewActionLog: PreviewActionLogEntry[]
  onPreviewTabChange: (tab: PreviewTab) => void
  onTestFormSubmit: (values: RoutineFormValues) => void
  onPreviewOutputAction: (event: RoutineOutputActionEvent) => void
  onClearActionLog: () => void
}

export function ModulePreviewPane({
  draft,
  previewTab,
  lastSubmittedValues,
  previewActionLog,
  onPreviewTabChange,
  onTestFormSubmit,
  onPreviewOutputAction,
  onClearActionLog,
}: ModulePreviewPaneProps) {
  const sampleOutputData = React.useMemo(
    () => buildSampleOutputData(draft),
    [draft]
  )

  const sampleOutputSpec = React.useMemo(
    () =>
      buildFallbackOutputSpec(
        draft.name || "Routine Output",
        sampleOutputData,
        draft.output_schema
      ),
    [draft.name, draft.output_schema, sampleOutputData]
  )

  const systemPrompt = React.useMemo(
    () => buildOutputSystemPrompt(draft.output_schema),
    [draft.output_schema]
  )

  return (
    <aside className="flex min-h-0 w-[420px] shrink-0 flex-col bg-muted/20 xl:w-[460px]">
      <div className="flex shrink-0 flex-col gap-3 border-b border-border/70 bg-background px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <EyeIcon className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">
              Live json-render Preview
            </h2>
          </div>
          <Badge tone="primary" size="sm" outline>
            Interactive
          </Badge>
        </div>

        <SegmentedControl
          label="Live preview mode"
          size="sm"
          block
          value={previewTab}
          onValueChange={(next) => onPreviewTabChange(next as PreviewTab)}
          options={[
            { value: "input-form", label: "Input Form" },
            { value: "output-ui", label: "Output UI" },
            { value: "prompt", label: "LLM Prompt" },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {previewTab === "input-form" && (
          <div className="flex flex-col gap-4">
            {draft.input_schema.fields.length === 0 ? (
              <div className="py-10">
                <EmptyState
                  scene="search"
                  title="No input fields defined"
                  description="Add fields in Input Schema (or click Load AI Starter) to preview the generated routine form."
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                <RoutineFormRenderer
                  inputSchema={draft.input_schema}
                  title={draft.name.trim() || "New Routine"}
                  description={
                    draft.description.trim() ||
                    "Previewing compiled json-render form with module defaults."
                  }
                  submitLabel="Test Submit"
                  onSubmit={onTestFormSubmit}
                />
              </div>
            )}

            {lastSubmittedValues && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Captured routines.input_values payload
                </span>
                <CodeBlock
                  language="json"
                  filename="input_values.json"
                  code={JSON.stringify(lastSubmittedValues, null, 2)}
                />
              </div>
            )}
          </div>
        )}

        {previewTab === "output-ui" && (
          <div className="flex flex-col gap-4">
            <RoutineOutputRenderer
              spec={sampleOutputSpec}
              outputData={sampleOutputData}
              outputSchema={draft.output_schema}
              fallbackTitle={draft.name || "Routine Output"}
              onAction={onPreviewOutputAction}
            />

            <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Triggered Action Log ({previewActionLog.length})
                </span>
                {previewActionLog.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={onClearActionLog}
                  >
                    Clear
                  </Button>
                )}
              </div>

              {previewActionLog.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Click any action button in the card above to test{" "}
                  <code>output_schema.actions</code> and <code>islandcn</code>{" "}
                  confirmations.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {previewActionLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 font-mono text-[11px]"
                    >
                      <span className="truncate font-medium text-foreground">
                        {entry.actionName}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {entry.at}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {previewTab === "prompt" && (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-muted-foreground">
              System prompt generated by{" "}
              <code>buildOutputSystemPrompt(output_schema)</code> for Phase
              3&apos;s AI runner.
            </p>
            <CodeBlock
              language="markdown"
              filename="system-prompt.md"
              code={systemPrompt}
              collapseAfter={36}
            />
          </div>
        )}
      </div>
    </aside>
  )
}
