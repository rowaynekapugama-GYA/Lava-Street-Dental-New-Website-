/**
 * The blog (v1.5.0): /blog/, /blog/page/2/ ... and /blog/<web address>/, built from the published posts the
 * dashboard holds (content/posts.json, written by scripts/pull-content.ts).
 *
 * The pages are put together from the website's own parts so they look like the rest of the site: the head,
 * header, footer and scripts of the Privacy Policy page (with the paths adjusted for how deep the page sits),
 * the page-hero, band, photo-fig, cardlink and cta-panel styles, and a small card grid in site.css.
 *
 * With no published posts, /blog/ still exists with a short empty-state line, but it is noindex, follow and out
 * of the sitemap, and the Blog links in the menu and footer stay hidden. All of that switches by itself with the
 * first published post.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Page, Part } from './parts'
import type { SiteSettings } from './site'
import { siteOrigin } from './staticSite'

export type BlogImage = { src: string; width: number; height: number; alt: string }

export type Post = {
  slug: string
  title: string
  /** YYYY-MM-DD */
  date: string
  author: string
  image: BlogImage | null
  summary: string
  /** sanitised HTML (src/sitekit/sanitize.ts) */
  body: string
  /** page keys of up to two service pages */
  related: string[]
  metaTitle: string
  metaDescription: string
  /** a site path or full URL */
  ogImage: string
  /** YYYY-MM-DD */
  updated: string
}

export const PER_PAGE = 9
export const BLOG_BASE = 'privacy-policy'
const SUFFIX = ' | Lava Street Dental Warrnambool'

/** The published posts, newest first. */
export function getPosts(dir = path.join(process.cwd(), 'content')): Post[] {
  const file = path.join(dir, 'posts.json')
  if (!fs.existsSync(file)) return []
  const list = JSON.parse(fs.readFileSync(file, 'utf8')) as Post[]
  return [...list].sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1))
}

// ---------------------------------------------------------------- escaping

/** Words for the page: HTML escaped, and curly brackets made harmless so they are never read as site tokens. */
const t = (v: unknown) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  .replace(/\{/g, '&#123;').replace(/\}/g, '&#125;')
/** A post body (already sanitised): only the curly brackets need making harmless. */
const body = (v: string) => v.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;')
/** JSON-LD, with curly brackets inside strings written as \u007b and \u007d so they are never read as site tokens. */
const ld = (data: unknown) => {
  const json = JSON.stringify(data, (_k, v) => (typeof v === 'string' ? v.replace(/\{/g, '\uE000').replace(/\}/g, '\uE001') : v))
  return `<script type="application/ld+json">${json.replace(/\uE000/g, '\\u007b').replace(/\uE001/g, '\\u007d').replace(/<\//g, '<\\/')}</script>`
}

