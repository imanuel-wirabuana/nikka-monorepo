import { useEffect } from "react"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_WEB_URL =
  import.meta.env.VITE_NIKKA_WEB_URL || "http://localhost:5173"

export function useDesktopRedirect() {
  useEffect(() => {
    void confirmAction({
      title: "Open on phone",
      description: "Nikka PWA is built for mobile phones.",
      compactLabel: "Mobile",
      confirmLabel: "Go to Nikka Web",
      cancelLabel: null,
      confirmedMessage: "Redirecting to Nikka Web...",
      allowUnauthenticated: true,
      onConfirm: () => {
        window.location.assign(NIKKA_WEB_URL)
      },
    })

    return () => {
      useConfirmationStore.getState().dismiss()
    }
  }, [])
}
