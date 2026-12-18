import { Kbd } from "@workspace/hairline/components/kbd"

import { useMobileRedirect } from "@/hooks/use-mobile-redirect"

export function MobileRedirectPage() {
  useMobileRedirect()

  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-2 overflow-hidden p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Nikka Web is built for desktop. Use the island above to open Nikka PWA.
      </p>
      <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <span>Press</span>
        <Kbd keys="d" live size="sm" />
        <span>to toggle dark mode</span>
      </div>
    </div>
  )
}
