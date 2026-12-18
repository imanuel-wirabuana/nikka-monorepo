export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [year, month, day] = isoDate.split("-").map(Number)
  const d = new Date(year ?? 2026, (month ?? 1) - 1, (day ?? 1) + deltaDays)
  return getLocalIsoDate(d)
}

export function formatReadableDate(isoDate: string): string {
  const today = getLocalIsoDate()
  if (isoDate === today) return "Today"
  if (isoDate === shiftIsoDate(today, -1)) return "Yesterday"
  if (isoDate === shiftIsoDate(today, 1)) return "Tomorrow"

  const [year, month, day] = isoDate.split("-").map(Number)
  const d = new Date(year ?? 2026, (month ?? 1) - 1, day ?? 1)
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
}

export function detectBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}
