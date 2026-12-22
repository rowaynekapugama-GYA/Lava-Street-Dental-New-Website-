/**
 * The Site Settings switches, in every combination, and the opening day (v1.5.0).
 *
 *   1. Opening mode (opening soon or open, set by hand), online booking buttons and whether the email address
 *      is working: all 8 combinations. Each switch must change what it should and nothing else.
 *   2. The opening day, Opening mode "auto": the site rendered as on 15 December 2026 must be exactly the
 *      opening-soon site, and as on 16 and 17 December exactly the open site. The manual setting must win in
 *      both directions (open on the 15th, opening soon on the 16th).
 *   3. The waitlist is gone (v1.5.0) in every case: no form, no link to it, and the word only in the privacy policy.
 *
 *   4. The practice is open (v1.6.0): no countdown or opening wording left in the open site, in the text, the
 *      head or the structured data, and the countdown gone in opening-soon mode too.
 *
 *   npm run qa:switches
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import config from '../site.config.mjs'

const root = process.cwd()
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lsd-switches-'))
const portal = String(config.bookingUrl)
const address = String(config.emails.public)
const DAY = String(config.openingDay)
let bad = 0
const fail = (what: string) => { bad++; console.log(`  x ${what}`) }

const walk = (d: string, base = d): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))])

/** Renders content/ with these settings (and this day), returning the live pages. */
function render(id: string, settings: Record<string, unknown>, today?: string): Map<string, string> | null {
  const dir = path.join(tmp, id)
  const env = { ...process.env, LSD_QA_SETTINGS: JSON.stringify(settings), ...(today ? { LSD_QA_TODAY: today } : {}) }
  const r = spawnSync('npx', ['tsx', 'scripts/render-site.ts', dir], { cwd: root, encoding: 'utf8', env })
  if (r.status !== 0) { console.log(`${id}: the render failed\n${r.stdout}\n${r.stderr}`); bad++; return null }
  if (!/Render OK: 0 errors, 0 warnings\./.test(r.stdout)) fail(`${id}: the render reported warnings\n${r.stdout.split('Warnings:')[1] ?? ''}`)
  const pages = new Map<string, string>()
  for (const f of walk(dir)) if (f.endsWith('.html') && !f.startsWith('_demo')) pages.set(f, fs.readFileSync(path.join(dir, f), 'utf8'))
  return pages
}

// ---------------------------------------------------------------- 1. the eight combinations

type State = { soon: boolean; onlineBooking: boolean; emailActive: boolean }
const name = (s: State) => `${s.soon ? 'opening soon' : 'open'}, booking ${s.onlineBooking ? 'on' : 'off'}, email ${s.emailActive ? 'on' : 'off'}`
const key = (s: State) => `${+s.soon}${+s.onlineBooking}${+s.emailActive}`
const settingsOf = (s: State) => ({ openingMode: s.soon ? 'soon' : 'open', onlineBooking: s.onlineBooking, emailActive: s.emailActive })

const out = new Map<string, Map<string, string>>()
const states: State[] = []
for (const soon of [true, false]) for (const onlineBooking of [true, false]) for (const emailActive of [true, false]) states.push({ soon, onlineBooking, emailActive })
for (const s of states) { const p = render(key(s), settingsOf(s)); if (p) out.set(key(s), p) }

const BOOKED = /<a [^>]*\bdata-book\b[^>]*>([^<]*)<\/a>/g
const mainOf = (html: string) => /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? ''
const headerOf = (html: string) => html.slice(0, html.indexOf('<main'))
const visible = (h: string) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')
const BOOKINGS_ON = 105 // 106 until v1.6.0 took the home page countdown and its button away

