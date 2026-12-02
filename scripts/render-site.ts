/**
 * Build step: write the public site from content/ into public/.
 *
 *   content/pages/*.json + content/chrome.json + Site Settings  ->  public/index.html, public/about/index.html, ...
 *   sitemap.xml and robots.txt for the canonical domain
 *   public/_demo/: the same pages for every other address (the vercel.app demo, previews): noindex,
 *     no canonical, no structured data, an empty sitemap and a crawlable robots.txt (see README, "Search
 *     engines"). src/proxy.ts serves them whenever the address is not the live domain.
 *   src/generated/site-routes.json (the addresses and redirects src/proxy.ts serves, and the live host)
 *   the blog (v1.5.0): /blog/ and one page per published post, from content/posts.json (src/lib/blog.ts)
 *
 * Then checks every page the way the v1.2.2 build did. Problems that would break the site stop the build
 * (the live site then stays as it was). Things the practice can cause by typing (a duplicate page title, a
 * link to a page that does not exist) are reported as warnings so a publish still goes through.
 *
 * `npm run render -- <folder>` writes to another folder instead (the parity check uses it).
 * LSD_QA_SETTINGS='{"onlineBooking":false}' puts those values over Site Settings for that one run, and
 * LSD_QA_TODAY=2026-12-16 renders the site as it will be on that day (the opening-day switch, v1.5.0). Both are
 * for the checks only (qa:parity, qa:switches) and are refused when writing the real site into public/.
 * LSD_QA_POSTS=<folder> reads posts.json from that folder instead of content/ (qa:blog only, refused the same way).
 */
import './load-env'
import fs from 'node:fs'
import path from 'node:path'
import { getChrome, getPages, getRedirects, getSeoDefaults } from '../src/lib/content'
import { getSettings } from '../src/lib/site'
import { bookingLink, gscVerificationOf, gtmIdOf, publicEmail, siteOrigin, stripTracking, urlFor } from '../src/lib/staticSite'
import { isIsoDay, openingState } from '../src/lib/opening'
import { addBlogLinks, blogPages, getPosts, isBlogFile } from '../src/lib/blog'
import { renderPageHtml } from '../src/dashboard/render'

const root = process.cwd()
const out = path.resolve(process.argv[2] || path.join(root, 'public'))
const manifestPath = path.join(out, '.generated.json')

const qaSettings = String(process.env.LSD_QA_SETTINGS || '').trim()
const qaToday = String(process.env.LSD_QA_TODAY || '').trim()
const qaPosts = String(process.env.LSD_QA_POSTS || '').trim()
if ((qaSettings || qaToday || qaPosts) && out === path.join(root, 'public')) {
  console.error('\nBUILD FAILED: LSD_QA_SETTINGS, LSD_QA_TODAY and LSD_QA_POSTS are for the checks only and cannot be used to build the real site. Remove them.')
  process.exit(1)
}
if (qaToday && !isIsoDay(qaToday)) { console.error(`LSD_QA_TODAY must be a date like 2026-12-16 (got "${qaToday}")`); process.exit(1) }
const settings = qaSettings ? { ...getSettings(), ...(JSON.parse(qaSettings) as object) } : getSettings()
// opening soon or open (v1.5.0): from Opening mode and the opening day, counted in Melbourne time
const opening = openingState(settings, qaToday || undefined)
const seo = getSeoDefaults()
const chrome = getChrome()
const sitePages = getPages()
// the blog (v1.5.0): published posts only, newest first
const posts = qaPosts ? getPosts(qaPosts) : getPosts()
const pages = [...sitePages, ...blogPages(posts, sitePages, settings)]
const errors: string[] = []
const warnings: string[] = []
const notices: string[] = []

const origin = siteOrigin(settings)
if (!/^https:\/\/[^/]+$/.test(origin)) errors.push(`Site Settings: siteUrl must look like https://example.com.au (got "${settings.siteUrl}")`)
const phone = String(settings.phone || '').trim()
if (phone && !/\d{6,}/.test(phone.replace(/\D/g, ''))) errors.push(`Site Settings: phone must be a number or empty, not "${phone}"`)

