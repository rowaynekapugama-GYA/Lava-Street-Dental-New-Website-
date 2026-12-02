/**
 * The blog (v1.5.0), rendered from test posts that never touch a database: an empty blog, and eleven posts
 * (two listing pages of 9 and 2). Checks the switch-over on the first post, the links, the sitemap, the
 * structured data and that nothing a post contains can break the page.
 *
 *   npm run qa:blog
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lsd-blog-'))
let bad = 0
const fail = (what: string) => { bad++; console.log(`  x ${what}`) }

const post = (i: number) => ({
  slug: `test-post-${i}`,
  title: `Test post ${i}: looking after {{phone}} & <teeth>`,
  date: `2026-12-${String(i + 1).padStart(2, '0')}`,
  author: i % 2 ? 'Lava Street Dental' : 'Dr Meg Takiguchi',
  image: { src: 'https://example.public.blob.vercel-storage.com/test.webp', width: 1600, height: 1067, alt: 'A test photo' },
  summary: `A short summary of test post ${i}.`,
  body: '<h2>Heading</h2><p>Words with <strong>bold</strong>, <em>italic</em> and a <a href="/contact/">link</a>. {{#preOpening}}not a token{{/preOpening}}</p><ul><li>One</li></ul><img src="/api/media/file/x.webp" alt="A photo" width="1200" height="800" loading="lazy">',
  related: ['services--dental-implants', 'not-a-page'],
  metaTitle: '',
  metaDescription: '',
  ogImage: '',
  updated: `2026-12-${String(i + 1).padStart(2, '0')}`,
})

function render(name: string, posts: unknown[]) {
  const dir = path.join(tmp, `${name}-in`)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'posts.json'), JSON.stringify(posts))
  const out = path.join(tmp, name)
  const r = spawnSync('npx', ['tsx', 'scripts/render-site.ts', out], { cwd: root, encoding: 'utf8', env: { ...process.env, LSD_QA_POSTS: dir } })
  if (r.status !== 0) { console.log(`${name}: the render failed\n${r.stdout}\n${r.stderr}`); bad++ }
  else if (!/Render OK: 0 errors, 0 warnings\./.test(r.stdout)) fail(`${name}: the render reported warnings\n${r.stdout.split('Warnings:')[1] ?? ''}`)
  return out
}
const read = (dir: string, f: string) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '')
const BLOG_LINK = /<a [^>]*href="[^"]*blog\/(?:index\.html)?"[^>]*>Blog<\/a>/

// ---------------------------------------------------------------- no posts
console.log('no published posts')
const empty = render('empty', [])
const e = read(empty, 'blog/index.html')
if (!e.includes('There are no posts yet.')) fail('the empty-state line is missing')
if (!/<meta name="robots" content="noindex, follow">/.test(e)) fail('/blog/ should be noindex, follow')
if (/\/blog\//.test(read(empty, 'sitemap.xml'))) fail('/blog/ should not be in the sitemap')
for (const f of ['index.html', 'contact/index.html', 'blog/index.html']) if (BLOG_LINK.test(read(empty, f).replace(/<nav class="crumbs"[\s\S]*?<\/nav>/, ''))) fail(`${f}: has a Blog link`)
console.log(bad ? '' : '  empty-state line, noindex follow, out of the sitemap, no Blog links')

// ---------------------------------------------------------------- eleven posts
console.log('eleven published posts')
const full = render('full', Array.from({ length: 11 }, (_, i) => post(i + 1)))
const one = read(full, 'blog/index.html')
const two = read(full, 'blog/page/2/index.html')
if ((one.match(/class="blog-card /g) || []).length !== 9) fail('page 1 should list 9 posts')
if ((two.match(/class="blog-card /g) || []).length !== 2) fail('page 2 should list 2 posts')
if (one.indexOf('test-post-11/') > one.indexOf('test-post-10/')) fail('newest first')
if (/noindex/.test(one)) fail('/blog/ should be indexable with posts')
const map = read(full, 'sitemap.xml')
for (const u of ['/blog/', '/blog/page/2/', '/blog/test-post-1/', '/blog/test-post-11/']) if (!map.includes(`https://lavastreetdental.com.au${u}<`)) fail(`sitemap is missing ${u}`)
if (!map.includes('<loc>https://lavastreetdental.com.au/blog/test-post-3/</loc><lastmod>2026-12-04</lastmod>')) fail('a post\'s lastmod should be its own date')
let pages = 0
for (const f of fs.readdirSync(full, { recursive: true }) as string[]) {
  if (!f.endsWith('.html') || f.startsWith('_demo')) continue
  pages++
  const h = read(full, f)
  if (!BLOG_LINK.test(h)) fail(`${f}: no Blog link`)
  const nav = /<nav class="mast-nav"[\s\S]*?<\/nav>/.exec(h)?.[0] ?? ''
  const drawer = /<div class="drawer"[\s\S]*?<\/nav>/.exec(h)?.[0] ?? ''
  const foot = /<footer[\s\S]*?<\/footer>/.exec(h)?.[0] ?? ''
  if (!/nav-blog/.test(nav) || !/class="dnav" href="[^"]*blog\//.test(drawer) || !BLOG_LINK.test(foot)) fail(`${f}: Blog should be in the menu, the mobile menu and the footer`)
}
const p = read(full, 'blog/test-post-2/index.html')
if ((p.match(/<h1[\s>]/g) || []).length !== 1) fail('a post should have one h1')
if (/\{\{/.test(p.replace(/&#123;/g, ''))) fail('a post leaks {{ }}')
if (!p.includes('&#123;&#123;phone&#125;&#125;') || !p.includes('&lt;teeth&gt;')) fail('the words of a post should be shown as typed')
if (!/<meta property="og:type" content="article">/.test(p)) fail('a post should be og:type article')
if (!p.includes('<link rel="canonical" href="https://lavastreetdental.com.au/blog/test-post-2/">')) fail('canonical')
if (!/class="blog-more"[\s\S]*?blog\/index\.html[\s\S]*?Dental Implants/.test(p) || /not-a-page/.test(p)) fail('links to the blog and the related service')
if (!/class="cta-row"><a class="btn btn-primary" href="https:\/\/app\.principle\.dental[^"]*" target="_blank" rel="noopener" data-book>Book now<\/a>/.test(p)) fail('the Book now panel should open the booking portal')
for (const block of p.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []) {
  const d = JSON.parse(block.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, ''))
  if (d['@type'] === 'BlogPosting') {
    if (!/^https:\/\//.test(d.image[0])) fail('BlogPosting image must be absolute')
    if (d.author['@type'] !== 'Person' || d.author.name !== 'Dr Meg Takiguchi') fail('BlogPosting author')
    if (d.headline !== 'Test post 2: looking after {{phone}} & <teeth>') fail(`BlogPosting headline: ${d.headline}`)
  }
}
if (!/"@type":"BreadcrumbList"/.test(p)) fail('a post should have breadcrumb structured data')
console.log(bad ? '' : `  ${pages} pages link to the blog; 9 a page, newest first; sitemap with lastmod; BlogPosting and breadcrumbs valid`)

console.log(bad ? `qa:blog: ${bad} problem(s)` : 'qa:blog: the empty blog stays hidden and out of search, and with posts every page, the sitemap and the structured data are right.')
fs.rmSync(tmp, { recursive: true, force: true })
process.exit(bad ? 1 : 0)
