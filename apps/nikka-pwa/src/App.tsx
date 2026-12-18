import { AuthCard, useAuth } from "@workspace/auth"
import { Button } from "@workspace/hairline/components/button"
import { Kbd } from "@workspace/hairline/components/kbd"
import { Spinner } from "@workspace/hairline/components/spinner"
import { useDetectDevice } from "@workspace/ui/hooks/use-detect-device"

import { DesktopRedirectPage } from "@/components/desktop-redirect-page"
import { useSignOut } from "@/hooks/use-sign-out"

export function App() {
  const { isMobile } = useDetectDevice()
  const { user, loading } = useAuth()
  const handleSignOut = useSignOut()

  if (!isMobile) {
    return <DesktopRedirectPage />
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
        <AuthCard appName="Nikka PWA" />
        <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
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
          <h1 className="font-medium">Nikka PWA</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="text-foreground">{user.email}</span>
          </p>
          <Button variant="outline" className="mt-3" onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span>Press</span>
          <Kbd keys="d" live size="sm" />
          <span>to toggle dark mode</span>
        </div>
      </div>
    </div>
  )
}
