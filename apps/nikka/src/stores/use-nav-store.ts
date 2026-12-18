import { create } from "zustand"

export type NikkaTab = "my-routine" | "explore-modules" | "settings"

interface NavState {
  activeTab: NikkaTab
  setActiveTab: (tab: NikkaTab) => void
}

export const useNavStore = create<NavState>((set) => ({
  activeTab: "my-routine",
  setActiveTab: (activeTab) => set({ activeTab }),
}))
