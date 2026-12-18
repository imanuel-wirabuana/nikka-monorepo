import { create } from "zustand"
import type {
  ActivityOptions,
  ActivityUpdate,
  IslandApi,
  PresentationKind,
} from "@workspace/ui/lib/island"

import { IDLE_ACTIVITY_ID } from "../constants"

export interface IslandStoreState {
  api: IslandApi | null
  presentation: PresentationKind
  activeIds: string[]

  registerApi: (api: IslandApi) => void
  unregisterApi: () => void
  syncSnapshot: (presentation: PresentationKind, activeIds: string[]) => void

  start: (options: ActivityOptions) => void
  update: (id: string, update: ActivityUpdate) => void
  end: (id: string) => void
  expand: (id?: string) => void
  collapse: () => void
  clearAll: () => void
}

export const useIslandStore = create<IslandStoreState>((set, get) => ({
  api: null,
  presentation: "idle",
  activeIds: [],

  registerApi: (api) => set({ api }),
  unregisterApi: () => set({ api: null, presentation: "idle", activeIds: [] }),
  syncSnapshot: (presentation, activeIds) => set({ presentation, activeIds }),

  start: (options) => {
    const api = get().api
    if (!api) return
    if (options.id !== IDLE_ACTIVITY_ID) {
      api.end(IDLE_ACTIVITY_ID)
    }
    api.start(options)
  },
  update: (id, update) => {
    get().api?.update(id, update)
  },
  end: (id) => {
    get().api?.end(id)
  },
  expand: (id) => {
    get().api?.expand(id)
  },
  collapse: () => {
    get().api?.collapse()
  },
  clearAll: () => {
    const { api, activeIds } = get()
    for (const id of activeIds) {
      api?.end(id)
    }
  },
}))
