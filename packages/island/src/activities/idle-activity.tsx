import { useEffect, useRef, useState } from "react"
import { Badge } from "@workspace/hairline/components/badge"
import { BatteryIcon } from "@workspace/hairline/icons/battery"
import { BatteryChargingIcon } from "@workspace/hairline/icons/battery-charging"
import { BatteryFullIcon } from "@workspace/hairline/icons/battery-full"
import { BatteryLowIcon } from "@workspace/hairline/icons/battery-low"
import { BatteryMediumIcon } from "@workspace/hairline/icons/battery-medium"
import { MoonIcon } from "@workspace/hairline/icons/moon"
import { SunIcon } from "@workspace/hairline/icons/sun"
import { useBattery } from "@workspace/ui/hooks/use-battery"

import {
  IDLE_ACTIVITY_ID,
  IDLE_RESUME_DELAY_MS,
  ISLAND_PRIORITY,
} from "../constants"
import {
  deriveBatteryViewModel,
  formatIdleTime,
  type BatteryIconKind,
} from "../lib/idle-formatters"
import { useConfirmationStore } from "../stores/use-confirmation-store"
import { useDailyRoutineStore } from "../stores/use-daily-routine-store"
import { useIslandStore } from "../stores/use-island-store"
import { useOperationStore } from "../stores/use-operation-store"

const BATTERY_ICONS: Record<BatteryIconKind, typeof BatteryIcon> = {
  unknown: BatteryIcon,
  charging: BatteryChargingIcon,
  full: BatteryFullIcon,
  medium: BatteryMediumIcon,
  low: BatteryLowIcon,
}

export function IdleActivity() {
  const api = useIslandStore((state) => state.api)
  const hasRoutine = useDailyRoutineStore((state) => state.active)
  const hasOperations = useOperationStore(
    (state) => state.operations.length > 0
  )
  const hasConfirmation = useConfirmationStore((state) => state.active)
  const hasOtherIslandActivity = useIslandStore((state) =>
    state.activeIds.some((id) => id !== IDLE_ACTIVITY_ID)
  )
  const shouldYield =
    hasRoutine || hasOperations || hasConfirmation || hasOtherIslandActivity

  const battery = useBattery()
  const [minuteKey, setMinuteKey] = useState(() =>
    Math.floor(Date.now() / 60_000)
  )
  const startedRef = useRef(false)
  const hadOtherActivityRef = useRef(false)
  const resumeTimerRef = useRef<number | null>(null)
  const latestPayloadRef = useRef<
    Parameters<NonNullable<typeof api>["start"]>[0] | null
  >(null)

  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = Math.floor(Date.now() / 60_000)
      setMinuteKey((prev) => (prev === next ? prev : next))
    }, 1000)

    return () => {
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (!api) return

    if (shouldYield) {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = null
      }
      hadOtherActivityRef.current = true
      if (startedRef.current) {
        api.end(IDLE_ACTIVITY_ID)
        startedRef.current = false
      }
      return
    }

    const { daytime, greeting, compactTime, expandedDateTime } =
      formatIdleTime(minuteKey)
    const { iconKind, badgeTone, label: batteryLabel } =
      deriveBatteryViewModel(battery)

    const TimeIcon = daytime ? SunIcon : MoonIcon
    const BatteryStatusIcon = BATTERY_ICONS[iconKind]
    const timeToneClass = daytime ? "text-amber-400" : "text-sky-300"

    const payload = {
      label: `${greeting} (${compactTime})`,
      priority: ISLAND_PRIORITY.IDLE,
      onPress: () => api.expand(IDLE_ACTIVITY_ID),
      compact: {
        leading: (
          <span className={`dark inline-flex items-center ${timeToneClass}`}>
            <TimeIcon className="size-4" />
          </span>
        ),
        trailing: (
          <span className="dark inline-flex items-center text-xs font-medium text-foreground tabular-nums">
            {compactTime}
          </span>
        ),
      },
      minimal: (
        <span className={`dark inline-flex items-center ${timeToneClass}`}>
          <TimeIcon className="size-4" />
        </span>
      ),
      expanded: {
        leading: (
          <div
            className={`dark flex size-10 items-center justify-center rounded-full bg-muted ${timeToneClass}`}
          >
            <TimeIcon className="size-5" />
          </div>
        ),
        center: (
          <div className="dark flex flex-col items-center gap-0.5 text-center">
            <span className="text-sm leading-tight font-medium text-foreground">
              {greeting}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {expandedDateTime}
            </span>
          </div>
        ),
        trailing: (
          <div className="dark flex h-10 items-center">
            <Badge
              tone={badgeTone}
              icon={<BatteryStatusIcon className="size-3.5" />}
              className="tabular-nums"
            >
              {batteryLabel}
            </Badge>
          </div>
        ),
      },
    }

    const startPayload = { id: IDLE_ACTIVITY_ID, ...payload }
    latestPayloadRef.current = startPayload

    if (startedRef.current) {
      api.update(IDLE_ACTIVITY_ID, payload)
      return
    }

    if (hadOtherActivityRef.current) {
      if (resumeTimerRef.current === null) {
        resumeTimerRef.current = window.setTimeout(() => {
          resumeTimerRef.current = null
          if (!startedRef.current && latestPayloadRef.current) {
            api.start(latestPayloadRef.current)
            startedRef.current = true
            hadOtherActivityRef.current = false
          }
        }, IDLE_RESUME_DELAY_MS)
      }
      return
    }

    api.start(startPayload)
    startedRef.current = true
  }, [api, shouldYield, minuteKey, battery])

  useEffect(() => {
    if (!api) return
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = null
      }
      if (startedRef.current) {
        api.end(IDLE_ACTIVITY_ID)
        startedRef.current = false
      }
    }
  }, [api])

  return null
}
