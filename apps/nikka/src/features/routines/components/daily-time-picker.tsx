import { Button } from "@workspace/hairline/components/button"
import { Input } from "@workspace/hairline/components/input"

import { DAILY_TIME_PRESETS } from "../lib/schedule-utils"

export interface DailyTimePickerProps {
  label?: string
  value: string
  onChange: (nextTime: string) => void
}

export function DailyTimePicker({
  label = "Daily time",
  value,
  onChange,
}: DailyTimePickerProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-1.5">
          {DAILY_TIME_PRESETS.map((preset) => {
            const active = value === preset.time
            return (
              <Button
                key={preset.time}
                type="button"
                size="xs"
                variant={active ? "primary" : "secondary"}
                onClick={() => onChange(preset.time)}
              >
                {preset.label}
              </Button>
            )
          })}
        </div>
      </div>

      <Input
        type="time"
        size="sm"
        aria-label={label}
        value={value}
        onValueChange={onChange}
      />
    </div>
  )
}