const files = new Map<string, string>()
for (const page of pages) {
  // "Hide the whole website from search engines" (SEO, GYA) puts noindex on every page
  const p = seo.noindexSite ? { ...page, meta: { ...page.meta, noindex: true } } : page
  let html = renderPageHtml(p, { chrome, settings, errors, today: opening.today })
  // Blog in the menu and footer once there is a published post; posts are articles to Open Graph
  if (posts.length) html = addBlogLinks(html, page.file)
  if (/^blog\/(?!page\/)[^/]+\/index\.html$/.test(page.file)) html = html.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">')
  files.set(page.file, html)
}

const indexed = pages
  .filter((p) => p.file !== '404.html' && !p.meta?.noindex)
  .map((p) => p.file)
  .sort((x, y) => (x === 'index.html' ? -1 : y === 'index.html' ? 1 : x.localeCompare(y)))
const today = new Date().toISOString().slice(0, 10)
// lastmod: a post's last change for its page, the newest post's for the blog listing, the build date for the rest
const changed = (p: { updated: string; date: string }) => [p.updated, p.date].filter(Boolean).sort().pop() as string
const lastmod = new Map<string, string>(posts.map((p) => [`blog/${p.slug}/index.html`, changed(p)]))
const newest = posts.map(changed).sort().pop()
const modOf = (rel: string) => lastmod.get(rel) ?? (isBlogFile(rel) && newest ? newest : today)
files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + (seo.noindexSite ? '' : indexed.map((rel) => `  <url><loc>${urlFor(settings, rel)}</loc><lastmod>${modOf(rel)}</lastmod></url>`).join('\n') + '\n')
  + `</urlset>\n`)
// Never "Disallow: /": a page Google cannot crawl keeps its old listing, because Google never sees its noindex.
const CRAWL_NOTE = '# Crawling stays allowed on purpose. Pages that must not be in Google say so with a\n'
  + '# noindex meta tag and X-Robots-Tag header, and Google has to crawl a page to see that.\n'
  + '# Do not add "Disallow: /": it would keep old listings in Google\'s results.\n'
