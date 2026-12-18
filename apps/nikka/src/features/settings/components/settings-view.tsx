import { Button } from "@workspace/hairline/components/button"
import { Kbd } from "@workspace/hairline/components/kbd"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { LogOutIcon } from "@workspace/hairline/icons/log-out"
import { MoonIcon } from "@workspace/hairline/icons/moon"
import { SunIcon } from "@workspace/hairline/icons/sun"

import { useTheme } from "@/components/theme-provider"

export interface SettingsViewProps {
  email?: string
  onSignOut: () => void
}

export function SettingsView({ email, onSignOut }: SettingsViewProps) {
  const { theme, setTheme } = useTheme()

  return (
    <div className="flex min-h-0 flex-1 overflow-y-auto border-t border-border/70 p-6">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Account</h2>
            <p className="text-xs text-muted-foreground">
              Signed in as <span className="text-foreground">{email ?? "Unknown"}</span>
            </p>
          </div>

          <div className="flex justify-end border-t border-border/60 pt-3">
            <Button
              type="button"
              variant="destructive"
              size="xs"
              icon={<LogOutIcon className="size-3.5" />}
              onClick={onSignOut}
            >
              Sign Out
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Appearance
            </h2>
            <p className="text-xs text-muted-foreground">
              Pick a theme or press <Kbd keys="d" size="sm" /> anytime.
            </p>
          </div>

          <SegmentedControl
            label="Theme preference"
            size="sm"
            block
            value={theme}
            onValueChange={(next) =>
              setTheme(next as "light" | "dark" | "system")
            }
            options={[
              {
                value: "light",
                label: "Light",
                icon: <SunIcon className="size-3.5" />,
              },
              {
                value: "dark",
                label: "Dark",
                icon: <MoonIcon className="size-3.5" />,
              },
              { value: "system", label: "System" },
            ]}
          />
        </section>
      </div>
    </div>
  )
}
