import { useEffect, useRef } from "react"
import { confirmAction, useConfirmationStore } from "@workspace/island"

const NIKKA_WEB_URL =
  import.meta.env.VITE_NIKKA_WEB_URL || "http://localhost:5173"

export function useNotAdminPrompt(
  email: string | undefined,
  onSignOut: (onCancel?: () => void) => void
) {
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
}
