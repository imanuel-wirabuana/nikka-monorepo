import { useEffect, useRef } from "react"
import { Kbd } from "@workspace/hairline/components/kbd"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_WEB_URL =
  import.meta.env.VITE_NIKKA_WEB_URL || "http://localhost:5173"

export interface NotAdminPageProps {
  email?: string
  onSignOut: (onCancel?: () => void) => void
}

export function NotAdminPage({ email, onSignOut }: NotAdminPageProps) {
  const onSignOutRef = useRef(onSignOut)

  useEffect(() => {
    onSignOutRef.current = onSignOut
  }, [onSignOut])

  useEffect(() => {
    const showPrompt = () => {
      void confirmAction({
        title: "You are not admin",
        description: email
          ? `Signed in as ${email}. No admin access.`
          : "You do not have admin access to Nikka Admin.",
        compactLabel: "Restricted",
        variant: "destructive",
        confirmLabel: "Go to Nikka",
        cancelLabel: "Sign Out",
        confirmedMessage: "Redirecting to Nikka...",
        onConfirm: () => {
          window.location.assign(NIKKA_WEB_URL)
        },
        onCancel: () => {
          onSignOutRef.current(showPrompt)
        },
      })
    }

    showPrompt()
    return () => {
      useConfirmationStore.getState().dismiss()
    }
  }, [email])

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Admin access required. Use the island above to continue.
      </p>
      <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-xs">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
