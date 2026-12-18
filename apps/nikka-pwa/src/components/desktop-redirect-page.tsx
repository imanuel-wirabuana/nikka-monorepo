import { useEffect } from "react"
import { Kbd } from "@workspace/hairline/components/kbd"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_WEB_URL =
  import.meta.env.VITE_NIKKA_WEB_URL || "http://localhost:5173"

export function DesktopRedirectPage() {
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

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Open this page on your phone, or use the island above to open Nikka Web.
      </p>
      <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-xs">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
