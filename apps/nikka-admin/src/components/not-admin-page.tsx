import { Kbd } from "@workspace/hairline/components/kbd"

import { useNotAdminPrompt } from "@/hooks/use-not-admin-prompt"

export interface NotAdminPageProps {
  email?: string
  onSignOut: (onCancel?: () => void) => void
}

export function NotAdminPage({ email, onSignOut }: NotAdminPageProps) {
  useNotAdminPrompt(email, onSignOut)

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Admin access required. Use the island above to continue.
      </p>
      <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
