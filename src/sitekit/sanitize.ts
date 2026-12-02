/**
 * What a blog post body may contain (v1.5.0): plain article markup and nothing that runs.
 * Headings (H2, H3), paragraphs, bold, italic, links, bulleted and numbered lists, and photos with a description.
 */
import sanitizeHtml from 'sanitize-html'

export function cleanPostBody(html: string): string {
  const out = sanitizeHtml(html, {
    allowedTags: ['h2', 'h3', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'br', 'img'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    allowProtocolRelative: false,
    // a photo needs an address
    exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
    transformTags: {
      // H4 and lower become subheadings; links to other websites open in a new tab
      h4: 'h3', h5: 'h3', h6: 'h3', b: 'strong', i: 'em',
      a: (tagName, attribs) => {
        const href = attribs.href || ''
        const out: Record<string, string> = { href }
        if (/^https?:\/\//i.test(href)) Object.assign(out, { target: '_blank', rel: 'noopener' })
        return { tagName, attribs: out }
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: {
          src: attribs.src || '',
          alt: attribs.alt || '',
          ...(/^\d+$/.test(attribs.width || '') ? { width: attribs.width } : {}),
          ...(/^\d+$/.test(attribs.height || '') ? { height: attribs.height } : {}),
          loading: 'lazy',
        },
      }),
    },
  })
  return out.replace(/\s*\/>/g, '>')
}

/** Photos in a post body that have no description (alt text). */
export const imagesWithoutAlt = (html: string) => (html.match(/<img\b[^>]*>/g) ?? []).filter((t) => !/\balt="[^"]+"/.test(t)).length
