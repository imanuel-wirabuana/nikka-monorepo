import { create } from "zustand"

export type OperationStatus = "loading" | "success" | "error" | "info"

export interface OperationItem {
  id: string
  title: string
  description: string | null
  status: OperationStatus
  autoDismissMs: number
  revision: number
}

export interface OperationOptions {
  id?: string
  title: string
  description?: string
  status?: OperationStatus
  autoDismissMs?: number
}

export interface OperationUpdateOptions {
  title?: string
  description?: string | null
  status?: OperationStatus
  autoDismissMs?: number
}

export interface RunOperationOptions<T> {
  id?: string
  title: string
  loadingMessage?: string
  successMessage?: string | ((result: T) => string)
  errorMessage?: string | ((error: unknown) => string)
  autoDismissMs?: number
  run: () => Promise<T>
}

export interface OperationStoreState {
  operations: OperationItem[]

  start: (options: OperationOptions) => string
  update: (id: string, patch: OperationUpdateOptions) => void
  dismiss: (id: string) => void
  clearAll: () => void
}

const DEFAULT_AUTO_DISMISS_MS = 2800

let operationSeq = 0
const dismissTimers = new Map<string, ReturnType<typeof setTimeout>>()

function clearDismissTimer(id: string) {
  const timer = dismissTimers.get(id)
  if (timer !== undefined) {
    clearTimeout(timer)
    dismissTimers.delete(id)
  }
}

function scheduleDismiss(
  id: string,
  status: OperationStatus,
  autoDismissMs: number,
  dismiss: (id: string) => void
) {
  clearDismissTimer(id)
  if (status === "loading" || autoDismissMs <= 0) return

  const delay = status === "error" ? Math.max(autoDismissMs, 3500) : autoDismissMs
  const timer = setTimeout(() => {
    dismissTimers.delete(id)
    dismiss(id)
  }, delay)
  dismissTimers.set(id, timer)
}

export const useOperationStore = create<OperationStoreState>((set, get) => ({
  operations: [],

  start: (options) => {
    const id = options.id ?? `op-${++operationSeq}`
    const status = options.status ?? "info"
    const autoDismissMs = options.autoDismissMs ?? DEFAULT_AUTO_DISMISS_MS

    set((state) => {
      const existing = state.operations.find((item) => item.id === id)
      const nextItem: OperationItem = {
        id,
        title: options.title,
        description: options.description ?? null,
        status,
        autoDismissMs,
        revision: (existing?.revision ?? 0) + 1,
      }

      if (existing) {
        return {
          operations: state.operations.map((item) =>
            item.id === id ? nextItem : item
          ),
        }
      }

      return { operations: [...state.operations, nextItem] }
    })

    scheduleDismiss(id, status, autoDismissMs, get().dismiss)
    return id
  },

  update: (id, patch) => {
    let updated: OperationItem | null = null

    set((state) => {
      const operations = state.operations.map((item) => {
        if (item.id !== id) return item
        updated = {
          ...item,
          title: patch.title ?? item.title,
          description:
            patch.description !== undefined
              ? patch.description
              : item.description,
          status: patch.status ?? item.status,
          autoDismissMs: patch.autoDismissMs ?? item.autoDismissMs,
          revision: item.revision + 1,
        }
        return updated
      })
      return { operations }
    })

    if (updated !== null) {
      const item: OperationItem = updated
      scheduleDismiss(item.id, item.status, item.autoDismissMs, get().dismiss)
    }
  },

  dismiss: (id) => {
    clearDismissTimer(id)
    set((state) => ({
      operations: state.operations.filter((item) => item.id !== id),
    }))
  },

  clearAll: () => {
    for (const id of dismissTimers.keys()) {
      clearDismissTimer(id)
    }
    set({ operations: [] })
  },
}))

export function notifyOperation(options: OperationOptions): string {
  return useOperationStore.getState().start(options)
}

export async function runOperation<T>(
  options: RunOperationOptions<T>
): Promise<T> {
  const store = useOperationStore.getState()
  const id = store.start({
    id: options.id,
    title: options.title,
    description: options.loadingMessage ?? "Working...",
    status: "loading",
    autoDismissMs: options.autoDismissMs,
  })

  try {
    const result = await options.run()
    const successDesc =
      typeof options.successMessage === "function"
        ? options.successMessage(result)
        : (options.successMessage ?? "Completed")

    useOperationStore.getState().update(id, {
      status: "success",
      description: successDesc,
    })
    return result
  } catch (error) {
    const errorDesc =
      typeof options.errorMessage === "function"
        ? options.errorMessage(error)
        : (options.errorMessage ??
          (error instanceof Error ? error.message : "Operation failed"))

    useOperationStore.getState().update(id, {
      status: "error",
      description: errorDesc,
    })
    throw error
  }
}