files.set('robots.txt', seo.noindexSite
  ? `${CRAWL_NOTE}# The whole website is hidden from search engines (Dashboard > SEO, GYA).\nUser-agent: *\nAllow: /\n`
  : `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)

// ---------------------------------------------------------------- the demo and preview addresses
/**
 * Every address that is not the live domain (lava-street-dental.vercel.app, Vercel previews) gets these
 * copies: noindex, nofollow at the top of <head>, and nothing that asks to be ranked (canonical tag,
 * og:url, structured data, site verification) or counts a visit (Google Tag Manager, GA4, Meta Pixel).
 * The design and words are identical.
 */
export function demoVariant(html: string): string {
  return stripTracking(html)
    .replace(/<link rel="canonical"[^>]*>\n?/g, '')
    .replace(/<meta property="og:url"[^>]*>\n?/g, '')
    .replace(/<meta name="robots"[^>]*>\n?/g, '')
    .replace(/<meta name="google-site-verification"[^>]*>\n?/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '')
    .replace(/<meta charset="UTF-8">/i, (m) => `${m}\n<meta name="robots" content="noindex, nofollow">`)
}
const DEMO = '_demo'
for (const page of pages) files.set(`${DEMO}/${page.file}`, demoVariant(files.get(page.file)!))
files.set(`${DEMO}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Demo address: nothing to index here. The live site's sitemap is on the live domain. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`)
files.set(`${DEMO}/robots.txt`, `# Demo and preview address of the Lava Street Dental website (not the live domain).\n${CRAWL_NOTE}# Every page here answers noindex, nofollow, so Google drops it from its results.\nUser-agent: *\nAllow: /\n`)

// ---------------------------------------------------------------- checks (as the v1.2.2 build)
const j = (...p: string[]) => p.join('')
const BANNED: [RegExp, string, boolean][] = [
  [new RegExp(j('lavastreetdental', '\\.com(?!\\.au)'), 'i'), 'practice domain without .au', true],
  [new RegExp(j('vercel', '\\.app'), 'i'), 'hard-coded Vercel preview address', true],
  [new RegExp(j('lor', 'em'), 'i'), 'dummy Latin filler text', false],
  [new RegExp(j('\\bT', 'BA\\b')), 'to-be-announced placeholder', false],
]
const exists = (rel: string) => files.has(rel) || fs.existsSync(path.join(out, rel)) || fs.existsSync(path.join(root, 'public', rel))
const titles = new Map<string, string[]>()
const descs = new Map<string, string[]>()

for (const page of pages) {
  const rel = page.file
  const s = files.get(rel)!
  if (/\{\{\{?[#^/]?\w+\}\}/.test(s)) errors.push(`${rel}: unrendered {{ }} token`)
  for (const [re, what, fatal] of BANNED) if (re.test(s)) (fatal ? errors : warnings).push(`${rel}: ${what}`)
  if (!page.meta?.noindex && !seo.noindexSite && new RegExp(j('no', 'index'), 'i').test(s)) errors.push(`${rel}: robots no-index directive`)
  if (/\[(PHONE NUMBER|EMAIL ADDRESS|STREET ADDRESS|OPENING HOURS|OPENING DATE)[^\]]*\]/.test(s)) warnings.push(`${rel}: contact placeholder left in`)
  const h1 = (s.match(/<h1[\s>]/g) || []).length
  if (h1 !== 1) warnings.push(`${rel}: ${h1} <h1> elements (expected exactly 1)`)
  const title = (s.match(/<title>([\s\S]*?)<\/title>/) || [])[1]
  const desc = (s.match(/<meta name="description" content="([^"]*)">/) || [])[1]
  if (!title) warnings.push(`${rel}: missing <title>`)
  if (!desc) warnings.push(`${rel}: missing meta description`)
  if (rel !== '404.html') {
    if (title) titles.set(title, [...(titles.get(title) || []), rel])
    if (desc) descs.set(desc, [...(descs.get(desc) || []), rel])
    const canon = (s.match(/<link rel="canonical"/g) || []).length
    if (canon !== 1) errors.push(`${rel}: ${canon} canonical tags (expected 1)`)
  }
  for (const block of s.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []) {
    const body = block.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')
    try { JSON.parse(body) } catch (e) { errors.push(`${rel}: invalid JSON-LD (${(e as Error).message})`) }
    if (/\[[A-Z][A-Z ]{3,}/.test(body)) warnings.push(`${rel}: placeholder text inside JSON-LD`)
  }
  for (const tag of s.match(/<img\b[^>]*>/g) || []) {
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) errors.push(`${rel}: <img> without width and height: ${tag.slice(0, 90)}`)
  }
  const refs = [...s.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1])
  for (const m of s.matchAll(/\ssrcset="([^"]+)"/g)) refs.push(...m[1].split(',').map((x) => x.trim().split(/\s+/)[0]))
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|#|data:|\/api\/media\/)/.test(ref)) continue
    let clean = ref.split('#')[0].split('?')[0]
    try { clean = decodeURI(clean) } catch { /* keep as is */ }
    if (!clean) continue
    let target = clean.startsWith('/') ? clean.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(rel), clean))
    if (target === '' || target === '.' || target.endsWith('/')) target = `${target === '.' ? '' : target}index.html`
    else if (!path.posix.extname(target)) target = `${target}/index.html`
    if (!exists(target)) warnings.push(`${rel}: broken link or file "${ref}"`)
  }
  const visible = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '')
  for (const m of visible.matchAll(/\[[A-Z][^\]<]{2,}\]/g)) notices.push(`${rel}: ${m[0].slice(0, 90)}`)
}
// Google Tag Manager: exactly once per live page when the container ID is set, never on the demo copies
const gtm = gtmIdOf(settings.tracking)
if (String(settings.tracking?.gtmId || '').trim() && !gtm) errors.push(`Site Settings: Google Tag Manager ID must look like GTM-XXXXXXX (got "${settings.tracking.gtmId}")`)
// Search Console verification (v1.4.1): once on every live page when set, never on the demo copies
const gsc = gscVerificationOf(settings.tracking)
if (String(settings.tracking?.gscVerification || '').trim() && !gsc) errors.push(`Site Settings: the Search Console verification value looks wrong (got "${settings.tracking.gscVerification}")`)
for (const [rel, s] of files) {
  if (!rel.endsWith('.html')) continue
  const metas = (s.match(/<meta name="google-site-verification"/g) || []).length
  const wantMeta = gsc && !rel.startsWith(`${DEMO}/`) ? 1 : 0
  if (metas !== wantMeta) errors.push(`${rel}: ${metas} Search Console verification tags (expected ${wantMeta})`)
  const heads = (s.match(/googletagmanager\.com\/gtm\.js\?id=/g) || []).length
  const noscripts = (s.match(/googletagmanager\.com\/ns\.html\?id=/g) || []).length
  const want = gtm && !rel.startsWith(`${DEMO}/`) ? 1 : 0
  if (heads !== want || noscripts !== want) errors.push(`${rel}: ${heads} Google Tag Manager scripts and ${noscripts} noscripts (expected ${want})`)
}
// Online booking (v1.4.0): with the switch on and a link set, no booking button may still point at the waitlist
// form or the contact page, and each one opens the portal in a new tab.
const portal = bookingLink(settings)
if (settings.onlineBooking && !portal) warnings.push('Site Settings: Online booking buttons is on but the booking link is empty or does not start with https://, so the buttons are unchanged')
let bookingButtonCount = 0
// Email address switched off (v1.4.0): it must not be anywhere on the site. Wording typed into a page in the
// dashboard is the practice's to fix, so that is a warning; an empty or broken mailto link is ours.
const hiddenEmail = publicEmail(settings) ? '' : String(settings.emails?.public || '').trim()
const visibleText = (h: string) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')
for (const page of pages) {
  const s = files.get(page.file)!
  const buttons = s.match(/<a [^>]*\bdata-book\b[^>]*>/g) || []
  bookingButtonCount += buttons.length
  for (const b of buttons) {
    if (!portal || !b.includes(`href="${portal.replace(/&/g, '&amp;')}"`) || !b.includes('target="_blank"') || !b.includes('rel="noopener"')) errors.push(`${page.file}: booking button is not a new-tab link to the booking portal: ${b.slice(0, 120)}`)
  }
  // v1.5.0: the waitlist is gone. No link may still go to the old form, and the form itself must not be there.
  if (/\shref="[^"]*#waitlist"/.test(s) || /\sid="(?:waitlist|heroForm)"/.test(s)) errors.push(`${page.file}: still has a link to the waitlist form, or the form itself`)
  if (page.file !== 'privacy-policy/index.html' && /waitlist|expression of interest|founding patients/i.test(visibleText(s))) warnings.push(`${page.file}: still mentions the waitlist (edit that wording in the dashboard)`)
  const header = s.slice(0, s.indexOf('<main'))
  const headerButtons = [...header.matchAll(/<a class="btn btn-primary"[^>]*>([^<]*)<\/a>/g)].map((m) => m[1])
  if (headerButtons.some((w) => w !== 'Book now')) errors.push(`${page.file}: the header and mobile menu booking buttons should read "Book now", not "${headerButtons.join('", "')}"`)
  if (hiddenEmail && s.toLowerCase().includes(hiddenEmail.toLowerCase())) warnings.push(`${page.file}: still shows ${hiddenEmail}, which is switched off in Site Settings (edit that wording in the dashboard)`)
  if (/href="mailto:"/.test(s) || /<a\b[^>]*href="mailto:[^"]*"[^>]*>\s*<\/a>/.test(s)) errors.push(`${page.file}: an email link with no address`)
}
if (portal && !bookingButtonCount) errors.push('Online booking is on but no page has a booking button')
// the blog (v1.5.0): its links show only with a published post, and an empty blog stays out of search
const blogLinks = [...files].filter(([f, h]) => f.endsWith('.html') && !f.startsWith(`${DEMO}/`) && /<a [^>]*href="[^"]*blog\/(?:index\.html)?"[^>]*>Blog<\/a>/.test(h)).length
if (!posts.length && blogLinks) errors.push(`there are no published posts, but ${blogLinks} pages link to the blog`)
if (posts.length && blogLinks !== pages.length) errors.push(`with published posts every page should link to the blog; ${blogLinks} of ${pages.length} do`)
if (!posts.length && !/noindex/.test(files.get('blog/index.html') || '')) errors.push('blog/index.html: with no posts it must be noindex')
for (const p of posts) {
  const h = files.get(`blog/${p.slug}/index.html`) || ''
  if (!/"@type":"BlogPosting"/.test(h)) errors.push(`blog/${p.slug}/: no BlogPosting structured data`)
  const image = /"image":\["([^"]+)"\]/.exec(h)?.[1] ?? ''
  if (!/^https:\/\//.test(image)) errors.push(`blog/${p.slug}/: the structured data image is not an absolute address (${image})`)
}
for (const [t, list] of titles) if (list.length > 1) warnings.push(`duplicate <title> "${t}" on ${list.join(', ')}`)
for (const [d, list] of descs) if (list.length > 1) warnings.push(`duplicate meta description on ${list.join(', ')}`)
for (const p of [settings.shareImage.path, settings.logo]) {
  if (!/^https?:/.test(p) && !exists(p.replace(/^\//, ''))) errors.push(`Site Settings reference a missing file: ${p}`)
}

// ---------------------------------------------------------------- write
if (errors.length) {
  console.error(`\nBUILD FAILED: ${errors.length} error(s)`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exit(1)
}
const previous: string[] = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : []
for (const f of previous) if (!files.has(f) && fs.existsSync(path.join(out, f))) fs.unlinkSync(path.join(out, f))
for (const [f, html] of files) {
  const p = path.join(out, f)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, html)
}
fs.writeFileSync(manifestPath, JSON.stringify([...files.keys()].sort(), null, 1) + '\n')

if (out === path.join(root, 'public')) {
  const routes = pages.filter((p) => p.file !== '404.html').map((p) => p.path).sort()
  fs.mkdirSync(path.join(root, 'src', 'generated'), { recursive: true })
  // the only addresses search engines may index: the live domain from Site Settings, and its www form
  const liveHost = new URL(origin).host.toLowerCase().replace(/^www\./, '')
  const indexHosts = [liveHost, `www.${liveHost}`]
  // built: the opening mode this build used, which the daily opening-day check compares with today's (v1.5.0)
  const built = { preOpening: opening.preOpening, day: opening.day, mode: opening.mode }
  fs.writeFileSync(path.join(root, 'src', 'generated', 'site-routes.json'), JSON.stringify({ routes, redirects: getRedirects(), indexHosts, built }, null, 1) + '\n')
}

console.log(`render: ${pages.length} pages for ${origin} into ${path.relative(root, out) || '.'}`)
console.log(`Phone: ${phone || '(empty, phone links hidden)'}   Email: ${settings.emails?.public || '(empty)'}   Hours: ${settings.hours?.length ? settings.hours.join('; ') : '(empty, hidden)'}`)
console.log(`sitemap.xml: ${seo.noindexSite ? 0 : indexed.length} URLs   robots.txt: ${seo.noindexSite ? 'site hidden from search engines' : 'indexing allowed'}   indexable only on ${new URL(origin).host}`)
console.log(`demo and preview addresses: ${pages.length} noindex copies in ${DEMO}/, empty sitemap, crawlable robots.txt, no tracking`)
console.log(`Opening mode: ${opening.preOpening ? 'opening soon' : 'open'} (${opening.reason}; today in Melbourne is ${opening.today}${qaToday ? ', set by LSD_QA_TODAY for the checks' : ''})`)
console.log(`Online booking: ${portal ? `on, ${bookingButtonCount} buttons open ${portal} in a new tab` : 'off, booking buttons go to the contact page'}`)
console.log(`Email address: ${hiddenEmail ? `${hiddenEmail} is switched off and hidden on every page` : publicEmail(settings) ? `${publicEmail(settings)} shown` : 'none set'}`)
console.log(`Blog: ${posts.length ? `${posts.length} published post(s) on ${Math.ceil(posts.length / 9)} listing page(s), linked from the menu and footer` : 'no published posts: /blog/ shows an empty-state line, is noindex and out of the sitemap, and its links are hidden'}`)
console.log(`Search Console verification: ${gsc ? `on all ${pages.length} pages of ${new URL(origin).host}` : 'off (none in Site Settings)'}`)
console.log(`Google Tag Manager: ${gtm ? `${gtm} on all ${pages.length} pages of ${new URL(origin).host}` : 'off (no container ID in Site Settings)'}`)
if (notices.length) {
  console.log(`\nContent notices: ${notices.length} editorial placeholder(s) still visible, for the client to supply:`)
  for (const n of notices) console.log(`  - ${n}`)
}
if (warnings.length) {
  console.log(`\nWarnings: ${warnings.length} (the site still builds; fix these in the dashboard)`)
  for (const w of warnings) console.log(`  ! ${w}`)
}
console.log(`\nRender OK: 0 errors, ${warnings.length} warnings.`)
