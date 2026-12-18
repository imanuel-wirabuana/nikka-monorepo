import type { RoutineFormValues, RoutineOutputActionEvent } from "@workspace/render"

import { AdminHeader } from "@/components/admin-header"

import {
  notifyPreviewSubmit,
  useDeleteModuleMutation,
  useSaveModuleMutation,
  useTogglePublishModuleMutation,
} from "../hooks/use-module-mutations"
import { useModulesQuery } from "../hooks/use-modules-query"
import { useModuleStudioStore } from "../stores/use-module-studio-store"
import { ModuleEditorPane } from "./module-editor-pane"
import { ModuleListPane } from "./module-list-pane"
import { ModulePreviewPane } from "./module-preview-pane"

export interface ModuleStudioShellProps {
  email?: string
  onSignOut: () => void
}

export function ModuleStudioShell({
  email,
  onSignOut,
}: ModuleStudioShellProps) {
  const { data: modules = [], isLoading, error } = useModulesQuery()
  const saveMutation = useSaveModuleMutation()
  const togglePublishMutation = useTogglePublishModuleMutation()
  const deleteMutation = useDeleteModuleMutation()

  const selectedModuleId = useModuleStudioStore((s) => s.selectedModuleId)
  const isCreating = useModuleStudioStore((s) => s.isCreating)
  const draft = useModuleStudioStore((s) => s.draft)
  const isDirty = useModuleStudioStore((s) => s.isDirty)
  const editorSection = useModuleStudioStore((s) => s.editorSection)
  const editorMode = useModuleStudioStore((s) => s.editorMode)
  const previewTab = useModuleStudioStore((s) => s.previewTab)
  const searchQuery = useModuleStudioStore((s) => s.searchQuery)
  const statusFilter = useModuleStudioStore((s) => s.statusFilter)
  const lastSubmittedValues = useModuleStudioStore((s) => s.lastSubmittedValues)
  const previewActionLog = useModuleStudioStore((s) => s.previewActionLog)

  const selectModule = useModuleStudioStore((s) => s.selectModule)
  const startNewModule = useModuleStudioStore((s) => s.startNewModule)
  const loadAiGeneratePreset = useModuleStudioStore(
    (s) => s.loadAiGeneratePreset
  )
  const patchDraft = useModuleStudioStore((s) => s.patchDraft)
  const setInputSchema = useModuleStudioStore((s) => s.setInputSchema)
  const setOutputSchema = useModuleStudioStore((s) => s.setOutputSchema)
  const setEditorSection = useModuleStudioStore((s) => s.setEditorSection)
  const setEditorMode = useModuleStudioStore((s) => s.setEditorMode)
  const setPreviewTab = useModuleStudioStore((s) => s.setPreviewTab)
  const setSearchQuery = useModuleStudioStore((s) => s.setSearchQuery)
  const setStatusFilter = useModuleStudioStore((s) => s.setStatusFilter)
  const setLastSubmittedValues = useModuleStudioStore(
    (s) => s.setLastSubmittedValues
  )
  const appendPreviewAction = useModuleStudioStore((s) => s.appendPreviewAction)
  const clearPreviewActionLog = useModuleStudioStore(
    (s) => s.clearPreviewActionLog
  )

  const handleSave = () => {
    void saveMutation.mutateAsync(draft).catch(() => {})
  }

  const handleTogglePublish = () => {
    if (draft.id === null) return
    void togglePublishMutation
      .mutateAsync({
        id: draft.id,
        name: draft.name || draft.slug,
        nextPublished: !draft.is_published,
      })
      .catch(() => {})
  }

  const handleDelete = () => {
    if (draft.id === null) return
    deleteMutation.requestDelete({
      id: draft.id,
      name: draft.name || draft.slug,
    })
  }

  const handleTestFormSubmit = (values: RoutineFormValues) => {
    setLastSubmittedValues(values)
    notifyPreviewSubmit(Object.keys(values).length)
  }

  const handlePreviewOutputAction = (event: RoutineOutputActionEvent) => {
    appendPreviewAction(event.actionName, event.params)
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <AdminHeader email={email} onSignOut={onSignOut} />

      <main className="flex min-h-0 flex-1 overflow-hidden">
        <ModuleListPane
          modules={modules}
          isLoading={isLoading}
          error={error instanceof Error ? error.message : null}
          selectedModuleId={selectedModuleId}
          isCreating={isCreating}
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          onSearchChange={setSearchQuery}
          onStatusFilterChange={setStatusFilter}
          onSelectModule={selectModule}
          onStartNewModule={startNewModule}
        />

        <ModuleEditorPane
          draft={draft}
          isCreating={isCreating}
          isDirty={isDirty}
          isSaving={saveMutation.isPending}
          isTogglingPublish={togglePublishMutation.isPending}
          editorSection={editorSection}
          editorMode={editorMode}
          onEditorSectionChange={setEditorSection}
          onEditorModeChange={setEditorMode}
          onPatchDraft={patchDraft}
          onSetInputSchema={setInputSchema}
          onSetOutputSchema={setOutputSchema}
          onLoadAiPreset={loadAiGeneratePreset}
          onSave={handleSave}
          onTogglePublish={handleTogglePublish}
          onDelete={handleDelete}
        />

        <ModulePreviewPane
          draft={draft}
          previewTab={previewTab}
          lastSubmittedValues={lastSubmittedValues}
          previewActionLog={previewActionLog}
          onPreviewTabChange={setPreviewTab}
          onTestFormSubmit={handleTestFormSubmit}
          onPreviewOutputAction={handlePreviewOutputAction}
          onClearActionLog={clearPreviewActionLog}
        />
      </main>
    </div>
  )
}
