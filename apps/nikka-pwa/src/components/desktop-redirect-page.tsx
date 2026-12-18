import { Kbd } from "@workspace/hairline/components/kbd"

import { useDesktopRedirect } from "@/hooks/use-desktop-redirect"

export function DesktopRedirectPage() {
  useDesktopRedirect()

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Open this page on your phone, or use the island above to open Nikka Web.
      </p>
      <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
