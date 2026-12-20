const timestamp = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

/** Site-local time, as recorded. */
export const formatTimestamp = (iso: string) => timestamp.format(new Date(iso))

export const formatAltitude = (metres: number) => `${metres.toLocaleString("en-GB")} m`

/** Seconds as 0:01.2 */
export const formatClock = (seconds: number) => {
  const tenths = Math.round(seconds * 10)
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`
}

const khz = (hz: number) => String(Math.round(hz / 100) / 10)
export const formatBand = (low: number, high: number) =>
  high < 1000 ? `${low} to ${high} Hz` : `${khz(low)} to ${khz(high)} kHz`

/** Short age, such as "3h ago". A clock that runs slightly ahead reads as "just now". */
export function formatAgo(iso: string, now = Date.now()) {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`
}
