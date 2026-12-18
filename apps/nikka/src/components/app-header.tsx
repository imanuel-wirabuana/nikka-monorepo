import { Avatar } from "@workspace/hairline/components/avatar"
import {
  DropdownMenu,
  type MenuEntry,
} from "@workspace/hairline/components/dropdown-menu"
import { LogOutIcon } from "@workspace/hairline/icons/log-out"
import { MoonIcon } from "@workspace/hairline/icons/moon"
import { SettingsIcon } from "@workspace/hairline/icons/settings"
import { SunIcon } from "@workspace/hairline/icons/sun"

import { BrandLogo } from "@/components/brand-logo"
import { useTheme } from "@/components/theme-provider"
import { useNavStore } from "@/stores/use-nav-store"

export interface AppHeaderProps {
  email?: string
  onSignOut: () => void
}

export function AppHeader({ email, onSignOut }: AppHeaderProps) {
  const { theme, setTheme } = useTheme()
  const displayName = email ?? "Account"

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
    {
      id: "settings",
      label: "Settings",
      icon: <SettingsIcon className="size-4" />,
      onSelect: () => useNavStore.getState().setActiveTab("settings"),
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
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 bg-background px-5">
      <BrandLogo
        tag="Web"
        onClick={() => useNavStore.getState().setActiveTab("my-routine")}
      />

      {/* Top-center clearance reserved for the viewport islandcn pill */}
      <div aria-hidden="true" className="min-w-44 flex-1" />

      <div className="flex shrink-0 items-center">
        <DropdownMenu
          align="end"
          label="Account menu"
          items={accountItems}
          trigger={
            <button
              type="button"
              aria-label={`Account menu (${displayName})`}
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