/** "2026-12-16" -> "16 December 2026" */
export function formatDate(day: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${day}T00:00:00Z`))
}

// ---------------------------------------------------------------- the page parts

/** The base page's head, footer and scripts, moved to another depth (1 = /blog/, 2 = /blog/<slug>/ ...). */
function atDepth(html: string, depth: number): string {
  if (depth === 1) return html
  const up = '../'.repeat(depth)
  return html.replace(/(\s(?:href|src)=")\.\.\//g, `$1${up}`)
}

const section = (key: string, label: string, cls: string, template: string): Part => ({
  key, kind: 'content', label, tag: 'section', attrs: { class: cls }, before: '\n\n', template, fields: [],
})

const crumbs = (items: [string, string | null][]) =>
  `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([label, href]) => (href ? `<li><a href="${href}">${label}</a></li>` : `<li aria-current="page">${label}</li>`)).join('')}</ol></nav>`

const img = (i: BlogImage, extra: string) =>
  `<img src="${t(i.src)}" alt="${t(i.alt)}" width="${i.width}" height="${i.height}" ${extra}>`

const abs = (origin: string, p: string) => (/^https?:\/\//i.test(p) ? p : `${origin}${p.startsWith('/') ? '' : '/'}${p}`)

type Ctx = { base: Page; settings: SiteSettings; services: Map<string, { name: string; path: string }> }

function page(ctx: Ctx, o: { slug: string; name: string; file: string; path: string; depth: number; title: string; description: string; ogImage?: string; noindex?: boolean; sections: Part[]; jsonLd: string[] }): Page {
  // page titles and descriptions are filled into the head as they are, so a {{ typed in a post must not read as a site token
  const safe = (v: string) => v.replace(/\{(?=\{)/g, '{\u2060').replace(/\}(?=\})/g, '}\u2060')
  const head = atDepth(ctx.base.head, o.depth)
    .replace(/\saria-current="page"/g, '')
    .replace('</head>', `${o.jsonLd.join('\n')}${o.jsonLd.length ? '\n' : ''}</head>`)
  return {
    slug: o.slug,
    name: o.name,
    path: o.path,
    file: o.file,
    group: 'Blog',
    meta: { title: safe(o.title), description: safe(o.description), ...(o.ogImage ? { ogImage: o.ogImage } : {}), ...(o.noindex ? { noindex: true } : {}) },
    head,
    sections: o.sections,
    order: o.sections.map((_s, i) => `section:${i}`),
    mainEnd: '\n',
    afterMain: ctx.base.afterMain,
    footer: atDepth(ctx.base.footer, o.depth),
    tail: atDepth(ctx.base.tail, o.depth),
  }
}

function card(p: Post, href: string): string {
  const media = p.image
    ? `<a class="blog-card-media" href="${href}" tabindex="-1" aria-hidden="true">${img(p.image, 'loading="lazy" decoding="async"')}</a>`
    : ''
  return `<article class="blog-card rise">${media}<div class="blog-card-body">`
    + `<p class="blog-date"><time datetime="${p.date}">${formatDate(p.date)}</time></p>`
    + `<h2 class="blog-card-h"><a href="${href}">${t(p.title)}</a></h2>`
    + (p.summary ? `<p>${t(p.summary)}</p>` : '')
    + `<a class="cardlink" href="${href}">Read more<span class="visually-hidden">: ${t(p.title)}</span></a>`
    + '</div></article>'
}

function indexPage(ctx: Ctx, posts: Post[], n: number, pages: number): Page {
  const depth = n === 1 ? 1 : 3
  const up = '../'.repeat(depth)
  const blogHref = (k: number) => (k === 1 ? `${up}blog/index.html` : `${up}blog/page/${k}/index.html`)
  const origin = siteOrigin(ctx.settings)
  const file = n === 1 ? 'blog/index.html' : `blog/page/${n}/index.html`
  const url = `${origin}/${file.replace(/index\.html$/, '')}`
  const list = posts.length
    ? `<div class="blog-grid">${posts.map((p) => card(p, `${up}blog/${p.slug}/index.html`)).join('')}</div>`
    : '<p class="blog-empty">There are no posts yet. Please check back soon.</p>'
  const nav = pages > 1
    ? `<nav class="blog-pages" aria-label="Blog pages">${n > 1 ? `<a class="cardlink" href="${blogHref(n - 1)}" rel="prev">Newer posts</a>` : '<span></span>'}`
      + `<span class="blog-page-no">Page ${n} of ${pages}</span>`
      + `${n < pages ? `<a class="cardlink" href="${blogHref(n + 1)}" rel="next">Older posts</a>` : '<span></span>'}</nav>`
    : ''
  const hero = section('hero', 'Page heading', 'page-hero', `
  <div class="wrap">
    ${crumbs([['Home', `${up}index.html`], ...(n === 1 ? [['Blog', null]] as [string, null][] : [['Blog', blogHref(1)], [`Page ${n}`, null]] as [string, string | null][])])}
    <div class="ph-grid">
      <div>
        <p class="eyebrow">Blog</p>
        <h1 class="ph-h1">News from the <em>practice</em>${n > 1 ? `, page ${n}` : ''}.</h1>
        <p class="lead">Updates from Lava Street Dental in Warrnambool, and general information about looking after your teeth.</p>
      </div>
    </div>
  </div>
`)
  const listing = section('posts', 'Posts', 'band', `
  <div class="wrap">
    ${list}${nav}
  </div>
`)
  const crumbsLd = ld({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog/` },
      ...(n > 1 ? [{ '@type': 'ListItem', position: 3, name: `Page ${n}`, item: url }] : []),
    ],
  })
  return page(ctx, {
    slug: n === 1 ? 'blog' : `blog--page-${n}`, name: n === 1 ? 'Blog' : `Blog, page ${n}`, file, path: `/${file.replace(/index\.html$/, '')}`, depth,
    title: `${n === 1 ? 'Blog' : `Blog, page ${n}`}${SUFFIX}`,
    description: `News from Lava Street Dental in Warrnambool, and general information about looking after your teeth and your family's.${n > 1 ? ` Page ${n}.` : ''}`,
    noindex: posts.length === 0,
    sections: [hero, listing],
    jsonLd: posts.length ? [crumbsLd] : [],
  })
}

