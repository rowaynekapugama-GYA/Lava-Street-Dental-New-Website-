/**
 * v1.5.0 (2 Dec 2026): the waitlist comes off the website and the opening date becomes 16 December 2026.
 *
 * One list of edits, used twice:
 *   - it was applied to content/pages/*.json for this release (the files the site builds from without a
 *     database), and
 *   - scripts/content-fixes.ts applies it to the dashboard's copy of each page at build time.
 * Each edit only happens while the old wording or markup is still there exactly as approved. Anything the
 * practice has changed in the dashboard is left alone and reported in the build log, so nothing typed in the
 * dashboard is ever overwritten.
 *
 * New buttons and links use href="#book": the build turns that into the booking portal (new tab), or the
 * contact page while online booking is off (src/lib/staticSite.ts, bookingButtons).
 */
import type { Field, Part } from '@/lib/parts'

export type PageModel = {
  sections: Part[]
  order: string[]
  tail: string
  head: string
  faqSchema?: { literal: string; source: string }
}

type Result = { done: string[]; already: string[]; skipped: string[] }

type Op =
  | { kind: 'field'; key: string; id: string; from: string; to: string; what: string }
  | { kind: 'template'; key: string; from: string; to: string; what: string; addFields?: Field[]; dropFields?: string[] }
  | { kind: 'dropSection'; key: string; marker: string; what: string }
  | { kind: 'label'; key: string; from: string; to: string; what: string }
  | { kind: 'tail'; from: string; to: string; what: string }
  | { kind: 'faq'; from: string; to: string; what: string }

const OPENING_OLD = 'From opening in December 2026,'
const OPENING_NEW = 'From opening on 16 December 2026,'
const emergency = (key: string, id: string): Op => ({ kind: 'field', key, id, from: `${OPENING_OLD} we will hold two same-day emergency appointments each day. Call`, to: `${OPENING_NEW} we will hold two same-day emergency appointments each day. Call`, what: '"From opening in December 2026" now reads "From opening on 16 December 2026"' })

// ---------------------------------------------------------------- home page

const HERO_FORM_START = '\n\n      <div class="capture anim a5" id="waitlist">'
const HERO_FORM_END = '            <p class="reassure">{{f16}}</p>\n          </form>\n        </div>\n      </div>'
const HERO_TRUST_END = '          </li>{{[/L1]}}\n        </ul>\n      </div>'
const HERO_BUTTON = '\n        <div class="cta-row anim a5"><a class="btn btn-primary" href="#book">{{f17}}</a></div>'

const STEPS_1_2 = `
        {{[L1]}}<li>
          <span class="when">{{f7}}</span>
          <h3>{{f8}}</h3>
          <p>{{f9}}</p>
        </li>{{[/L1]}}
        {{[L1]}}<li>
          <span class="when">{{f10}}</span>
          <h3>{{f11}}</h3>
          <p>{{f12}}</p>
        </li>{{[/L1]}}`
const STEPS_END = '        </li>{{[/L1]}}\n      </ol>'
const STEPS_BUTTON = '\n      <div class="cta-row rise"><a class="btn btn-primary" href="#book">{{f19}}</a></div>'

const TAIL_FORM_START = '  /* ---------- Hero capture form ----------'
const TAIL_FORM_END = "  var FALLBACK = heroForm.getAttribute('data-fallback') || '';\n\n"

// ---------------------------------------------------------------- contact page

const CONTACT_BOOKING_END = '{{^phone}}{{f21}}{{/phone}} {{f22}}{{/preOpening}}</p>'
const CONTACT_BUTTON = '<p><a class="btn btn-primary" href="#book">{{f38}}</a></p>'

