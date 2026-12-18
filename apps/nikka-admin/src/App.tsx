import { AuthCard, useAuth } from "@workspace/auth"
import { confirmAction } from "@workspace/island"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

import { NotAdminPage } from "@/components/not-admin-page"
import { useIsAdmin } from "@/hooks/use-is-admin"

export function App() {
  const { user, loading: authLoading, signOut } = useAuth()
  const { isAdmin, loading: roleLoading } = useIsAdmin(user?.id ?? null)

  if (authLoading || (user && roleLoading)) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Spinner className="size-5" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
        <AuthCard appName="Nikka Admin" />
        <div className="text-muted-foreground font-mono text-xs">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    )
  }

  const handleSignOut = (onCancel?: () => void) => {
    void confirmAction({
      title: "Sign out of Nikka Admin?",
      description: user?.email ? `You are signed in as ${user.email}` : undefined,
      confirmLabel: "Sign Out",
      cancelLabel: "Stay",
      variant: "destructive",
      confirmedMessage: "Signed out",
      onCancel,
      onConfirm: async () => {
        const { error } = await signOut()
        if (error) {
          throw error
        }
      },
    })
  }

  if (!isAdmin) {
    return <NotAdminPage email={user.email} onSignOut={handleSignOut} />
  }

  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Nikka Admin</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="text-foreground">{user.email}</span>
          </p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => handleSignOut()}
          >
            Sign Out
          </Button>
        </div>
        <div className="text-muted-foreground font-mono text-xs">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  )
}
