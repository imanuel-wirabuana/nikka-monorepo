import { create } from "zustand"

const DEFAULT_HABITS = [
  "Drink water",
  "5-min stretch",
  "Review today's plan",
  "Deep work block",
  "Evening wind-down",
]

export interface DailyRoutineConfig {
  title?: string
  habits?: string[]
}

export interface DailyRoutineStoreState {
  active: boolean
  title: string
  habits: string[]
  completed: number

  start: (config?: DailyRoutineConfig) => void
  completeNext: () => void
  end: () => void
}

let autoDismissTimer: ReturnType<typeof setTimeout> | null = null

function clearAutoDismiss() {
  if (autoDismissTimer !== null) {
    clearTimeout(autoDismissTimer)
    autoDismissTimer = null
  }
}

export const useDailyRoutineStore = create<DailyRoutineStoreState>(
  (set, get) => ({
    active: false,
    title: "Morning Routine",
    habits: DEFAULT_HABITS,
    completed: 0,

    start: (config) => {
      clearAutoDismiss()
      set({
        active: true,
        title: config?.title ?? "Morning Routine",
        habits: config?.habits?.length ? config.habits : DEFAULT_HABITS,
        completed: 0,
      })
    },

    completeNext: () => {
      const { active, completed, habits } = get()
      if (!active) return

      const nextCompleted = Math.min(completed + 1, habits.length)
      set({ completed: nextCompleted })

      if (nextCompleted >= habits.length) {
        clearAutoDismiss()
        autoDismissTimer = setTimeout(() => {
          get().end()
        }, 3500)
      }
    },

    end: () => {
      clearAutoDismiss()
      set({ active: false, completed: 0 })
    },
  })
)
