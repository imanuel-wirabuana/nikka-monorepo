import { AuthCard, useAuth } from "@workspace/auth"
import { Kbd } from "@workspace/hairline/components/kbd"
import { Spinner } from "@workspace/hairline/components/spinner"
import { Tabs } from "@workspace/hairline/components/tabs"
import { BlocksIcon } from "@workspace/hairline/icons/blocks"
import { ListChecksIcon } from "@workspace/hairline/icons/list-checks"
import { SettingsIcon } from "@workspace/hairline/icons/settings"
import { useDetectDevice } from "@workspace/ui/hooks/use-detect-device"

import { AppHeader } from "@/components/app-header"
import { MobileRedirectPage } from "@/components/mobile-redirect-page"
import { ExploreModulesView } from "@/features/modules/components/explore-modules-view"
import { MyRoutineView } from "@/features/routines/components/my-routine-view"
import { SettingsView } from "@/features/settings/components/settings-view"
import { useSignOut } from "@/hooks/use-sign-out"
import { useNavStore, type NikkaTab } from "@/stores/use-nav-store"

const TAB_LABELS: Record<NikkaTab, string> = {
  "my-routine": "My Routine",
  "explore-modules": "Explore Modules",
  settings: "Settings",
}

export function App() {
  const { isMobile } = useDetectDevice()
  const { user, loading } = useAuth()
  const handleSignOut = useSignOut()

  const activeTab = useNavStore((state) => state.activeTab)
  const setActiveTab = useNavStore((state) => state.setActiveTab)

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

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <AppHeader email={user.email} onSignOut={handleSignOut} />

      <div className="shrink-0 px-5 pt-1 pb-2">
        <Tabs
          label="Primary navigation"
          value={activeTab}
          onValueChange={(next) => setActiveTab(next as NikkaTab)}
          items={[
            {
              value: "my-routine",
              label: "My Routine",
              icon: <ListChecksIcon />,
            },
            {
              value: "explore-modules",
              label: "Explore Modules",
              icon: <BlocksIcon />,
            },
            {
              value: "settings",
              label: "Settings",
              icon: <SettingsIcon />,
            },
          ]}
        />
      </div>

      <main
        role="tabpanel"
        aria-label={TAB_LABELS[activeTab]}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {activeTab === "my-routine" && <MyRoutineView userId={user.id} />}
        {activeTab === "explore-modules" && (
          <ExploreModulesView userId={user.id} />
        )}
        {activeTab === "settings" && (
          <SettingsView email={user.email} onSignOut={handleSignOut} />
        )}
      </main>
    </div>
  )
}
