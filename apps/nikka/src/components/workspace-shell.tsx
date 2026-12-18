import { EmptyState } from "@workspace/hairline/components/empty-state"
import { Tabs } from "@workspace/hairline/components/tabs"
import { BlocksIcon } from "@workspace/hairline/icons/blocks"
import { ListChecksIcon } from "@workspace/hairline/icons/list-checks"
import { SettingsIcon } from "@workspace/hairline/icons/settings"

import { AppHeader } from "@/components/app-header"
import { TAB_EMPTY_STATES } from "@/lib/navigation"
import { useNavStore, type NikkaTab } from "@/stores/use-nav-store"

export interface WorkspaceShellProps {
  email?: string
  onSignOut: () => void
}

export function WorkspaceShell({ email, onSignOut }: WorkspaceShellProps) {
  const activeTab = useNavStore((state) => state.activeTab)
  const setActiveTab = useNavStore((state) => state.setActiveTab)
  const emptyState = TAB_EMPTY_STATES[activeTab]

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <AppHeader email={email} onSignOut={onSignOut} />

      <div className="shrink-0 px-5 pt-1">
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
        aria-label={emptyState.title}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-5"
      >
        <EmptyState
          scene={emptyState.scene}
          title={emptyState.title}
          description={emptyState.description}
        />
      </main>
    </div>
  )
}