/** The edits, by page (content file slug). */
export const V150: Record<string, Op[]> = {
  home: [
    { kind: 'label', key: 'hero', from: 'Hero and waitlist form', to: 'Hero', what: 'hero section renamed "Hero" in the dashboard' },
    {
      kind: 'template', key: 'hero', from: '__HERO_FORM__', to: '', what: 'the "Founding patients waitlist" form is gone from the hero',
      dropFields: ['f11', 'f12', 'f13', 'f14', 'f15', 'f16'],
    },
    {
      kind: 'template', key: 'hero', from: HERO_TRUST_END, to: HERO_TRUST_END.replace('\n        </ul>', `\n        </ul>${HERO_BUTTON}`), what: 'a "Book now" button in the hero, where the form was',
      addFields: [{ id: 'f17', label: 'Button words', type: 'text', value: 'Book now' }],
    },
    { kind: 'field', key: 'welcome', id: 'f23', from: '#waitlist', to: '#book', what: '"Meet Dr Meg" link now opens the booking portal' },
    { kind: 'field', key: 'welcome', id: 'f24', from: 'Join the waitlist to meet her', to: 'Book an appointment with Dr Meg', what: '"Join the waitlist to meet her" now reads "Book an appointment with Dr Meg"' },
    {
      kind: 'template', key: 'opening', from: STEPS_1_2, to: '', what: 'timeline steps "Join the waitlist" and "Choose your time" are gone',
      dropFields: ['f7', 'f8', 'f9', 'f10', 'f11', 'f12'],
    },
    {
      kind: 'template', key: 'opening', from: STEPS_END, to: `${STEPS_END}${STEPS_BUTTON}`, what: 'a "Book now" button under the opening timeline',
      addFields: [{ id: 'f19', label: 'Button words', type: 'text', value: 'Book now' }],
    },
    { kind: 'field', key: 'opening', id: 'f18', from: ', Warrnambool. We will confirm the date by email as soon as the fit-out is signed off.', to: ', Warrnambool.', what: '"We will confirm the date by email as soon as the fit-out is signed off." is gone (the date is confirmed and there is no waitlist email)' },
    { kind: 'dropSection', key: 's5', marker: 'Why join the <em>waitlist</em>?', what: 'the "Why join the waitlist?" section is gone' },
    { kind: 'field', key: 'contact', id: 'f7', from: 'A new practice in the middle of Warrnambool, taking names now. We would love to look after your family.', to: 'A new practice in the middle of Warrnambool. We would love to look after your family.', what: '"taking names now" is gone from the closing message' },
    { kind: 'field', key: 'contact', id: 'f8', from: '#waitlist', to: '#book', what: 'closing message button now opens the booking portal' },
    { kind: 'field', key: 'contact', id: 'f9', from: 'Join the waitlist', to: 'Book an appointment', what: 'closing message button "Join the waitlist" now reads "Book an appointment"' },
    { kind: 'tail', from: '__TAIL_FORM__', to: '', what: 'the waitlist form script is gone from the page' },
  ],
  contact: [
    { kind: 'field', key: 's1', id: 'f6', from: 'whether you are joining the waitlist, chasing a quote', to: 'whether you are booking a first appointment, chasing a quote', what: 'intro: "joining the waitlist" now reads "booking a first appointment"' },
    { kind: 'field', key: 's2', id: 'f13', from: 'Joining the waitlist', to: 'Booking an appointment', what: 'heading "Joining the waitlist" now reads "Booking an appointment"' },
    { kind: 'field', key: 's2', id: 'f15', from: 'We open in December 2026. To join the waitlist, or to ask anything before then,', to: 'We open on 16 December 2026. To ask anything before then,', what: '"We open in December 2026. To join the waitlist, or to ask anything before then," now reads "We open on 16 December 2026. To ask anything before then,"' },
    {
      kind: 'template', key: 's2', from: CONTACT_BOOKING_END, to: `${CONTACT_BOOKING_END}${CONTACT_BUTTON}`, what: 'a "Book now" button under "Booking an appointment"',
      addFields: [{ id: 'f38', label: 'Button words', type: 'text', value: 'Book now' }],
    },
    emergency('s2', 'f23'),
  ],
  about: [
    { kind: 'field', key: 's1', id: 'f5', from: 'Lava Street Dental opens in the middle of Warrnambool in December 2026 with one straightforward idea behind it', to: 'Lava Street Dental opens in the middle of Warrnambool on 16 December 2026 with one straightforward idea behind it', what: '"opens ... in December 2026" now reads "opens ... on 16 December 2026"' },
  ],
  'dentist-allansford': [emergency('s2', 'f22')],
  'dentist-port-fairy': [emergency('s2', 'f26')],
  'dentist-koroit': [
    { kind: 'field', key: 's2', id: 'f28', from: 'from opening in December 2026, we will hold two same-day emergency appointments each day. Call', to: 'from opening on 16 December 2026, we will hold two same-day emergency appointments each day. Call', what: '"from opening in December 2026" now reads "from opening on 16 December 2026"' },
    { kind: 'faq', from: 'from opening in December 2026, we will hold', to: 'from opening on 16 December 2026, we will hold', what: 'the same words in the page\'s FAQ structured data' },
  ],
  'dentist-warrnambool': [
    { kind: 'field', key: 's2', id: 'f12', from: 'From opening in December 2026, we will hold two same-day emergency appointments each day; ring first thing in the morning to secure one.', to: 'From opening on 16 December 2026, we will hold two same-day emergency appointments each day; ring first thing in the morning to secure one.', what: '"From opening in December 2026" now reads "From opening on 16 December 2026"' },
    { kind: 'field', key: 's2', id: 'f25', from: 'Yes. We open in December 2026. Join the waitlist and we will be in touch before the books open.', to: 'Yes. We open on 16 December 2026.', what: 'FAQ "Are you taking new patients?": "Yes. We open in December 2026. Join the waitlist and we will be in touch before the books open." now reads "Yes. We open on 16 December 2026."' },
  ],
  'services--general-dentistry': [emergency('s2', 'f7')],
  'services--general-dentistry--emergency-dental-care': [emergency('s1', 'f8'), emergency('s3', 'f20')],
  'privacy-policy': [
    { kind: 'field', key: 's2', id: 'f2', from: 'Lava Street Dental is a dental practice at {{addressLine}}, Australia, opening in December 2026. In this policy, “we”, “us” and “our” mean Lava Street Dental.', to: 'Lava Street Dental is a dental practice at {{addressLine}}, Australia, opening on 16 December 2026. In this policy, “we”, “us” and “our” mean Lava Street Dental.', what: '"opening in December 2026" now reads "opening on 16 December 2026"' },
  ],
}

