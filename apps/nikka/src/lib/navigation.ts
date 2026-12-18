import type { EmptyStateScene } from "@workspace/hairline/components/empty-state"

import type { NikkaTab } from "@/stores/use-nav-store"

export interface TabEmptyStateConfig {
  scene: EmptyStateScene
  title: string
  description: string
}

export const TAB_EMPTY_STATES: Record<NikkaTab, TabEmptyStateConfig> = {
  "my-routine": {
    scene: "inbox",
    title: "My Routine",
    description: "Your daily routines and habits will appear here.",
  },
  "explore-modules": {
    scene: "search",
    title: "Explore Modules",
    description:
      "Discover and attach modular tools to your Nikka workspace. Modules will appear here.",
  },
  settings: {
    scene: "done",
    title: "Settings",
    description: "Workspace preferences and account settings will appear here.",
  },
}
