import { AuthCard, useAuth } from "@workspace/auth"
import { Kbd } from "@workspace/hairline/components/kbd"
import { Spinner } from "@workspace/hairline/components/spinner"

import { NotAdminPage } from "@/components/not-admin-page"
import { ModuleStudioShell } from "@/features/modules/components/module-studio-shell"
import { useAdminSignOut } from "@/hooks/use-admin-sign-out"
import { useIsAdmin } from "@/hooks/use-is-admin"

export function App() {
  const { user, loading: authLoading } = useAuth()
  const { isAdmin, loading: roleLoading } = useIsAdmin(user?.id ?? null)
  const handleSignOut = useAdminSignOut()

  if (authLoading || (user && roleLoading)) {
    return (
      <div className="flex h-dvh w-full items-center justify-center overflow-hidden p-6">
        <Spinner size="md" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-4 overflow-hidden p-6">
        <AuthCard appName="Nikka Admin" />
        <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span>Press</span>
          <Kbd keys="d" live size="sm" />
          <span>to toggle dark mode</span>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return <NotAdminPage email={user.email} onSignOut={handleSignOut} />
  }

  return (
    <ModuleStudioShell
      email={user.email}
      onSignOut={() => handleSignOut()}
    />
  )
}
