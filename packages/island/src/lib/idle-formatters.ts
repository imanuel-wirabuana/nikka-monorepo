import type { UseBatteryState } from "@workspace/ui/hooks/use-battery"

const compactTimeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

const expandedDateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

export type BatteryIconKind =
  | "unknown"
  | "charging"
  | "full"
  | "medium"
  | "low"

export type BatteryBadgeTone = "success" | "danger" | "neutral"

export interface IdleTimeViewModel {
  daytime: boolean
  greeting: string
  compactTime: string
  expandedDateTime: string
}

export interface IdleBatteryViewModel {
  iconKind: BatteryIconKind
  badgeTone: BatteryBadgeTone
  label: string
}

export function isDaytime(date: Date): boolean {
  const hour = date.getHours()
  return hour >= 6 && hour < 18
}

export function getGreeting(date: Date): string {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return "Good morning"
  if (hour >= 12 && hour < 18) return "Good afternoon"
  return "Good evening"
}

export function formatIdleTime(minuteKey: number): IdleTimeViewModel {
  const now = new Date(minuteKey * 60_000)
  return {
    daytime: isDaytime(now),
    greeting: getGreeting(now),
    compactTime: compactTimeFormatter.format(now),
    expandedDateTime: expandedDateTimeFormatter.format(now),
  }
}

export function deriveBatteryViewModel(
  battery: UseBatteryState
): IdleBatteryViewModel {
  if (!battery.isSupported) {
    return {
      iconKind: "unknown",
      badgeTone: "neutral",
      label: "AC",
    }
  }

  if (!battery.fetched) {
    return {
      iconKind: "unknown",
      badgeTone: "neutral",
      label: "…",
    }
  }

  const percent = Math.round(battery.level * 100)
  const isLow = !battery.charging && percent <= 20

  const iconKind: BatteryIconKind = battery.charging
    ? "charging"
    : percent >= 80
      ? "full"
      : percent >= 30
        ? "medium"
        : "low"

  const badgeTone: BatteryBadgeTone = battery.charging
    ? "success"
    : isLow
      ? "danger"
      : "neutral"

  return {
    iconKind,
    badgeTone,
    label: `${percent}%`,
  }
}
