import { useEffect } from "react"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_PWA_URL =
  import.meta.env.VITE_NIKKA_PWA_URL || "http://localhost:5175"

export function useMobileRedirect() {
  useEffect(() => {
    void confirmAction({
      title: "Use Nikka PWA",
      description: "Switch to Nikka PWA for the mobile experience.",
      compactLabel: "Desktop",
      confirmLabel: "Go to Nikka PWA",
      cancelLabel: null,
      confirmedMessage: "Redirecting to Nikka PWA...",
      allowUnauthenticated: true,
      onConfirm: () => {
        window.location.assign(NIKKA_PWA_URL)
      },
    })

    return () => {
      useConfirmationStore.getState().dismiss()
    }
  }, [])
}
