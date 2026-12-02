import type { Payload } from 'payload'
import { DEFAULT_AUTHOR } from '@/sitekit/collections/Posts'
import type { PostDoc } from '@/dashboard/editors/PostEditor'

const words = (v: string) => v.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

/**
 * The choices the post editor offers: the authors (Lava Street Dental, then each person on the Meet the Team
 * pages, by the name their card gives) and the service pages a post can link to.
 */
export async function postOptions(payload: Payload) {
  const res = await payload.find({ collection: 'pages', limit: 500, depth: 0, pagination: false, overrideAccess: true, select: { pageSlug: true, title: true, path: true, model: true } })
  const docs = res.docs as unknown as { pageSlug: string; title: string; path?: string | null; model?: string | null }[]
  const people: string[] = []
  for (const d of docs.filter((x) => x.pageSlug === 'meet-the-team' || x.pageSlug === 'meet-the-team--our-support-team')) {
    const model = JSON.parse(d.model || '{}') as { sections?: { template: string; fields: { id: string; value: string }[] }[] }
    for (const s of model.sections ?? []) {
      // a person's card: <div class="team-card ..."> ... <h3>{{fN}}</h3>, the heading reading "Name, Role" or "Name - Role"
      for (const m of s.template.matchAll(/team-card[\s\S]*?<h3>\{\{(f\d+)\}\}<\/h3>/g)) {
        const v = words(s.fields.find((f) => f.id === m[1])?.value ?? '')
        const name = v.split(/\s+[\u2014\u2013-]\s+|,\s+/)[0].trim()
        if (name && /^(Dr\s+)?[A-Z][a-z]+\s+[A-Z][\w'-]+$/.test(name) && !people.includes(name)) people.push(name)
      }
    }
  }
  const services = docs
    .filter((d) => (d.path ?? '').startsWith('/services/') && d.path !== '/services/')
    .map((d) => ({ key: d.pageSlug, name: d.title, path: d.path ?? '' }))
    .sort((a, b) => a.path.localeCompare(b.path))
  return { authors: [DEFAULT_AUTHOR, ...people], services }
}

const rel = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null) ?? null)
const url = (v: unknown) => {
  const u = v && typeof v === 'object' ? (v as { url?: string }).url : null
  if (!u) return ''
  if (/^https?:\/\//i.test(u) && !u.includes('/api/media/')) return u
  try { return new URL(u, 'http://x').pathname } catch { return u }
}

/** A post (read at depth 1) as the post editor takes it. */
export function postFromDoc(d: Record<string, unknown>): PostDoc {
  return {
    id: d.id as number,
    slug: String(d.slug ?? ''),
    title: String(d.title ?? ''),
    status: d.status === 'published' ? 'published' : 'draft',
    publishedAt: String(d.publishedAt ?? ''),
    author: String(d.author ?? '') || DEFAULT_AUTHOR,
    summary: String(d.summary ?? ''),
    image: url(d.featuredImage),
    imageMedia: rel(d.featuredImage),
    imageAlt: String(d.featuredAlt ?? '') || (d.featuredImage && typeof d.featuredImage === 'object' ? String((d.featuredImage as { alt?: string }).alt ?? '') : ''),
    body: String(d.body ?? ''),
    related: Array.isArray(d.relatedServices) ? (d.relatedServices as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 2) : [],
    seo: {
      title: String(d.metaTitle ?? ''), description: String(d.metaDescription ?? ''), ogImage: url(d.ogImage),
      ogImageMedia: rel(d.ogImage), canonical: '', noindex: false,
    },
  }
}
