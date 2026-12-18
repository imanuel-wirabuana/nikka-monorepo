import { useCallback } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@workspace/auth"
import { confirmAction } from "@workspace/island"

export function useSignOut() {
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

  return useCallback(() => {
    void confirmAction({
      title: "Sign out of Nikka PWA?",
      description: email ? `You are signed in as ${email}` : undefined,
      confirmLabel: "Sign Out",
      cancelLabel: "Stay",
      variant: "destructive",
      confirmedMessage: "Signed out",
      onConfirm: () => mutateAsync(),
    })
  }, [email, mutateAsync])
}
