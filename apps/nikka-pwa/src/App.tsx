import { AuthCard, useAuth } from "@workspace/auth"
import { confirmAction } from "@workspace/island"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { useDetectDevice } from "@workspace/ui/hooks/use-detect-device"

import { DesktopRedirectPage } from "@/components/desktop-redirect-page"

export function App() {
  const { isMobile } = useDetectDevice()
  const { user, loading, signOut } = useAuth()

  if (!isMobile) {
    return <DesktopRedirectPage />
  }

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Spinner className="size-5" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
        <AuthCard appName="Nikka PWA" />
        <div className="text-muted-foreground font-mono text-xs">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Nikka PWA</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="text-foreground">{user.email}</span>
          </p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => {
              void confirmAction({
                title: "Sign out of Nikka PWA?",
                description: user.email
                  ? `You are signed in as ${user.email}`
                  : undefined,
                confirmLabel: "Sign Out",
                cancelLabel: "Stay",
                variant: "destructive",
                confirmedMessage: "Signed out",
                onConfirm: async () => {
                  const { error } = await signOut()
                  if (error) {
                    throw error
                  }
                },
              })
            }}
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
