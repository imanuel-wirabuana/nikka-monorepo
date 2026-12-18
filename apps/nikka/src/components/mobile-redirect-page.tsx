import { useEffect } from "react"
import { Kbd } from "@workspace/hairline/components/kbd"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_PWA_URL =
  import.meta.env.VITE_NIKKA_PWA_URL || "http://localhost:5175"

export function MobileRedirectPage() {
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

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Nikka Web is built for desktop. Use the island above to open Nikka PWA.
      </p>
      <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-xs">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
