import { useCallback } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@workspace/auth"
import { confirmAction } from "@workspace/island"

export function useAdminSignOut() {
  const { user, signOut } = useAuth()
  const queryClient = useQueryClient()

  const signOutMutation = useMutation({
    mutationFn: async () => {
      const { error } = await signOut()
      if (error) {
        throw error
      }
    },
    onSuccess: () => {
      queryClient.clear()
    },
  })

  const email = user?.email
  const { mutateAsync } = signOutMutation

  return useCallback(
    (onCancel?: () => void) => {
      void confirmAction({
        title: "Sign out of Nikka Admin?",
        description: email ? `You are signed in as ${email}` : undefined,
        confirmLabel: "Sign Out",
        cancelLabel: "Stay",
        variant: "destructive",
        confirmedMessage: "Signed out",
        onCancel,
        onConfirm: () => mutateAsync(),
      })
    },
    [email, mutateAsync]
  )
}