/** Lines a later release changed again: also "already done" here, so the build log stays quiet about them. */
const LATER: Record<string, string> = {
  'privacy-policy/s2/f2': 'Lava Street Dental is a dental practice at {{addressLine}}, Australia. In this policy, “we”, “us” and “our” mean Lava Street Dental.',
}

/** Cuts from the first `start` to the end of the first `end` after it, or null when either is missing. */
function cut(text: string, start: string, end: string): string | null {
  const a = text.indexOf(start)
  if (a < 0) return null
  const b = text.indexOf(end, a)
  if (b < 0) return null
  return text.slice(0, a) + text.slice(b + end.length)
}

const plainWords = (v: string) => v.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** Applies one page's v1.5.0 edits to a page model in place. Returns what happened, for the build log. */
export function applyV150(slug: string, model: PageModel): Result {
  const r: Result = { done: [], already: [], skipped: [] }
  for (const op of V150[slug] ?? []) {
    if (op.kind === 'tail') {
      const next = op.from === '__TAIL_FORM__' ? cut(model.tail, TAIL_FORM_START, TAIL_FORM_END) : model.tail.includes(op.from) ? model.tail.replace(op.from, op.to) : null
      if (next !== null) { model.tail = next; r.done.push(op.what) } else if (!model.tail.includes('heroForm')) r.already.push(op.what)
      else r.skipped.push(`${op.what}: the page script has been changed, left as it is`)
      continue
    }
    if (op.kind === 'faq') {
      const f = model.faqSchema
      if (f && f.literal.includes(op.from) && f.source.includes(op.from)) {
        f.literal = f.literal.split(op.from).join(op.to)
        f.source = f.source.split(op.from).join(op.to)
        r.done.push(op.what)
      } else if (!f || f.literal.includes(op.to)) r.already.push(op.what)
      else r.skipped.push(`${op.what}: the FAQ has been changed, so its structured data is now built from the questions on the page`)
      continue
    }
    if (op.kind === 'dropSection') {
      const i = model.sections.findIndex((s) => s.key === op.key)
      if (i < 0) { r.already.push(op.what); continue }
      const s = model.sections[i]
      if (!s.fields.some((f) => f.value === op.marker)) { r.skipped.push(`${op.what}: its heading has been changed in the dashboard, so it was left in place`); continue }
      model.sections.splice(i, 1)
      model.order = model.order.flatMap((step) => {
        if (!step.startsWith('section:')) return [step]
        const n = Number(step.slice(8))
        if (n === i) return []
        return [`section:${n > i ? n - 1 : n}`]
      })
      r.done.push(op.what)
      continue
    }
    const s = model.sections.find((x) => x.key === op.key)
    // v1.6.0 took the opening timeline off the home page (src/sitekit/fixes/v160.ts)
    if (!s && slug === 'home' && op.key === 'opening') { r.already.push(op.what); continue }
    if (!s) { r.skipped.push(`${op.what}: section ${op.key} is not on the page`); continue }
    if (op.kind === 'label') {
      if (s.label === op.from) { s.label = op.to; r.done.push(op.what) } else r.already.push(op.what)
      continue
    }
    if (op.kind === 'field') {
      const f = s.fields.find((x) => x.id === op.id)
      if (f && f.value === op.from) { f.value = op.to; r.done.push(op.what) } else if (f && (f.value === op.to || f.value === LATER[`${slug}/${op.key}/${op.id}`])) r.already.push(op.what)
      else r.skipped.push(`${op.what}: changed in the dashboard, left as it is. It reads: ${f ? plainWords(f.value) || '(empty)' : '(missing)'}`)
      continue
    }
    // template
    let next: string | null
    if (op.from === '__HERO_FORM__') next = cut(s.template, HERO_FORM_START, HERO_FORM_END)
    else if (op.to && s.template.includes(op.to)) next = null
    else next = s.template.includes(op.from) ? s.template.replace(op.from, op.to) : null
    if (next === null) {
      const gone = op.from === '__HERO_FORM__' ? !s.template.includes('id="waitlist"') : (op.to ? s.template.includes(op.to) : !s.template.includes(op.from))
      if (gone) r.already.push(op.what)
      else r.skipped.push(`${op.what}: the layout of this section has been changed, left as it is`)
      continue
    }
    s.template = next
    if (op.dropFields) s.fields = s.fields.filter((f) => !op.dropFields!.includes(f.id))
    if (op.addFields) for (const f of op.addFields) if (!s.fields.some((x) => x.id === f.id)) s.fields.push({ ...f })
    r.done.push(op.what)
  }
  return r
}
