/**
 * v1.5.1 (7 Dec 2026): the team photos Dr Meg sent ("Photos for website", 7 Dec 2026).
 *
 * Each person's photo goes in wherever the website still shows the photo it shipped with (Dr Meg's earlier
 * portrait, or the initials placeholders for Jaimee and Dilla). A photo chosen in the dashboard (a Media
 * Library pick on the page, or the old file replaced in the Media Library) is left alone and reported.
 *
 * Used for content/pages/*.json in this release, and by scripts/content-fixes.ts for the dashboard's copy.
 */
import type { Part } from '@/lib/parts'
import { builtInKey } from '@/sitekit/sync'

export type TeamPhoto = { who: string; from: string; to: string; alt: string }

/** Paths inside public/, without ../ */
export const TEAM_PHOTOS: TeamPhoto[] = [
  { who: 'Dr Meg Takiguchi', from: 'assets/images/dr-meg.webp', to: 'assets/images/team/dr-meg-takiguchi.webp', alt: 'Dr Meg Takiguchi, principal dentist at Lava Street Dental, Warrnambool' },
  { who: 'Jaimee Griffiths', from: 'assets/images/team/jaimee-griffiths.webp', to: 'assets/images/team/jaimee-griffiths-photo.webp', alt: 'Jaimee Griffiths, Practice Manager at Lava Street Dental' },
  { who: 'Dilla Shauqy', from: 'assets/images/team/dilla-shauqy.webp', to: 'assets/images/team/dilla-shauqy-photo.webp', alt: 'Dilla Shauqy, Senior Dental Assistant at Lava Street Dental' },
]

export type PhotoResult = { who: string; slug: string; status: 'set' | 'already' | 'kept'; note?: string }

/**
 * Puts the new photos into one page model, in place. `replaced` holds the old files that were replaced in
 * the Media Library (their pages show that replacement, so they are left alone too).
 */
export function applyTeamPhotos(slug: string, model: { sections: Part[] }, replaced: Set<string> = new Set()): PhotoResult[] {
  const out: PhotoResult[] = []
  for (const s of model.sections ?? []) {
    for (const f of s.fields) {
      if (f.type !== 'image') continue
      const shown = builtInKey(f.value)
      const shipped = builtInKey(f.original ?? f.value)
      for (const p of TEAM_PHOTOS) {
        if (shown === p.to) { out.push({ who: p.who, slug, status: 'already' }); continue }
        if (shipped !== p.from && shown !== p.from) continue
        const picked = f.media !== undefined && f.media !== null && f.media !== ''
        if (picked) { out.push({ who: p.who, slug, status: 'kept', note: 'a photo chosen in the dashboard is shown there' }); continue }
        if (replaced.has(p.from)) { out.push({ who: p.who, slug, status: 'kept', note: `${p.from} was replaced in the Media Library` }); continue }
        if (shown !== p.from) { out.push({ who: p.who, slug, status: 'kept', note: `it shows ${f.value}` }); continue }
        const prefix = /^((?:\.\.\/)*)/.exec(f.value)?.[1] ?? ''
        f.value = `${prefix}${p.to}`
        if (f.original !== undefined) f.original = f.value
        out.push({ who: p.who, slug, status: 'set' })
      }
    }
    // the build note left in the page for the photographer ("TODO: replace placeholder ...") is done once the photo is in
    for (const p of TEAM_PHOTOS) {
      if (!s.fields.some((f) => f.type === 'image' && builtInKey(f.value) === p.to)) continue
      s.template = s.template.replace(new RegExp(`<!-- TODO: replace placeholder with professional headshot[^>]*?${p.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*?-->`), '')
    }
  }
  return out
}
