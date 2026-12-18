export interface DailyTimePreset {
  label: string
  time: string
  hint: string
}

export const DAILY_TIME_PRESETS: DailyTimePreset[] = [
  { label: "Morning", time: "07:00", hint: "7:00 AM" },
  { label: "Noon", time: "12:00", hint: "12:00 PM" },
  { label: "Evening", time: "20:00", hint: "8:00 PM" },
]

/**
 * Converts "HH:MM" (24h) into a standard daily cron expression ("M H * * *").
 */
export function timeToDailyCron(time: string): string {
  const [rawHour, rawMinute] = time.split(":").map(Number)
  const hour =
    Number.isFinite(rawHour) && rawHour >= 0 && rawHour <= 23 ? rawHour : 7
  const minute =
    Number.isFinite(rawMinute) && rawMinute >= 0 && rawMinute <= 59
      ? rawMinute
      : 0
  return `${minute} ${hour} * * *`
}

/**
 * Extracts "HH:MM" (24h) from a daily cron expression ("M H * * *").
 */
export function dailyCronToTime(cron: string): string {
  const parts = cron.trim().split(/\s+/)
  const minute = Number(parts[0])
  const hour = Number(parts[1])
  const safeHour =
    Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 7
  const safeMinute =
    Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 0
  return `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`
}

/**
 * Formats a daily cron expression into a friendly 12-hour time like "7:00 AM".
 */
export function formatDailyTime(cron: string): string {
  const [hour, minute] = dailyCronToTime(cron).split(":").map(Number)
  const h = hour ?? 7
  const m = minute ?? 0
  const period = h >= 12 ? "PM" : "AM"
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`
}
