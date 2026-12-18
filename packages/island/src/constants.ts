export const IDLE_ACTIVITY_ID = "idle-status"
export const IDLE_RESUME_DELAY_MS = 800

export const ISLAND_PRIORITY = {
  /** Interactive confirmation prompts — always take the primary slot. */
  CONFIRMATION: 100,
  /** Ongoing domain activities (routines, timers, focus sessions) — attached pill when split. */
  ONGOING: 20,
  /** Toast-like operation feedback — detached capsule when split, queued FIFO for 3+ activities. */
  OPERATION: 10,
  /** Default idle ambient activity — yields automatically whenever any other activity is active. */
  IDLE: 0,
} as const

export type IslandPriorityTier =
  (typeof ISLAND_PRIORITY)[keyof typeof ISLAND_PRIORITY]
