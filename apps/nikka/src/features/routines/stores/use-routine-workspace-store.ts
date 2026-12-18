import { create } from "zustand"

import { getLocalIsoDate, shiftIsoDate } from "../lib/date-utils"
import type { RoutineInspectorTab } from "../types"

interface RoutineWorkspaceState {
  selectedModuleId: number | null
  isModuleSheetOpen: boolean
  moduleSearchQuery: string
  moduleCategoryFilter: string

  selectedRoutineId: number | null
  isRoutineSheetOpen: boolean
  routineSearchQuery: string
  selectedDate: string
  inspectorTab: RoutineInspectorTab

  openModuleSheet: (id: number) => void
  closeModuleSheet: () => void
  setModuleSearchQuery: (query: string) => void
  setModuleCategoryFilter: (category: string) => void

  openRoutineSheet: (id: number, tab?: RoutineInspectorTab) => void
  closeRoutineSheet: () => void
  setRoutineSearchQuery: (query: string) => void
  setSelectedDate: (isoDate: string) => void
  stepSelectedDate: (deltaDays: number) => void
  resetToToday: () => void
  setInspectorTab: (tab: RoutineInspectorTab) => void
}

export const useRoutineWorkspaceStore = create<RoutineWorkspaceState>(
  (set) => ({
    selectedModuleId: null,
    isModuleSheetOpen: false,
    moduleSearchQuery: "",
    moduleCategoryFilter: "all",

    selectedRoutineId: null,
    isRoutineSheetOpen: false,
    routineSearchQuery: "",
    selectedDate: getLocalIsoDate(),
    inspectorTab: "today",

    openModuleSheet: (selectedModuleId) =>
      set({ selectedModuleId, isModuleSheetOpen: true }),
    closeModuleSheet: () => set({ isModuleSheetOpen: false }),
    setModuleSearchQuery: (moduleSearchQuery) => set({ moduleSearchQuery }),
    setModuleCategoryFilter: (moduleCategoryFilter) =>
      set({ moduleCategoryFilter }),

    openRoutineSheet: (selectedRoutineId, tab) =>
      set((state) => ({
        selectedRoutineId,
        isRoutineSheetOpen: true,
        inspectorTab: tab ?? state.inspectorTab,
      })),
    closeRoutineSheet: () => set({ isRoutineSheetOpen: false }),
    setRoutineSearchQuery: (routineSearchQuery) => set({ routineSearchQuery }),
    setSelectedDate: (selectedDate) => set({ selectedDate }),
    stepSelectedDate: (deltaDays) =>
      set((state) => ({
        selectedDate: shiftIsoDate(state.selectedDate, deltaDays),
      })),
    resetToToday: () => set({ selectedDate: getLocalIsoDate() }),
    setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  })
)
