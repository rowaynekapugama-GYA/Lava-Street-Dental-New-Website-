'use client'
/**
 * Write, edit, publish, unpublish and delete a blog post (v1.5.0). Editors (the practice) and GYA.
 * Advertising rule checks (AHPRA) are warnings, never blocks: the practice is responsible for what it publishes,
 * and the words are shown so it can decide.
 */
import React, { useMemo, useState } from 'react'
import { api } from '../lib/client'
import { plain } from '../util'
import { AutoTextarea, Notice, TextInput, useUnsavedWarning } from '../ui/fields'
import { ImageSlot } from '../ui/MediaPicker'
import { SeoPanel, type SeoState } from '../ui/SeoPanel'
import { PublishButton } from '../ui/PublishButton'
import { useToast } from '../ui/Toast'
import { Icon } from '../ui/icons'
import { BodyEditor } from './BodyEditor'
import { BRAND } from '../brand'

export type PostDoc = {
  id?: number | string
  slug: string
  title: string
  status: 'published' | 'draft'
  publishedAt: string
  author: string
  summary: string
  image: string
  imageMedia: number | string | null
  imageAlt: string
  body: string
  related: string[]
  seo: SeoState
}

export type ServiceOption = { key: string; name: string; path: string }

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

// ---------------------------------------------------------------- advertising rule checks (warnings only)

const WATCH: [RegExp, string][] = [
  [/\bpain[\s-]?free\b/gi, 'No promise that treatment is free of pain.'],
  [/\bpainless(ly)?\b/gi, 'No promise that treatment is painless.'],
  [/\bguarantee(s|d)?\b/gi, 'No guarantees about results.'],
  [/\bbest\b/gi, 'No "best": it compares the practice with others.'],
  [/\bexperts?\b|\bexpertise\b/gi, 'No "expert": it can read as a specialist title.'],
  [/\bleading\b/gi, 'No "leading": it compares the practice with others.'],
  [/\btestimonials?\b/gi, 'No testimonials about clinical care.'],
  [/\breviews?\b|\brated\b|\bstars?\b/gi, 'No patient reviews about clinical care.'],
  [/\bbefore[\s-]+(and|&)[\s-]+after\b/gi, 'Before and after photos need the advertising rules and patient consent checked first.'],
]
const INVASIVE = /\b(implants?|extractions?|wisdom|surg(ery|ical)|grafts?|grafting|root canal|sinus lift|gum treatment|periodontal|laser|crown lengthening)\b/i
const RISK_LINE = /\brisks?\b/i

export function ahpraChecks(text: string): { word: string; why: string; around: string }[] {
  const out: { word: string; why: string; around: string }[] = []
  for (const [re, why] of WATCH) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      out.push({ word: m[0], why, around: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).trim() })
      if (out.length > 30) return out
    }
  }
  return out
}

export function AhpraReminder() {
  return (
    <div className="panel ahpra">
      <h3 style={{ marginBottom: 6 }}>Before you publish: advertising rules for dental practices (AHPRA)</h3>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li>No testimonials or patient reviews about clinical care, and no before and after photos without GYA checking them first.</li>
        <li>No claims such as &ldquo;pain-free&rdquo;, &ldquo;painless&rdquo;, &ldquo;guaranteed&rdquo;, &ldquo;best&rdquo;, &ldquo;leading&rdquo; or &ldquo;expert&rdquo;, and no wording that pressures people to act quickly.</li>
        <li>Any offer must state the exact price, what is included and the dates it runs.</li>
        <li>Posts about surgical or invasive treatment need a line on the risks, for example: &ldquo;Any surgical or invasive procedure carries risks. Before proceeding, you should seek a second opinion from an appropriately qualified health practitioner.&rdquo;</li>
      </ul>
    </div>
  )
}

