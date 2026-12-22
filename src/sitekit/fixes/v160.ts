/**
 * v1.6.0 (22 Dec 2026): the practice is open (since Wednesday 16 December 2026). Dr Meg asked for the
 * countdown on the home page to come off.
 *
 * One list of edits, used twice, like v1.5.0: applied to content/pages/*.json for this release, and to the
 * dashboard's copy of each page by the build (scripts/content-fixes.ts). An edit only happens while the old
 * wording still stands exactly. Anything changed in the dashboard since is left alone and named in the build log.
 *
 * Nothing is lost: in the dashboard, every line and section this replaces is kept with the page, in full, under
 * `history` (it never reaches the website).
 *
 * Some sentences had two versions, one for each opening mode. Where the open version was older copy that said
 * more than the pre-opening sentence it replaced, it now has the pre-opening sentence with only its tense changed.
 */
import type { Field, Part } from '@/lib/parts'

export type HistoryEntry = { release: string; date: string; what: string; section: string; field?: string; old: unknown }
export type OpenPageModel = {
  sections: Part[]
  order: string[]
  faqSchema?: { literal: string; source: string }
  history?: HistoryEntry[]
}
export type OpenResult = { done: string[]; already: string[]; skipped: string[] }

type Line = { key: string; id: string; from: string; to: string }

const LINES: Record<string, Line[]> = {
  home: [
    {
      key: 'questions', id: 'f7',
      from: '\n              <span>What will the practice offer?</span><span class="pm" aria-hidden="true"></span>\n            ',
      to: '\n              <span>What does the practice offer?</span><span class="pm" aria-hidden="true"></span>\n            ',
    },
    {
      key: 'questions', id: 'f12',
      from: 'That is the whole idea. Continuity sits at the centre of how Lava Street Dental is being set up: Dr Meg wants to be the dentist you know, who remembers your history and your family.',
      to: 'That is the whole idea. Continuity sits at the centre of how Lava Street Dental is set up: Dr Meg wants to be the dentist you know, who remembers your history and your family.',
    },
  ],
  contact: [
    { key: 's2', id: 'f9', from: 'We regularly see patients travelling in from Port Fairy,', to: 'We welcome patients from Port Fairy,' },
    {
      key: 's2', id: 'f25',
      from: 'If you are in pain, please phone rather than email. We hold two same-day emergency appointments each day. Call',
      to: 'We hold two same-day emergency appointments each day. Call',
    },
  ],
  'dentist-allansford': [
    {
      key: 's1', id: 'f7',
      from: 'We look after Allansford families and a fair number of people working around the dairy industry,',
      to: 'We look after Allansford families and people working around the dairy industry,',
    },
  ],
  'dentist-port-fairy': [
    { key: 's1', id: 'f8', from: 'a good proportion of our patients make that drive.', to: 'we expect a good proportion of our patients to make that drive.' },
  ],
  'dentist-warrnambool': [
    {
      key: 's2', id: 'f13',
      from: 'If something goes wrong, ring us first thing in the morning: we hold two same-day emergency appointments each day.',
      to: 'We hold two same-day emergency appointments each day; ring first thing in the morning to secure one.',
    },
  ],
  'privacy-policy': [
    {
      key: 's2', id: 'f2',
      from: 'Lava Street Dental is a dental practice at {{addressLine}}, Australia, opening on 16 December 2026. In this policy, “we”, “us” and “our” mean Lava Street Dental.',
      to: 'Lava Street Dental is a dental practice at {{addressLine}}, Australia. In this policy, “we”, “us” and “our” mean Lava Street Dental.',
    },
    {
      key: 's2', id: 'f9',
      from: '<strong>Before we open.</strong> When you join our waitlist we collect your first and last name, email address, mobile number if you choose to give it, and your agreement to be contacted. When you use our contact form we also collect your message. Please do not include health information in website forms; we will talk to you about anything clinical directly.',
      to: '<strong>Before we opened.</strong> When you joined our waitlist we collected your first and last name, email address, mobile number if you chose to give it, and your agreement to be contacted. When you use our contact form we also collect your message. Please do not include health information in website forms; we will talk to you about anything clinical directly.',
    },
    {
      key: 's2', id: 'f10',
      from: '<strong>Once we open.</strong> To provide dental care we collect:',
      to: 'To provide dental care we collect:',
    },
  ],
}

/** The same changes in the home page's FAQ structured data, so it still matches the questions on the page. */
const FAQ: [string, string][] = [
  ['What will the practice offer?', 'What does the practice offer?'],
  ['how Lava Street Dental is being set up:', 'how Lava Street Dental is set up:'],
]

