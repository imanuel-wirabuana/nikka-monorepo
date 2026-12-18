import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { Input } from "@workspace/hairline/components/input"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { Select } from "@workspace/hairline/components/select"
import { Switch } from "@workspace/hairline/components/switch"
import { Tabs } from "@workspace/hairline/components/tabs"
import { Textarea } from "@workspace/hairline/components/textarea"
import { SaveIcon } from "@workspace/hairline/icons/save"
import { SparklesIcon } from "@workspace/hairline/icons/sparkles"
import { TrashIcon } from "@workspace/hairline/icons/trash"

import { slugifyModuleName } from "../lib/module-presets"
import type { EditorMode, EditorSection, ModuleDraft } from "../types"
import { InputSchemaBuilder } from "./input-schema-builder"
import { OutputSchemaBuilder } from "./output-schema-builder"

const RUNNER_TYPE_OPTIONS = [
  { value: "ai-generate", label: "ai-generate (LLM + json-render)" },
  { value: "http-fetch", label: "http-fetch (API / RSS)" },
  { value: "static-checklist", label: "static-checklist" },
]

const CATEGORY_OPTIONS = [
  { value: "ai", label: "AI" },
  { value: "wellness", label: "Wellness" },
  { value: "productivity", label: "Productivity" },
  { value: "learning", label: "Learning" },
  { value: "general", label: "General" },
]

export interface ModuleEditorPaneProps {
  draft: ModuleDraft
  isCreating: boolean
  isDirty: boolean
  isSaving: boolean
  isTogglingPublish: boolean
  editorSection: EditorSection
  editorMode: EditorMode
  onEditorSectionChange: (section: EditorSection) => void
  onEditorModeChange: (mode: EditorMode) => void
  onPatchDraft: (patch: Partial<ModuleDraft>) => void
  onSetInputSchema: (schema: ModuleDraft["input_schema"]) => void
  onSetOutputSchema: (schema: ModuleDraft["output_schema"]) => void
  onLoadAiPreset: () => void
  onSave: () => void
  onTogglePublish: () => void
  onDelete: () => void
}

export function ModuleEditorPane({
  draft,
  isCreating,
  isDirty,
  isSaving,
  isTogglingPublish,
  editorSection,
  editorMode,
  onEditorSectionChange,
  onEditorModeChange,
  onPatchDraft,
  onSetInputSchema,
  onSetOutputSchema,
  onLoadAiPreset,
  onSave,
  onTogglePublish,
  onDelete,
}: ModuleEditorPaneProps) {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col border-r border-border/70 bg-background">
      {/* Top toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-sm font-semibold text-foreground">
            {draft.name.trim() || (isCreating ? "New Module" : "Untitled Module")}
          </h1>
          <Badge
            tone={draft.is_published ? "success" : "neutral"}
            size="sm"
            dot={draft.is_published ? true : undefined}
          >
            {draft.is_published ? "Published" : "Draft"}
          </Badge>
          {isDirty && (
            <Badge tone="warning" size="sm" outline>
              Unsaved
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            icon={<SparklesIcon className="size-3.5" />}
            onClick={onLoadAiPreset}
          >
            Load AI Starter
          </Button>
          {!isCreating && draft.id !== null && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                loading={isTogglingPublish}
                onClick={onTogglePublish}
              >
                {draft.is_published ? "Unpublish" : "Publish"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="xs"
                icon={<TrashIcon className="size-3.5" />}
                onClick={onDelete}
              >
                Delete
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="primary"
            size="xs"
            loading={isSaving}
            icon={<SaveIcon className="size-3.5" />}
            onClick={onSave}
          >
            {isCreating ? "Create Module" : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Section tabs + Visual/JSON mode */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 px-5 py-2">
        <Tabs
          label="Module editor sections"
          value={editorSection}
          onValueChange={(next) =>
            onEditorSectionChange(next as EditorSection)
          }
          items={[
            { value: "general", label: "General" },
            {
              value: "input",
              label: `Input Schema (${draft.input_schema.fields.length})`,
            },
            {
              value: "output",
              label: `Output Schema (${draft.output_schema.actions.length})`,
            },
          ]}
        />

        {editorSection !== "general" && (
          <SegmentedControl
            label="Schema editor mode"
            size="sm"
            value={editorMode}
            onValueChange={(next) => onEditorModeChange(next as EditorMode)}
            options={[
              { value: "visual", label: "Visual" },
              { value: "json", label: "JSON" },
            ]}
          />
        )}
      </div>

      {/* Scrollable editor body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {editorSection === "general" && (
          <div className="flex max-w-xl flex-col gap-4">
            <Input
              label="Module Name"
              placeholder="e.g. AI Generate"
              required
              value={draft.name}
              onValueChange={(name) =>
                onPatchDraft({
                  name,
                  ...(isCreating && !draft.slug
                    ? { slug: slugifyModuleName(name) }
                    : {}),
                })
              }
            />

            <Input
              label="Slug"
              placeholder="e.g. ai-generate"
              hint="Unique lowercase identifier used by routines and runners."
              required
              value={draft.slug}
              onValueChange={(slug) =>
                onPatchDraft({ slug: slugifyModuleName(slug) })
              }
            />

            <Textarea
              label="Description"
              placeholder="Explain what routines users can build from this module..."
              minRows={3}
              value={draft.description}
              onValueChange={(description) => onPatchDraft({ description })}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Category"
                value={draft.category}
                options={CATEGORY_OPTIONS}
                onValueChange={(category) => onPatchDraft({ category })}
              />
              <Select
                label="Runner Type"
                value={draft.runner_type}
                options={RUNNER_TYPE_OPTIONS}
                onValueChange={(runner_type) => onPatchDraft({ runner_type })}
              />
            </div>

            <div className="rounded-xl border border-border/70 bg-card p-3.5">
              <Switch
                label="Published"
                description="Published modules are visible to all users in Explore Modules."
                checked={draft.is_published}
                labelPosition="start"
                onCheckedChange={(is_published) =>
                  onPatchDraft({ is_published })
                }
              />
            </div>
          </div>
        )}

        {editorSection === "input" && (
          <InputSchemaBuilder
            schema={draft.input_schema}
            mode={editorMode}
            onChange={onSetInputSchema}
          />
        )}

        {editorSection === "output" && (
          <OutputSchemaBuilder
            schema={draft.output_schema}
            mode={editorMode}
            onChange={onSetOutputSchema}
          />
        )}
      </div>
    </section>
  )
}
