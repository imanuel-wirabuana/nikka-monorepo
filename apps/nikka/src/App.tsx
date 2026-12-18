import { AuthCard, useAuth } from "@workspace/auth"
import { Kbd } from "@workspace/hairline/components/kbd"
import { Spinner } from "@workspace/hairline/components/spinner"
import { useDetectDevice } from "@workspace/ui/hooks/use-detect-device"

import { MobileRedirectPage } from "@/components/mobile-redirect-page"
import { WorkspaceShell } from "@/components/workspace-shell"
import { useSignOut } from "@/hooks/use-sign-out"

export function App() {
  const { isMobile } = useDetectDevice()
  const { user, loading } = useAuth()
  const handleSignOut = useSignOut()

  if (isMobile) {
    return <MobileRedirectPage />
  }

  if (loading) {
    return (
      <div className="flex h-dvh w-full items-center justify-center overflow-hidden p-6">
        <Spinner size="md" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-4 overflow-hidden p-6">
        <AuthCard appName="Nikka" />
        <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span>Press</span>
          <Kbd keys="d" live size="sm" />
          <span>to toggle dark mode</span>
        </div>
      </div>
    )
  }

  return <WorkspaceShell email={user.email} onSignOut={handleSignOut} />
}
