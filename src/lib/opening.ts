/**
 * Opening day (v1.5.0). Which mode the website is in: "opening soon" or "open".
 *
 *   openingMode "soon"  opening soon, whatever the date (manual override, GYA)
 *   openingMode "open"  open, whatever the date (manual override, GYA)
 *   openingMode "auto"  before openingDay (Melbourne time): opening soon; from openingDay: open.
 *                       With no openingDay, the old preOpening switch decides, as before v1.5.0.
 *
 * The build resolves this once (scripts/render-site.ts) and renders with preOpening set to the answer, so
 * every {{#preOpening}} and {{^preOpening}} on the pages follows it with no page edits. The dashboard shows
 * the same answer, and the daily cron (src/app/api/cron/opening-day) compares it with what the last build
 * used, asking for a new build only when they differ.
 */

export type OpeningMode = 'auto' | 'soon' | 'open'
export type OpeningInput = { preOpening?: boolean | null; openingDay?: string | null; openingMode?: string | null }

export type OpeningState = {
  /** true: render as opening soon */
  preOpening: boolean
  mode: OpeningMode
  /** the opening day in use (YYYY-MM-DD), or '' */
  day: string
  /** the date the answer was worked out for (YYYY-MM-DD, Melbourne) */
  today: string
  /** why, in plain words, for the dashboard and the build log */
  reason: string
}

export const TIME_ZONE = 'Australia/Melbourne'
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

export const isIsoDay = (v: unknown) => {
  const s = String(v ?? '').trim()
  if (!ISO_DAY.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

/** Today's date in Melbourne, as YYYY-MM-DD (daylight saving included). */
export function melbourneToday(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** "Wednesday 16 December 2026" */
export function longDay(day: string): string {
  if (!isIsoDay(day)) return day
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${day}T00:00:00Z`)).replace(/,/g, '')
}

export const modeOf = (v: unknown): OpeningMode => (v === 'soon' || v === 'open' ? v : 'auto')

export function openingState(s: OpeningInput, today: string = melbourneToday()): OpeningState {
  const mode = modeOf(s.openingMode)
  const day = isIsoDay(s.openingDay) ? String(s.openingDay).trim() : ''
  if (mode === 'soon') return { preOpening: true, mode, day, today, reason: 'Opening soon, set by hand (Opening mode)' }
  if (mode === 'open') return { preOpening: false, mode, day, today, reason: 'Open, set by hand (Opening mode)' }
  if (day) {
    return today < day
      ? { preOpening: true, mode, day, today, reason: `Opening soon until ${longDay(day)}, then open automatically` }
      : { preOpening: false, mode, day, today, reason: `Open since ${longDay(day)} (automatic, by the opening day)` }
  }
  const pre = s.preOpening !== false
  return { preOpening: pre, mode, day, today, reason: pre ? 'Opening soon (no opening day set)' : 'Open (no opening day set)' }
}

/**
 * The settings with preOpening replaced by the mode in force. `today` lets the checks render a given day
 * (LSD_QA_TODAY); the real site always uses today in Melbourne.
 */
export function withOpening<T extends OpeningInput>(s: T, today?: string): T & { preOpening: boolean } {
  return { ...s, preOpening: openingState(s, today).preOpening }
}
