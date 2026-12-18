import { Avatar } from "@workspace/hairline/components/avatar"
import { Badge } from "@workspace/hairline/components/badge"
import {
  DropdownMenu,
  type MenuEntry,
} from "@workspace/hairline/components/dropdown-menu"
import { TextMorph } from "@workspace/hairline/components/text-morph"
import { LiveGenerateIcon } from "@workspace/hairline/icons/live-generate"
import { LogOutIcon } from "@workspace/hairline/icons/log-out"
import { MoonIcon } from "@workspace/hairline/icons/moon"
import { SunIcon } from "@workspace/hairline/icons/sun"

import { useTheme } from "@/components/theme-provider"

export interface AdminHeaderProps {
  email?: string
  onSignOut: () => void
}

export function AdminHeader({ email, onSignOut }: AdminHeaderProps) {
  const { theme, setTheme } = useTheme()
  const displayName = email ?? "Admin"

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"))

  const accountItems: MenuEntry[] = [
    ...(email ? [{ type: "label" as const, label: email }] : []),
    ...(email ? [{ type: "separator" as const }] : []),
    {
      id: "theme",
      label: isDark ? "Light mode" : "Dark mode",
      icon: isDark ? (
        <SunIcon className="size-4" />
      ) : (
        <MoonIcon className="size-4" />
      ),
      shortcut: "D",
      onSelect: () => setTheme(isDark ? "light" : "dark"),
    },
    { type: "separator" },
    {
      id: "sign-out",
      label: "Sign Out",
      icon: <LogOutIcon className="size-4" />,
      destructive: true,
      onSelect: onSignOut,
    },
  ]

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border/70 bg-background px-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-2xs">
          <LiveGenerateIcon className="size-4" />
        </span>
        <div className="flex items-center gap-2">
          <TextMorph className="text-sm font-semibold tracking-tight text-foreground">
            Nikka
          </TextMorph>
          <Badge tone="primary" size="sm">
            Admin Studio
          </Badge>
        </div>
      </div>

      {/* Top-center clearance reserved for the viewport islandcn pill */}
      <div aria-hidden="true" className="min-w-44 flex-1" />

      <div className="flex shrink-0 items-center">
        <DropdownMenu
          align="end"
          label="Admin account menu"
          items={accountItems}
          trigger={
            <button
              type="button"
              aria-label={`Admin account menu (${displayName})`}
              className="rounded-full focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              <Avatar name={displayName} size="sm" status="online" />
            </button>
          }
        />
      </div>
    </header>
  )
}