for (const s of states) {
  const pages = out.get(key(s))
  if (!pages) continue
  console.log(name(s))
  let booked = 0
  for (const [f, html] of pages) {
    const links = [...html.matchAll(BOOKED)]
    booked += links.length
    for (const m of links) {
      if (!m[0].includes(`href="${portal}"`) || !m[0].includes('target="_blank" rel="noopener"')) fail(`${f}: a booking button is not a new-tab link to the portal`)
      if (!/^Book /.test(m[1])) fail(`${f}: booking button reads "${m[1]}"`)
    }
    // header and mobile menu: "Book now", to the portal or (booking off) the contact page
    const head = [...headerOf(html).matchAll(/<a class="btn btn-primary"([^>]*)>([^<]*)<\/a>/g)]
    if (head.length !== 2) fail(`${f}: expected the header and mobile menu booking buttons, found ${head.length}`)
    for (const m of head) {
      if (m[2] !== 'Book now') fail(`${f}: header booking button reads "${m[2]}"`)
      if (s.onlineBooking ? !m[1].includes('data-book') : !/href="(?:(?:\.\.\/)*contact\/index\.html|\/contact\/)"/.test(m[1])) fail(`${f}: header booking button goes to the wrong place: ${m[1]}`)
    }
    // the waitlist is gone
    if (/\shref="[^"]*#(?:waitlist|book)"/.test(html)) fail(`${f}: a link still goes to #waitlist or #book`)
    if (/id="(?:waitlist|heroForm)"|\/api\/waitlist/.test(html)) fail(`${f}: the waitlist form or its script is still on the page`)
    if (f !== 'privacy-policy/index.html' && /waitlist|expression of interest|founding patients/i.test(visible(html))) fail(`${f}: still mentions the waitlist`)
    if (!s.onlineBooking && /principle\.dental/.test(html)) fail(`${f}: links to the portal while online booking is off`)
    if (/emergency-dental-care/.test(f)) {
      if (mainOf(html).includes('data-book') || /href="\/contact\/"/.test(mainOf(html))) fail(`${f}: the emergency page must not have a booking button in the page`)
      if (!html.includes('Emergency appointments cannot be booked online.')) fail(`${f}: "Emergency appointments cannot be booked online." is missing`)
    }
    if (f === 'contact/index.html' && !html.includes('id="enquiryForm"')) fail('contact/index.html: the enquiry form is missing')
    const hasAddress = html.includes(address)
    if (s.emailActive && !hasAddress) fail(`${f}: the email address is missing`)
    if (!s.emailActive) {
      if (hasAddress) fail(`${f}: still shows ${address}`)
      if (html.includes('mailto:')) fail(`${f}: still has an email link`)
      if (/"email":/.test(html)) fail(`${f}: structured data still has an email`)
      if (/email us at/.test(html)) fail(`${f}: a form hint still offers the email address`)
    }
    if (!html.includes('03 5208 9006')) fail(`${f}: the phone number is missing`)
  }
  if (s.onlineBooking && booked !== BOOKINGS_ON) fail(`expected ${BOOKINGS_ON} booking buttons to the portal, got ${booked}`)
  if (!s.onlineBooking && booked !== 0) fail(`expected no portal links, got ${booked}`)
  console.log(`  ${booked} buttons open the portal${s.onlineBooking ? '' : ' (all go to the contact page)'}, email ${s.emailActive ? 'shown' : 'hidden on all pages'}`)
}

// the practice is open (v1.6.0): nothing about opening left anywhere in the page source
const OPENING = /countdown is on|opening soon|opening day|opening (?:on|in|for|\d)|from opening|doors open|fitting out|fit-out|we (?:will )?open (?:on|in)|opens (?:on|in)|will be opening|once we open|before we open\b|when we open|until we open|new dental practice coming|coming soon|founding patients|expression of interest|register your interest|being set up|will the practice|December 2026/i
for (const [id, pages] of out) for (const [f, html] of pages) {
  if (f === 'index.html' && /id="opening"|class="[^"]*\btimeline\b/.test(html)) fail(`${id} ${f}: the countdown section is back`)
  if (id[0] === '0') { const m = OPENING.exec(html); if (m) fail(`${id} ${f}: opening wording left: "${html.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ')}"`) }
}

// each switch changes only its own thing
const differs = (a: Map<string, string>, b: Map<string, string>, norm: (h: string) => string) => [...a.keys()].filter((f) => norm(a.get(f)!) !== norm(b.get(f) ?? ''))
// booking on or off: only where the booking links go
const noBookingLinks = (h: string) => h
  .replace(/<a [^>]*href="(?:[^"]*contact\/index\.html|\/contact\/|https:\/\/app\.principle\.dental[^"]*)"[^>]*>/g, '<a>')
