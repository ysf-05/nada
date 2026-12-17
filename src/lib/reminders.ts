export interface Reminder { at: Date; title: string; body: string }

const timers: number[] = []

/** Ask for permission and schedule in-page notifications. Returns the permission result. */
export async function scheduleReminders(items: Reminder[]): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported'
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (perm !== 'granted') return perm
  timers.splice(0).forEach((t) => clearTimeout(t))
  const now = Date.now()
  for (const r of items) {
    const ms = r.at.getTime() - now
    if (ms > 0 && ms < 2 ** 31 - 1) timers.push(window.setTimeout(() => new Notification(r.title, { body: r.body, tag: r.title }), ms))
  }
  return perm
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')

/** Build an .ics calendar file with a 5-minute alert on each step. */
export function buildIcs(items: Reminder[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thamad//Dew harvest coach//EN', 'CALSCALE:GREGORIAN']
  items.forEach((r, i) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:thamad-${icsDate(r.at)}-${i}@thamad`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(r.at)}`,
      `DTEND:${icsDate(new Date(r.at.getTime() + 15 * 60000))}`,
      `SUMMARY:${esc(r.title)}`,
      `DESCRIPTION:${esc(r.body)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:-PT5M', 'END:VALARM',
      'END:VEVENT',
    )
  })
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