const EYEBROW_OLD = '{{#openingDate}}{{f3}}{{/openingDate}}{{^openingDate}}{{f4}}{{/openingDate}} {{f5}}'
const COUNTDOWN_HEADING = 'Opening soon in <em>Warrnambool</em>.'

export const OPEN_PAGES = Object.keys(LINES)

const words = (v: string) => v.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** Applies one page's edits to its model in place. `date` (YYYY-MM-DD) is stamped on what is kept; omit it to keep nothing. */
export function applyOpen(slug: string, model: OpenPageModel, date?: string): OpenResult {
  const r: OpenResult = { done: [], already: [], skipped: [] }
  const keep = (e: Omit<HistoryEntry, 'release' | 'date'>) => {
    if (date) model.history = [...(model.history ?? []), { release: 'v1.6.0', date, ...e }]
  }

  if (slug === 'home') {
    // the countdown: eyebrow, heading, "fitting out a space", opening day, "Doors open" and its Book now button
    const i = model.sections.findIndex((s) => s.key === 'opening')
    if (i < 0) r.already.push('countdown section')
    else {
      const s = model.sections[i]
      const heading = s.fields.find((f) => f.id === 'f2')?.value ?? ''
      if (heading !== COUNTDOWN_HEADING) r.skipped.push(`countdown section: its heading was changed in the dashboard, so it was left in place. It reads: ${words(heading) || '(empty)'}`)
      else {
        keep({ what: 'countdown section removed', section: 'opening', old: s })
        model.sections.splice(i, 1)
        model.order = model.order.flatMap((step) => {
          if (!step.startsWith('section:')) return [step]
          const n = Number(step.slice(8))
          return n === i ? [] : [`section:${n > i ? n - 1 : n}`]
        })
        r.done.push('countdown section removed ("The countdown is on", "Opening soon in Warrnambool", opening day, "Doors open", "We are fitting out a space", its Book now button)')
      }
    }

    // the small line over the main heading: "Opening 16 December 2026 · Warrnambool" keeps its last word
    const hero = model.sections.find((s) => s.key === 'hero')
    const f = (id: string): Field | undefined => hero?.fields.find((x) => x.id === id)
    if (!hero || !hero.template.includes(EYEBROW_OLD)) r.already.push('hero line')
    else if (f('f3')?.value !== 'Opening {{openingDate}}' || f('f5')?.value !== '&middot; Warrnambool') {
      r.skipped.push(`hero line: changed in the dashboard, left as it is. It reads: ${words(`${f('f3')?.value ?? ''} ${f('f5')?.value ?? ''}`)}`)
    } else {
      keep({ what: 'hero line', section: 'hero', old: { template: EYEBROW_OLD, fields: [f('f3'), f('f4'), { ...f('f5') }] } })
      hero.template = hero.template.replace(EYEBROW_OLD, '{{f5}}')
      hero.fields = hero.fields.filter((x) => x.id !== 'f3' && x.id !== 'f4')
      f('f5')!.value = 'Warrnambool'
      r.done.push('hero line "Opening 16 December 2026 · Warrnambool" now reads "Warrnambool"')
    }
  }

  for (const l of LINES[slug] ?? []) {
    const f = model.sections.find((s) => s.key === l.key)?.fields.find((x) => x.id === l.id)
    // done by an earlier build: whatever the line says now was typed in the dashboard since
    if (model.history?.some((h) => h.release === 'v1.6.0' && h.section === l.key && h.field === l.id)) { r.already.push(words(l.to)); continue }
    if (f?.value === l.to) { r.already.push(words(l.to)); continue }
    if (f?.value !== l.from) { r.skipped.push(`"${words(l.from)}" was changed in the dashboard, left as it is. It reads: ${f ? words(f.value) || '(empty)' : '(missing)'}`); continue }
    keep({ what: 'wording', section: l.key, field: l.id, old: l.from })
    f.value = l.to
    r.done.push(`"${words(l.from)}" now reads "${words(l.to)}"`)
  }

  if (slug === 'home' && model.faqSchema) {
    const q = model.faqSchema
    const before = q.literal
    for (const [a, b] of FAQ) {
      if (!q.literal.includes(a) || !q.source.includes(a)) continue
      q.literal = q.literal.split(a).join(b)
      q.source = q.source.split(a).join(b)
    }
    if (q.literal !== before) r.done.push('the same two changes in the FAQ structured data')
  }
  return r
}
