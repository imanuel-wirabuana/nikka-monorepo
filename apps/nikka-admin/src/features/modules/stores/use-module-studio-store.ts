import type {
  ModuleInputSchema,
  ModuleOutputSchema,
  RoutineFormValues,
} from "@workspace/render"
import { create } from "zustand"

import {
  createAiGeneratePreset,
  createEmptyModuleDraft,
  moduleRowToDraft,
} from "../lib/module-presets"
import type {
  EditorMode,
  EditorSection,
  ModuleDraft,
  ModuleRow,
  ModuleStatusFilter,
  PreviewActionLogEntry,
  PreviewTab,
} from "../types"

interface ModuleStudioState {
  selectedModuleId: number | null
  isCreating: boolean
  draft: ModuleDraft
  isDirty: boolean
  editorSection: EditorSection
  editorMode: EditorMode
  previewTab: PreviewTab
  searchQuery: string
  statusFilter: ModuleStatusFilter
  lastSubmittedValues: RoutineFormValues | null
  previewActionLog: PreviewActionLogEntry[]

  selectModule: (row: ModuleRow) => void
  startNewModule: () => void
  loadAiGeneratePreset: () => void
  patchDraft: (patch: Partial<ModuleDraft>) => void
  setInputSchema: (schema: ModuleInputSchema) => void
  setOutputSchema: (schema: ModuleOutputSchema) => void
  markSaved: (savedRow: ModuleRow) => void
  clearSelectionAfterDelete: (deletedId: number) => void

  setEditorSection: (section: EditorSection) => void
  setEditorMode: (mode: EditorMode) => void
  setPreviewTab: (tab: PreviewTab) => void
  setSearchQuery: (query: string) => void
  setStatusFilter: (filter: ModuleStatusFilter) => void
  setLastSubmittedValues: (values: RoutineFormValues | null) => void
  appendPreviewAction: (
    actionName: string,
    params: Record<string, unknown>
  ) => void
  clearPreviewActionLog: () => void
}

export const useModuleStudioStore = create<ModuleStudioState>((set) => ({
  selectedModuleId: null,
  isCreating: true,
  draft: createEmptyModuleDraft(),
  isDirty: false,
  editorSection: "general",
  editorMode: "visual",
  previewTab: "input-form",
  searchQuery: "",
  statusFilter: "all",
  lastSubmittedValues: null,
  previewActionLog: [],

  selectModule: (row) =>
    set({
      selectedModuleId: row.id,
      isCreating: false,
      draft: moduleRowToDraft(row),
      isDirty: false,
      lastSubmittedValues: null,
      previewActionLog: [],
    }),

  startNewModule: () =>
    set({
      selectedModuleId: null,
      isCreating: true,
      draft: createEmptyModuleDraft(),
      isDirty: false,
      editorSection: "general",
      lastSubmittedValues: null,
      previewActionLog: [],
    }),

  loadAiGeneratePreset: () =>
    set((state) => ({
      draft: createAiGeneratePreset(state.draft.id),
      isDirty: true,
      lastSubmittedValues: null,
      previewActionLog: [],
    })),

  patchDraft: (patch) =>
    set((state) => ({
      draft: { ...state.draft, ...patch },
      isDirty: true,
    })),

  setInputSchema: (input_schema) =>
    set((state) => ({
      draft: { ...state.draft, input_schema },
      isDirty: true,
    })),

  setOutputSchema: (output_schema) =>
    set((state) => ({
      draft: { ...state.draft, output_schema },
      isDirty: true,
    })),

  markSaved: (savedRow) =>
    set({
      selectedModuleId: savedRow.id,
      isCreating: false,
      draft: moduleRowToDraft(savedRow),
      isDirty: false,
    }),

  clearSelectionAfterDelete: (deletedId) =>
    set((state) => {
      if (state.selectedModuleId !== deletedId) return state
      return {
        selectedModuleId: null,
        isCreating: true,
        draft: createEmptyModuleDraft(),
        isDirty: false,
        lastSubmittedValues: null,
        previewActionLog: [],
      }
    }),

  setEditorSection: (editorSection) => set({ editorSection }),
  setEditorMode: (editorMode) => set({ editorMode }),
  setPreviewTab: (previewTab) => set({ previewTab }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setLastSubmittedValues: (lastSubmittedValues) => set({ lastSubmittedValues }),

  appendPreviewAction: (actionName, params) =>
    set((state) => ({
      previewActionLog: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          actionName,
          params,
          at: new Date().toLocaleTimeString(),
        },
        ...state.previewActionLog.slice(0, 19),
      ],
    })),

  clearPreviewActionLog: () => set({ previewActionLog: [] }),
}))
