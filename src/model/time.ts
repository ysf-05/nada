/** Time helpers. All sites are in Asia/Dubai (UTC+4, no daylight saving). */
export const TZ = 'Asia/Dubai'

/**
 * Open-Meteo with timezone=Asia/Dubai returns local times without an offset,
 * e.g. "2026-12-17T18:00". Convert with the response's utc_offset_seconds.
 */
export function parseLocalTimes(times: string[], utcOffsetSeconds: number): Date[] {
  return times.map((t) => {
    const m = t.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
    if (!m) throw new Error(`bad time: ${t}`)
    const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
    return new Date(asUtc - utcOffsetSeconds * 1000)
  })
}

/** Local calendar parts in a time zone. */
// Building an Intl.DateTimeFormat is far slower than using one, and localParts runs for
// every reading of every simulated night, so one formatter is kept per time zone.
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatterFor(tz: string) {
  let f = formatters.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
    formatters.set(tz, f)
  }
  return f
}

export function localParts(d: Date, tz = TZ): { y: number; mo: number; d: number; h: number; mi: number } {
  const parts = Object.fromEntries(formatterFor(tz).formatToParts(d).map((p) => [p.type, p.value]))
  return { y: +parts.year, mo: +parts.month, d: +parts.day, h: +parts.hour, mi: +parts.minute }
}

/** A Date for local wall-clock time in a fixed-offset zone. */
export function atLocal(y: number, mo: number, d: number, h: number, offsetSeconds = 4 * 3600): Date {
  return new Date(Date.UTC(y, mo - 1, d, h) - offsetSeconds * 1000)
}

/**
 * The night we are planning for. Before 06:00 local we are still inside last night.
 * Returns [start, end]: 15:00 on the night's date to 18:00 the next day, so the
 * following day's sun (release) is included.
 */
export function nightWindow(now: Date, offsetSeconds = 4 * 3600): [Date, Date] {
  const p = localParts(now)
  const base = atLocal(p.y, p.mo, p.d, 0, offsetSeconds)
  const day = p.h < 6 ? new Date(base.getTime() - 86400000) : base
  return [new Date(day.getTime() + 15 * 3600000), new Date(day.getTime() + 42 * 3600000)]
}
