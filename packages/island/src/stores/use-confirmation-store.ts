import { create } from "zustand"

export type ConfirmationVariant = "default" | "destructive"

export type ConfirmationStatus = "pending" | "loading" | "confirmed" | "error"

export interface ConfirmationOptions {
  title: string
  description?: string
  confirmLabel?: string
  /** Pass `null` to hide the secondary/cancel button for single-action prompts. */
  cancelLabel?: string | null
  compactLabel?: string
  variant?: ConfirmationVariant
  confirmedMessage?: string
  autoDismissMs?: number
  /** Allow displaying while signed out (e.g. wrong-device redirect prompts). */
  allowUnauthenticated?: boolean
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

export interface ConfirmationStoreState {
  active: boolean
  title: string
  description: string | null
  confirmLabel: string
  cancelLabel: string | null
  compactLabel: string
  variant: ConfirmationVariant
  status: ConfirmationStatus
  confirmedMessage: string
  errorMessage: string | null
  autoDismissMs: number
  allowUnauthenticated: boolean

  ask: (options: ConfirmationOptions) => Promise<boolean>
  confirm: () => Promise<void>
  cancel: () => void
  dismiss: () => void
}

const DEFAULT_AUTO_DISMISS_MS = 2500

let autoDismissTimer: ReturnType<typeof setTimeout> | null = null
let pendingResolver: ((confirmed: boolean) => void) | null = null
let activeOnConfirm: (() => void | Promise<void>) | null = null
let activeOnCancel: (() => void) | null = null
let activeRequestId = 0

function clearAutoDismiss() {
  if (autoDismissTimer !== null) {
    clearTimeout(autoDismissTimer)
    autoDismissTimer = null
  }
}

function resolvePending(confirmed: boolean) {
  if (pendingResolver) {
    const resolve = pendingResolver
    pendingResolver = null
    resolve(confirmed)
  }
}

function resetCallbacks() {
  activeOnConfirm = null
  activeOnCancel = null
}

export const useConfirmationStore = create<ConfirmationStoreState>(
  (set, get) => ({
    active: false,
    title: "Confirm action",
    description: null,
    confirmLabel: "Confirm",
    cancelLabel: "Cancel",
    compactLabel: "Confirm?",
    variant: "default",
    status: "pending",
    confirmedMessage: "Confirmed",
    errorMessage: null,
    autoDismissMs: DEFAULT_AUTO_DISMISS_MS,
    allowUnauthenticated: false,

    ask: (options) => {
      clearAutoDismiss()
      resolvePending(false)
      resetCallbacks()

      activeRequestId += 1
      activeOnConfirm = options.onConfirm ?? null
      activeOnCancel = options.onCancel ?? null

      set({
        active: true,
        title: options.title,
        description: options.description ?? null,
        confirmLabel: options.confirmLabel ?? "Confirm",
        cancelLabel:
          options.cancelLabel === undefined ? "Cancel" : options.cancelLabel,
        compactLabel: options.compactLabel ?? "Confirm?",
        variant: options.variant ?? "default",
        status: "pending",
        confirmedMessage: options.confirmedMessage ?? "Confirmed",
        errorMessage: null,
        autoDismissMs: options.autoDismissMs ?? DEFAULT_AUTO_DISMISS_MS,
        allowUnauthenticated: options.allowUnauthenticated ?? false,
      })

      return new Promise<boolean>((resolve) => {
        pendingResolver = resolve
      })
    },

    confirm: async () => {
      const { active, status, autoDismissMs } = get()
      if (!active || status === "loading" || status === "confirmed") return

      const requestId = activeRequestId
      const onConfirm = activeOnConfirm

      if (onConfirm) {
        set({ status: "loading", errorMessage: null })
        try {
          await onConfirm()
        } catch (error) {
          if (requestId !== activeRequestId) return
          const message =
            error instanceof Error ? error.message : "Action failed"
          set({ status: "error", errorMessage: message })
          clearAutoDismiss()
          autoDismissTimer = setTimeout(() => {
            if (requestId === activeRequestId) {
              get().dismiss()
            }
          }, Math.max(autoDismissMs, 3500))
          return
        }
      }

      if (requestId !== activeRequestId) return

      set({ status: "confirmed", errorMessage: null })
      resolvePending(true)
      resetCallbacks()

      clearAutoDismiss()
      autoDismissTimer = setTimeout(() => {
        if (requestId === activeRequestId) {
          get().dismiss()
        }
      }, autoDismissMs)
    },

    cancel: () => {
      const { active, status } = get()
      if (!active || status === "loading") return

      const onCancel = activeOnCancel
      activeRequestId += 1
      clearAutoDismiss()
      resetCallbacks()
      resolvePending(false)

      set({
        active: false,
        status: "pending",
        errorMessage: null,
        allowUnauthenticated: false,
      })
      onCancel?.()
    },

    dismiss: () => {
      activeRequestId += 1
      clearAutoDismiss()
      resetCallbacks()
      resolvePending(false)
      set({
        active: false,
        status: "pending",
        errorMessage: null,
        allowUnauthenticated: false,
      })
    },
  })
)

export function confirmAction(options: ConfirmationOptions): Promise<boolean> {
  return useConfirmationStore.getState().ask(options)
}
