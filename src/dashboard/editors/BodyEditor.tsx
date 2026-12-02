'use client'
/**
 * The blog post body (v1.5.0, after the GYA standard dashboard): headings (H2) and subheadings (H3),
 * paragraphs, bold, italic, links, bulleted and numbered lists, and photos from the Media Library, each with a
 * description. The server cleans what is saved again (src/sitekit/sanitize.ts).
 */
import React, { useEffect, useState } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { Placeholder } from '@tiptap/extensions'
import { MediaPicker } from '../ui/MediaPicker'
import { mediaSrc } from '../lib/client'

/** Photos keep their size, so the website can reserve the space before they load. */
const SizedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: { default: null },
      height: { default: null },
    }
  },
})

/** What the editor produces, tidied into plain article markup. */
export function editorHtmlToBody(html: string): string {
  let out = html
    .replace(/<li><p>([\s\S]*?)<\/p><\/li>/g, '<li>$1</li>')
    .replace(/<a ([^>]*?)>/g, (_m, attrs: string) => {
      const href = /href="([^"]*)"/.exec(attrs)?.[1] ?? ''
      return `<a href="${href}">`
    })
    .replace(/<p><\/p>/g, '')
    .replace(/<p>(<br>)+<\/p>/g, '')
    .replace(/<img ([^>]*?)>/g, (_m, attrs: string) => {
      const get = (n: string) => new RegExp(`\\b${n}="([^"]*)"`).exec(attrs)?.[1] ?? ''
      const w = get('width')
      const h = get('height')
      return `<img src="${get('src')}" alt="${get('alt')}"${/^\d+$/.test(w) ? ` width="${w}"` : ''}${/^\d+$/.test(h) ? ` height="${h}"` : ''} loading="lazy">`
    })
  out = out.replace(/<\/(p|h2|h3|ul|ol)>(?=<(p|h2|h3|ul|ol|img))/g, '</$1>\n')
  out = out.replace(/(<img [^>]*>)(?=<)/g, '$1\n')
  return out
}

function Bar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const b = (label: string, on: boolean, run: () => void, title?: string) => (
    <button type="button" className={on ? 'on' : ''} title={title || label} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={run}>{label}</button>
  )
  return (
    <div className="tt-bar" role="toolbar" aria-label="Formatting">
      {b('Paragraph', editor.isActive('paragraph'), () => editor.chain().focus().setParagraph().run())}
      {b('Heading', editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), 'Heading for a main part of the post (H2)')}
      {b('Subheading', editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), 'Subheading inside a part (H3)')}
      <span className="sep" />
      {b('B', editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), 'Bold')}
      {b('I', editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), 'Italic')}
      {b('Link', editor.isActive('link'), () => {
        const prev = editor.getAttributes('link').href as string | undefined
        const url = window.prompt('Link address. A page on this website starts with /, for example /contact/', prev || '')
        if (url === null) return
        if (!url.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run()
        else editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
      })}
      <span className="sep" />
      {b('Bullet list', editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run())}
      {b('Numbered list', editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run())}
      <span className="sep" />
      {b('Photo', false, onImage, 'Add a photo from the Media Library')}
      <span className="sep" />
      {b('Undo', false, () => editor.chain().focus().undo().run())}
      {b('Redo', false, () => editor.chain().focus().redo().run())}
    </div>
  )
}

export function BodyEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [picking, setPicking] = useState(false)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] }, codeBlock: false, code: false, horizontalRule: false, strike: false, underline: false, blockquote: false,
        link: { openOnClick: false, autolink: true, HTMLAttributes: { target: null, rel: null, class: null } },
      }),
      SizedImage.configure({ inline: false }),
      Placeholder.configure({ placeholder: 'Start writing the post...' }),
    ],
    content: value || '',
    onUpdate: ({ editor: e }) => onChange(editorHtmlToBody(e.getHTML())),
  })
  useEffect(() => () => editor?.destroy(), [editor])
  if (!editor) return <div className="tt"><div className="ProseMirror">Loading the editor...</div></div>
  return (
    <div className="tt">
      <Bar editor={editor} onImage={() => setPicking(true)} />
      <EditorContent editor={editor} />
      {picking ? (
        <MediaPicker title="Add a photo to the post" onClose={() => setPicking(false)} onPick={(d) => {
          setPicking(false)
          let alt = String(d.alt || '').trim()
          // every photo needs a description; the Media Library's is offered and can be changed
          const typed = window.prompt('Describe the photo for someone who cannot see it (required)', alt)
          if (typed === null) return
          alt = typed.trim()
          if (!alt) { window.alert('The photo was not added: it needs a description.'); return }
          editor.chain().focus().insertContent([{ type: 'image', attrs: { src: mediaSrc(d), alt, width: d.width ?? null, height: d.height ?? null } }, { type: 'paragraph' }]).run()
        }} />
      ) : null}
    </div>
  )
}