function postPage(ctx: Ctx, p: Post): Page {
  const depth = 2
  const up = '../../'
  const origin = siteOrigin(ctx.settings)
  const url = `${origin}/blog/${p.slug}/`
  const related = p.related.map((k) => ctx.services.get(k)).filter(Boolean).slice(0, 2) as { name: string; path: string }[]
  const relLinks = related.map((r) => `<a class="cardlink" href="${up}${r.path.replace(/^\//, '')}index.html">${t(r.name)}</a>`).join('')
  const hero = section('hero', 'Post heading', 'page-hero', `
  <div class="wrap">
    ${crumbs([['Home', `${up}index.html`], ['Blog', `${up}blog/index.html`], [t(p.title), null]])}
    <div class="ph-grid">
      <div>
        <p class="eyebrow">Blog</p>
        <h1 class="ph-h1">${t(p.title)}</h1>
        <p class="blog-date"><time datetime="${p.date}">${formatDate(p.date)}</time></p>
      </div>
    </div>
  </div>
`)
  const article = section('post', 'Post', 'band blog-post', `
  <div class="wrap">
    <article class="blog-article">
      ${p.image ? `<figure class="photo-fig blog-feature">${img(p.image, 'loading="eager" decoding="async" fetchpriority="high"')}</figure>` : ''}
      <div class="flow blog-body">
${body(p.body)}
      </div>
      <p class="blog-author">Written by ${t(p.author)}</p>
      <nav class="blog-more" aria-label="More from Lava Street Dental"><a class="cardlink" href="${up}blog/index.html">All blog posts</a>${relLinks}</nav>
    </article>
  </div>
`)
  const cta = section('book', 'Book now', 'band cta-close', `
  <div class="wrap">
    <div class="cta-panel rise">
      <div class="cta-row"><a class="btn btn-primary" href="#book">Book now</a>{{#phone}}<a class="btn btn-outline" href="{{phoneHref}}">Call {{phone}}</a>{{/phone}}</div>
    </div>
  </div>
`)
  const team = p.author && p.author !== ctx.settings.name
  const image = p.image ? abs(origin, p.image.src) : `${origin}${ctx.settings.shareImage.path}`
  const posting = ld({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    ...(p.summary ? { description: p.summary } : {}),
    image: [image],
    datePublished: p.date,
    dateModified: [p.updated, p.date].filter(Boolean).sort().pop(),
    author: team ? { '@type': 'Person', name: p.author, worksFor: { '@type': 'Dentist', '@id': `${origin}/#dentist`, name: ctx.settings.name } } : { '@type': 'Organization', name: ctx.settings.name, url: `${origin}/` },
    publisher: { '@type': 'Organization', name: ctx.settings.name, logo: { '@type': 'ImageObject', url: `${origin}${ctx.settings.logo}` } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
  })
  const crumbsLd = ld({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog/` },
      { '@type': 'ListItem', position: 3, name: p.title, item: url },
    ],
  })
  return page(ctx, {
    slug: `blog--${p.slug}`, name: p.title, file: `blog/${p.slug}/index.html`, path: `/blog/${p.slug}/`, depth,
    title: `${p.metaTitle || p.title}${p.metaTitle ? '' : SUFFIX}`,
    description: p.metaDescription || p.summary || `${p.title}, from the Lava Street Dental blog.`,
    ogImage: p.ogImage || (p.image ? p.image.src : ''),
    sections: [hero, article, cta],
    jsonLd: [posting, crumbsLd],
  })
}

/** Every blog page for these posts: the listing (9 a page) and one page per post. */
export function blogPages(posts: Post[], sitePages: Page[], settings: SiteSettings): Page[] {
  const base = sitePages.find((p) => p.slug === BLOG_BASE)
  if (!base) return []
  const services = new Map(sitePages.filter((p) => p.path.startsWith('/services/') && p.path !== '/services/').map((p) => [p.slug, { name: p.name, path: p.path }]))
  const ctx: Ctx = { base, settings, services }
  const pages = Math.max(1, Math.ceil(posts.length / PER_PAGE))
  const out: Page[] = []
  for (let n = 1; n <= pages; n++) out.push(indexPage(ctx, posts.slice((n - 1) * PER_PAGE, n * PER_PAGE), n, pages))
  for (const p of posts) out.push(postPage(ctx, p))
  return out
}

/** A page that is part of the blog (gets article markup and a lastmod from its post). */
export const isBlogFile = (file: string) => /^blog\//.test(file)

/**
 * Blog in the menu and footer, once there is a published post: before Contact in the desktop menu (from 940px
 * wide, see site.css) and in the mobile menu, and after Contact in the footer's Explore list.
 */
export function addBlogLinks(html: string, file: string): string {
  const current = isBlogFile(file) ? ' aria-current="page"' : ''
  return html
    .replace(/(\n(\s*)<a href="([^"]*?)contact\/(?:index\.html)?"(?:\s[^>]*)?>Contact<\/a>\n\s*<\/nav>)/, (m, _all, indent: string, pre: string) =>
      `\n${indent}<a class="nav-blog" href="${pre}blog/${pre === '/' ? '' : 'index.html'}"${current}>Blog</a>${m}`)
    .replace(/(\n(\s*)<a class="dnav" href="([^"]*?)contact\/(?:index\.html)?">Contact<\/a>)/, (m, _all, indent: string, pre: string) =>
      `\n${indent}<a class="dnav" href="${pre}blog/${pre === '/' ? '' : 'index.html'}"${current}>Blog</a>${m}`)
    .replace(/(<li><a href="([^"]*?)contact\/(?:index\.html)?">[^<]*<\/a><\/li>)(\s*<\/ul>)/, (_m, li: string, pre: string, close: string) =>
      `${li}<li><a href="${pre}blog/${pre === '/' ? '' : 'index.html'}">Blog</a></li>${close}`)
}
