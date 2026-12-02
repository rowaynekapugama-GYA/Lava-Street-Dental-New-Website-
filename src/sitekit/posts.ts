/**
 * Blog posts between the dashboard and the build (v1.5.0). scripts/pull-content.ts writes the published posts
 * into content/posts.json in the shape src/lib/blog.ts builds the pages from. Drafts never leave the dashboard.
 */
import type { Payload } from 'payload'
import type { BlogImage, Post } from '@/lib/blog'
import { TIME_ZONE } from '@/lib/opening'
import { mediaUrl, type MediaDoc } from './sync'

type PostDoc = {
  id: number | string
  title?: string | null
  slug?: string | null
  status?: string | null
  publishedAt?: string | null
  author?: string | null
  featuredImage?: MediaDoc | number | string | null
  featuredAlt?: string | null
  summary?: string | null
  body?: string | null
  relatedServices?: unknown
  metaTitle?: string | null
  metaDescription?: string | null
  ogImage?: MediaDoc | number | string | null
  updatedAt?: string | null
  createdAt?: string | null
}

/** A timestamp as the day it falls on in Melbourne, YYYY-MM-DD. */
export const melbourneDay = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

const imageOf = (m: unknown, alt: string): BlogImage | null => {
  if (!m || typeof m !== 'object') return null
  const d = m as MediaDoc
  const src = mediaUrl(d)
  if (!src) return null
  return { src, width: d.width ?? 1200, height: d.height ?? 800, alt: alt || d.alt || '' }
}

/** Photos in a post body get the width and height of their Media Library file, so the page does not jump. */
function sizeBodyImages(html: string, byUrl: Map<string, MediaDoc>): string {
  return html.replace(/<img\b([^>]*)>/g, (tag, attrs: string) => {
    if (/\swidth="\d+"/.test(attrs) && /\sheight="\d+"/.test(attrs)) return tag
    const src = /\ssrc="([^"]*)"/.exec(attrs)?.[1] ?? ''
    let key = src
    try { key = new URL(src, 'http://local.invalid').pathname } catch { /* keep */ }
    const d = byUrl.get(src) ?? byUrl.get(key)
    const w = d?.width ?? 1200
    const h = d?.height ?? 800
    return `<img${attrs.replace(/\s(?:width|height)="[^"]*"/g, '')} width="${w}" height="${h}">`
  })
}

export async function postsForFile(payload: Payload): Promise<Post[]> {
  const res = await payload.find({ collection: 'posts', where: { status: { equals: 'published' } }, limit: 5000, depth: 1, pagination: false, overrideAccess: true, sort: '-publishedAt' })
  const media = await payload.find({ collection: 'media', limit: 5000, depth: 0, pagination: false, overrideAccess: true })
  const byUrl = new Map<string, MediaDoc>()
  for (const d of media.docs as unknown as MediaDoc[]) {
    const u = mediaUrl(d)
    if (u) byUrl.set(u, d)
    if (d.url) byUrl.set(d.url, d)
  }
  return (res.docs as unknown as PostDoc[])
    .filter((d) => d.slug && d.title)
    .map((d) => {
      const og = d.ogImage && typeof d.ogImage === 'object' ? mediaUrl(d.ogImage as MediaDoc) : null
      const related = Array.isArray(d.relatedServices) ? (d.relatedServices as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 2) : []
      return {
        slug: String(d.slug),
        title: String(d.title),
        date: melbourneDay(d.publishedAt || d.createdAt),
        author: String(d.author || '').trim() || 'Lava Street Dental',
        image: imageOf(d.featuredImage, String(d.featuredAlt || '').trim()),
        summary: String(d.summary || '').trim(),
        body: sizeBodyImages(String(d.body || ''), byUrl),
        related,
        metaTitle: String(d.metaTitle || '').trim(),
        metaDescription: String(d.metaDescription || '').trim(),
        ogImage: og || '',
        updated: melbourneDay(d.updatedAt),
      }
    })
}
