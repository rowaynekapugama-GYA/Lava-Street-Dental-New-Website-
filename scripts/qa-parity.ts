/**
 * Proves the content model gives the approved site back: renders content/ as committed and compares every
 * file with what the v1.2.2 build (tools/v122) writes from the original templates. Run it on the release
 * as delivered; once the dashboard has changed the content, the pages differ on purpose.
 *
 *   npm run qa:parity
 *
 * The two switches added in v1.4.0 are put to their v1.2.2 state for this comparison (online booking off, the
 * email address shown), because v1.2.2 had neither; scripts/qa-switches.ts checks what each switch changes.
 * The reference templates in tools/v122 carry the staff bios of 23 Nov 2026 and the hidden placeholder box.
 *
 * v1.5.0 planned differences, all in the reference templates or applied to them here:
 *   - the reference templates carry the v1.5.0 page edits (the waitlist form, "Why join", the two waitlist
 *     timeline steps and the hero form script gone; three "Book now" buttons added; "December 2026" now
 *     "16 December 2026"), made by the same list of edits as the content (src/sitekit/fixes/v150.ts);
 *   - the booking buttons: before the reference is built, its templates go through the v1.5.0 booking rule
 *     (bookingButtons with online booking off), so every booking button goes to the contact page with its own
 *     wording and the header and mobile menu button reads "Book now", in both modes;
 *   - opening mode: compared twice, opening soon and open (Opening mode set by hand, so the date never matters).
 *
 * v1.5.1 planned difference: the reference templates carry the team photos Dr Meg sent on 7 Dec 2026 (the same
 * swap as src/sitekit/fixes/v151.ts, and the photographer's TODO notes on those cards removed).
 *
 * v1.6.0 planned differences: the practice is open. The reference templates carry the same edits as
 * src/sitekit/fixes/v160.ts (the home page countdown and "Opening ..." line gone, present tense in the home
 * FAQ, the privacy policy and five open-practice sentences).
 *
 * Only the <lastmod> dates in sitemap.xml may differ (they are the build date), and Google Tag Manager (v1.3.4,
 * not in v1.2.2) is taken out of this release's pages before comparing. render-site.ts checks it is on
 * every live page exactly once.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { bookingButtons, stripTracking } from '../src/lib/staticSite'
import { getSettings } from '../src/lib/site'

const root = process.cwd()
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lsd-parity-'))

const walk = (d: string, base = d): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))])
const noBooking = { ...getSettings(), onlineBooking: false }

let bad = 0
let total = 0
for (const preOpening of [true, false]) {
  const label = preOpening ? 'opening soon' : 'open'
  // the v1.2.2 build, as it was: src/, scripts/build.mjs and site.config.mjs side by side
  const ref = path.join(tmp, `v122-${label}`)
  fs.mkdirSync(path.join(ref, 'scripts'), { recursive: true })
  fs.cpSync(path.join(root, 'tools', 'v122', 'src'), path.join(ref, 'src'), { recursive: true })
  for (const f of walk(path.join(ref, 'src')).filter((x) => x.endsWith('.html'))) {
    const p = path.join(ref, 'src', f)
    fs.writeFileSync(p, bookingButtons(fs.readFileSync(p, 'utf8'), noBooking))
  }
  fs.cpSync(path.join(root, 'public'), path.join(ref, 'src'), {
    recursive: true,
    filter: (p) => !/\.html$|sitemap\.xml$|robots\.txt$|\.generated\.json$|[\\/]_demo([\\/]|$)|[\\/]blog([\\/]|$)/.test(p),
  })
  fs.copyFileSync(path.join(root, 'tools', 'v122', 'build-v1.2.2.mjs'), path.join(ref, 'scripts', 'build.mjs'))
  const cfg = fs.readFileSync(path.join(root, 'site.config.mjs'), 'utf8').replace(/\n {2}preOpening: (true|false),/, `\n  preOpening: ${preOpening},`)
  fs.writeFileSync(path.join(ref, 'site.config.mjs'), cfg)
  const a = spawnSync('node', ['scripts/build.mjs'], { cwd: ref, encoding: 'utf8' })
  if (a.status !== 0) { console.error(a.stdout, a.stderr); process.exit(1) }

  // this release, from content/ as committed (no dashboard changes: content/site-settings.json is {})
  const mine = path.join(tmp, `mine-${label}`)
  const qa = { onlineBooking: false, emailActive: true, openingMode: preOpening ? 'soon' : 'open' }
  const b = spawnSync('npx', ['tsx', 'scripts/render-site.ts', mine], { cwd: root, encoding: 'utf8', env: { ...process.env, LSD_QA_SETTINGS: JSON.stringify(qa) } })
  if (b.status !== 0) { console.error(b.stdout, b.stderr); process.exit(1) }

  const want = walk(path.join(ref, 'dist')).filter((f) => /\.(html|xml|txt)$/.test(f)).sort()
  total += want.length
  for (const f of want) {
    const x = fs.readFileSync(path.join(ref, 'dist', f), 'utf8')
    const p = path.join(mine, f)
    if (!fs.existsSync(p)) { console.log(`${label}: missing: ${f}`); bad++; continue }
    let y = fs.readFileSync(p, 'utf8')
    if (f.endsWith('.html')) y = stripTracking(y)
    const norm = (s: string) => (f === 'sitemap.xml' ? s.replace(/<lastmod>[^<]*<\/lastmod>/g, '') : s)
    if (norm(x) !== norm(y)) {
      bad++
      let i = 0
      const xn = norm(x), yn = norm(y)
      while (i < xn.length && xn[i] === yn[i]) i++
      console.log(`${label}: differs: ${f} at ${i}\n  v1.2.2: ${JSON.stringify(xn.slice(Math.max(0, i - 60), i + 80))}\n  now:    ${JSON.stringify(yn.slice(Math.max(0, i - 60), i + 80))}`)
    }
  }
}
console.log(`qa:parity: ${total - bad} of ${total} files identical to the v1.2.2 build (opening soon and open), with the v1.5.0, v1.5.1 and v1.6.0 planned differences`)
fs.rmSync(tmp, { recursive: true, force: true })
process.exit(bad ? 1 : 0)