for (const soon of [true, false]) for (const emailActive of [true, false]) {
  const on = out.get(key({ soon, onlineBooking: true, emailActive }))
  const off = out.get(key({ soon, onlineBooking: false, emailActive }))
  if (!on || !off) continue
  const d = differs(on, off, noBookingLinks)
  if (d.length) fail(`online booking changes more than where the buttons go: ${d.join(', ')}`)
}
for (const soon of [true, false]) for (const onlineBooking of [true, false]) {
  const on = out.get(key({ soon, onlineBooking, emailActive: true }))
  const off = out.get(key({ soon, onlineBooking, emailActive: false }))
  if (!on || !off) continue
  // only pages with wording written around the address may differ beyond the footer line and the structured data
  const norm = (h: string) => h
    .replace(/<li><a href="mailto:[^"]*">[^<]*<\/a><\/li>/g, '')
    .replace(/"email":"[^"]*",/g, '')
    .replace(/^\s+$/gm, '')
  const d = differs(on, off, norm).sort()
  const expected = ['contact/index.html', 'meet-the-team/our-support-team/index.html', 'privacy-policy/index.html']
  if (JSON.stringify(d) !== JSON.stringify(expected)) fail(`switching the email off changed wording on: ${d.join(', ')} (expected ${expected.join(', ')})`)
}

// ---------------------------------------------------------------- 2. the opening day

console.log(`opening day ${DAY}, Opening mode "auto" (online booking on, email on, as live from v1.5.1)`)
const live = { onlineBooking: true, emailActive: true }
const soonLive = out.get(key({ soon: true, onlineBooking: true, emailActive: true }))
const openLive = out.get(key({ soon: false, onlineBooking: true, emailActive: true }))
const same = (a: Map<string, string> | null | undefined, b: Map<string, string> | null | undefined) => !!a && !!b && differs(a, b, (h) => h).length === 0
const cases: [string, Record<string, unknown>, string, 'soon' | 'open'][] = [
  ['auto, 15 December', { ...live, openingMode: 'auto' }, '2026-12-15', 'soon'],
  ['auto, 16 December', { ...live, openingMode: 'auto' }, '2026-12-16', 'open'],
  ['auto, 17 December', { ...live, openingMode: 'auto' }, '2026-12-17', 'open'],
  ['set to open by hand, 15 December', { ...live, openingMode: 'open' }, '2026-12-15', 'open'],
  ['set to opening soon by hand, 16 December', { ...live, openingMode: 'soon' }, '2026-12-16', 'soon'],
  ['auto with no opening day, old switch on', { ...live, openingMode: 'auto', openingDay: '', preOpening: true }, '2026-12-16', 'soon'],
  ['auto with no opening day, old switch off', { ...live, openingMode: 'auto', openingDay: '', preOpening: false }, '2026-12-15', 'open'],
]
const byCase = new Map<string, Map<string, string> | null>()
for (const [label, settings, today, want] of cases) {
  const pages = render(`day-${label.replace(/\W+/g, '-')}`, settings, today)
  byCase.set(label, pages)
  const ok = same(pages, want === 'soon' ? soonLive : openLive)
  if (!ok) fail(`${label}: should render exactly as ${want === 'soon' ? 'opening soon' : 'open'}`)
  console.log(`  ${label}: ${ok ? (want === 'soon' ? 'opening soon' : 'open') : 'WRONG'}`)
}
const d15 = byCase.get('auto, 15 December')
const d16 = byCase.get('auto, 16 December')
if (d15 && d16) {
  const changed = differs(d15, d16, (h) => h)
  console.log(`  15 to 16 December: ${changed.length} pages change wording (opening-soon wording out, open-practice wording in): ${changed.join(', ')}`)
}

console.log(bad ? `qa:switches: ${bad} problem(s)` : `qa:switches: all 8 combinations of opening mode, online booking and the email switch are right, and the site turns open on ${DAY} (Melbourne time) with the manual setting winning both ways.`)
fs.rmSync(tmp, { recursive: true, force: true })
process.exit(bad ? 1 : 0)
