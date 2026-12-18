import { AuthCard, useAuth } from "@workspace/auth"
import {
  confirmAction,
  runOperation,
  useDailyRoutineStore,
} from "@workspace/island"
import { Button } from "@workspace/hairline/components/button"
import { Kbd } from "@workspace/hairline/components/kbd"
import { Spinner } from "@workspace/hairline/components/spinner"
import { useDetectDevice } from "@workspace/ui/hooks/use-detect-device"

import { MobileRedirectPage } from "@/components/mobile-redirect-page"

export function App() {
  const { isMobile } = useDetectDevice()
  const { user, loading, signOut } = useAuth()
  const active = useDailyRoutineStore((state) => state.active)
  const completed = useDailyRoutineStore((state) => state.completed)
  const total = useDailyRoutineStore((state) => state.habits.length)
  const startRoutine = useDailyRoutineStore((state) => state.start)
  const completeNext = useDailyRoutineStore((state) => state.completeNext)
  const endRoutine = useDailyRoutineStore((state) => state.end)

  if (isMobile) {
    return <MobileRedirectPage />
  }

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Spinner size="md" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
        <AuthCard appName="Nikka" />
        <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-xs">
          <span>Press</span>
          <Kbd keys="d" live size="sm" />
          <span>to toggle dark mode</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Nikka</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="text-foreground">{user.email}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!active ? (
              <Button onClick={() => startRoutine()}>
                Start Morning Routine
              </Button>
            ) : (
              <>
                <Button
                  onClick={() => completeNext()}
                  disabled={completed >= total}
                >
                  Complete Next ({completed}/{total})
                </Button>
                <Button variant="outline" onClick={() => endRoutine()}>
                  End Routine
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                void runOperation({
                  title: "Syncing workspace",
                  loadingMessage: "Uploading latest changes...",
                  successMessage: "Workspace synced",
                  run: () =>
                    new Promise((resolve) => {
                      setTimeout(resolve, 2500)
                    }),
                })
              }}
            >
              Run Background Sync
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                void confirmAction({
                  title: "Sign out of Nikka?",
                  description: `You are signed in as ${user.email}`,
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
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-xs">
          <span>Press</span>
          <Kbd keys="d" live size="sm" />
          <span>to toggle dark mode</span>
        </div>
      </div>
    </div>
  )
}