export function PostEditor({ initial, isNew, authors, services }: { initial: PostDoc; isNew: boolean; authors: string[]; services: ServiceOption[] }) {
  const toast = useToast()
  const [p, setP] = useState<PostDoc>(initial)
  const [dirty, setDirty] = useState(isNew)
  const [busy, setBusy] = useState(false)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  useUnsavedWarning(dirty)
  const set = (patch: Partial<PostDoc>) => { setP((x) => ({ ...x, ...patch })); setDirty(true) }

  const live = p.status === 'published'
  const url = `/blog/${p.slug}/`
  const allText = `${p.title} ${p.summary} ${plain(p.body)}`
  const warnings = useMemo(() => ahpraChecks(allText), [allText])
  const invasive = INVASIVE.exec(allText)?.[0]
  const needsRisk = !!invasive && !RISK_LINE.test(plain(p.body))
  const authorList = authors.includes(p.author) || !p.author ? authors : [...authors, p.author]

  async function save(nextStatus?: 'published' | 'draft') {
    if (!p.title.trim()) { toast('Please add a title.', 'bad'); return }
    if (!p.slug.trim()) { toast('Please add a web address for the post.', 'bad'); return }
    if (p.imageMedia && !p.imageAlt.trim()) { toast('Please describe the featured image (for people who cannot see it).', 'bad'); return }
    const status = nextStatus ?? p.status
    if (status === 'published' && !plain(p.body)) { toast('The post has no words yet.', 'bad'); return }
    setBusy(true)
    const publishedAt = p.publishedAt || (status === 'published' ? new Date().toISOString() : '')
    const data = {
      title: p.title.trim(),
      slug: p.slug,
      status,
      publishedAt: publishedAt || null,
      author: p.author || authors[0],
      summary: p.summary.trim(),
      featuredImage: p.imageMedia ?? null,
      featuredAlt: p.imageAlt.trim(),
      body: p.body,
      relatedServices: p.related.slice(0, 2),
      metaTitle: p.seo.title, metaDescription: p.seo.description, ogImage: p.seo.ogImageMedia ?? null,
    }
    const done = status === 'published'
      ? (warnings.length || needsRisk ? 'Saved, with advertising rule reminders still showing. Publish website to make it live.' : 'Saved. Publish website to make it live.')
      : nextStatus === 'draft' && live ? 'The post is now a draft. Publish website to take it off the website.' : 'Draft saved. Drafts are never on the website.'
    try {
      if (isNew && !p.id) {
        const r = await api<{ doc: { id: number } }>('/api/posts?depth=0', { method: 'POST', body: data })
        setDirty(false)
        toast(done, 'good')
        window.location.href = `/admin/posts/${r.doc.id}`
        return
      }
      await api(`/api/posts/${p.id}?depth=0`, { method: 'PATCH', body: data })
      setP((x) => ({ ...x, status, publishedAt }))
      setDirty(false)
      toast(done, 'good')
    } catch (e) {
      toast((e as Error).message, 'bad')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!p.id) return
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone. If it is on the website, it goes the next time someone presses Publish website.`)) return
    setBusy(true)
    try {
      await api(`/api/posts/${p.id}`, { method: 'DELETE' })
      setDirty(false)
      toast('Post deleted. Publish website to take it off the website.', 'good')
      window.location.href = '/admin/posts'
    } catch (e) {
      toast((e as Error).message, 'bad')
      setBusy(false)
    }
  }

  const toggleRelated = (key: string) => {
    const has = p.related.includes(key)
    if (!has && p.related.length >= 2) { toast('Choose up to two services.', 'bad'); return }
    set({ related: has ? p.related.filter((k) => k !== key) : [...p.related, key] })
  }

  return (
    <div className="cols">
      <div>
        <AhpraReminder />
        {warnings.length || needsRisk ? (
          <Notice tone="warn" icon={Icon.warn()}>
            <p><b>Please check before publishing.</b> These are reminders, not errors: you can still save and publish.</p>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {warnings.map((w, i) => <li key={i}><b>&ldquo;{w.word}&rdquo;</b>: {w.why} <span className="muted">&hellip;{w.around}&hellip;</span></li>)}
              {needsRisk ? <li><b>Risks line</b>: this post mentions {invasive}. Posts about surgical or invasive treatment need a line on the risks (see the example above).</li> : null}
            </ul>
          </Notice>
        ) : null}
        <div className="panel">
          <TextInput label="Title" value={p.title} onChange={(v) => {
            const patch: Partial<PostDoc> = { title: v }
            if (!slugTouched) patch.slug = slugify(v)
            set(patch)
          }} />
          <div className="field">
            <label htmlFor="post-slug">Web address</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="help" style={{ margin: 0 }}>{BRAND.domain}/blog/</span>
              <input id="post-slug" className="input" style={{ flex: 1 }} value={p.slug}
                onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) || '' }) }} />
            </div>
            <div className="help">{live && !isNew ? 'Changing the address of a published post moves it. Ask GYA to add a redirect from the old address.' : 'Filled in from the title. Lower case words joined with hyphens.'}</div>
          </div>
          <div className="field"><label htmlFor="post-summary">Summary</label>
            <AutoTextarea id="post-summary" value={p.summary} onChange={(v) => set({ summary: v })} />
            <div className="help">One or two sentences, shown on the Blog page under the title.</div></div>
        </div>
        <div className="panel">
          <h2 style={{ marginBottom: 10 }}>Post</h2>
          <BodyEditor value={p.body} onChange={(html) => set({ body: html })} />
          <p className="help" style={{ marginTop: 8 }}>Use Heading for each main part of the post and Subheading inside it. Every photo needs a description.</p>
        </div>
        <div className="panel">
          <h2 style={{ marginBottom: 10 }}>SEO</h2>
          <SeoPanel seo={p.seo} onChange={(s) => set({ seo: s })} url={url} defaultOg={p.image || BRAND.defaultOg} titleHint={`${p.title} | ${BRAND.name} Warrnambool`} />
        </div>
      </div>

      <div className="sticky">
        <div className="panel">
          <h2 style={{ marginBottom: 8 }}>Publish</h2>
          <p>Status: {live ? <span className="chip good">Published</span> : <span className="chip grey">Draft</span>}</p>
          <p className={dirty ? '' : 'help'} style={{ color: dirty ? 'var(--pd-warn)' : undefined, fontWeight: dirty ? 600 : 400 }}>{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
          <div className="actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {live ? (
              <>
                <button className="btn primary" disabled={busy} onClick={() => save('published')}>{busy ? 'Saving...' : 'Save changes'}</button>
                <button className="btn" disabled={busy} onClick={() => save('draft')}>Unpublish (make it a draft)</button>
              </>
            ) : (
              <>
                <button className="btn primary" disabled={busy} onClick={() => save('published')}>{busy ? 'Saving...' : 'Publish this post'}</button>
                <button className="btn" disabled={busy} onClick={() => save('draft')}>Save draft</button>
              </>
            )}
            {p.id && live ? <a className="btn" href={url} target="_blank" rel="noopener">{Icon.external()} View on the website</a> : null}
            <PublishButton />
            {p.id ? <button className="btn danger" disabled={busy} onClick={remove}>{Icon.trash()} Delete post</button> : null}
          </div>
          <p className="help" style={{ marginTop: 10 }}>A published post goes on the Blog page and in the sitemap when someone presses Publish website. The Blog link in the menu and footer appears with the first post.</p>
        </div>
        <div className="panel">
          <ImageSlot label="Featured image" value={p.image} original={initial.image || undefined}
            onChange={(v) => set({ image: v.value, imageMedia: v.media, imageAlt: p.imageAlt || v.alt || '' })} />
          <TextInput label="Featured image description" value={p.imageAlt} onChange={(v) => set({ imageAlt: v })}
            help="Required with a featured image. Describe what is in the photo, for people who cannot see it." />
        </div>
        <div className="panel">
          <div className="field"><span className="lab">Date</span>
            <input className="input" type="date" aria-label="Publish date" value={p.publishedAt ? p.publishedAt.slice(0, 10) : ''}
              onChange={(e) => set({ publishedAt: e.target.value ? new Date(`${e.target.value}T09:00:00`).toISOString() : '' })} />
            <div className="help">Shown on the post. Set to today when you first publish, if empty.</div></div>
          <div className="field"><label htmlFor="post-author">Author</label>
            <select id="post-author" className="select" value={p.author} onChange={(e) => set({ author: e.target.value })}>
              {authorList.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <div className="help">{authors[0]}, or a member of the team as the Meet the Team pages name them. Use a person&apos;s name only with their approval.</div></div>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="lab">Related services (up to two)</legend>
            {services.map((s) => (
              <label key={s.key} style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '4px 0' }}>
                <input type="checkbox" checked={p.related.includes(s.key)} onChange={() => toggleRelated(s.key)} /> {s.name}
              </label>
            ))}
            <div className="help">Linked at the end of the post.</div>
          </fieldset>
          {!isNew && !live ? <Notice tone="info" icon={Icon.info()}><p>Drafts are never on the website.</p></Notice> : null}
        </div>
      </div>
    </div>
  )
}
