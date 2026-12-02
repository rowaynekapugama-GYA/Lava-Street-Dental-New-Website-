'use client'
/** The Pages list, as the Precision Dental reference: a search box, then each group of pages with Edit and View. */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { Icon } from '../ui/icons'
import { BRAND } from '../brand'
import { api } from '../lib/client'
import { useToast } from '../ui/Toast'

export type PageRow = { id: number | string; label: string; url: string; group: string; noindex: boolean; updatedAt: string }

const GROUP_ORDER = ['Main pages', 'Team', 'General dentistry', 'Dental implants', 'Restorative dentistry', 'Cosmetic dentistry',
  'Laser and digital dentistry', 'Areas we serve', 'Legal and other pages', 'Other']

const day = (d: string) => new Date(d).toLocaleDateString('en-AU', { timeZone: BRAND.timeZone, day: '2-digit', month: '2-digit', year: 'numeric' })

export function PagesList({ rows }: { rows: PageRow[] }) {
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const m = new Map<string, PageRow[]>()
    for (const r of rows) {
      if (q && !`${r.label} ${r.url}`.toLowerCase().includes(q.toLowerCase())) continue
      const g = r.group || 'Other'
      m.set(g, [...(m.get(g) || []), r])
    }
    return [...m.entries()].sort((a, b) => GROUP_ORDER.indexOf(a[0]) - GROUP_ORDER.indexOf(b[0]))
  }, [rows, q])
  return (
    <>
      <input className="input find" placeholder="Find a page" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a page" />
      {groups.map(([g, list]) => (
        <section key={g} className="page-group" aria-label={g}>
          <h2 className="group-h">{g} ({list.length})</h2>
          <div className="page-rows">
            {list.map((r) => (
              <div className="page-row" key={String(r.id)}>
                <span className="nm"><Link href={`/admin/pages/${r.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{r.label}</Link>
                  {r.noindex ? <span className="chip warn" style={{ marginLeft: 8 }}>Hidden from Google</span> : null}</span>
                <span className="url">{r.url || 'Shown for addresses that do not exist'}</span>
                <span className="upd">Updated {day(r.updatedAt)}</span>
                <Link className="btn small" href={`/admin/pages/${r.id}`}>Edit</Link>
                {r.url ? <a className="view" href={r.url} target="_blank" rel="noopener">{Icon.external()} View</a> : <span />}
              </div>
            ))}
          </div>
        </section>
      ))}
      {!groups.length ? <p className="empty">No pages match.</p> : null}
    </>
  )
}

// ---------------------------------------------------------------- Blog Posts (v1.5.0)

export type PostRow = { id: number | string; title: string; slug: string; status: string; published: string; author: string; updatedAt: string }

/** The Blog Posts list: All, Published and Drafts, a search, and Edit, Publish or Unpublish, and Delete. */
export function PostsList({ rows: initial }: { rows: PostRow[] }) {
  const toast = useToast()
  const [rows, setRows] = useState(initial)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | 'published' | 'draft'>('all')
  const shown = rows.filter((r) => (status === 'all' || r.status === status) && (!q || `${r.title} ${r.slug} ${r.author}`.toLowerCase().includes(q.toLowerCase())))
  async function setLive(r: PostRow, live: boolean) {
    try {
      await api(`/api/posts/${r.id}?depth=0`, { method: 'PATCH', body: { status: live ? 'published' : 'draft', ...(live && !r.published ? { publishedAt: new Date().toISOString() } : {}) } })
      setRows((x) => x.map((y) => (y.id === r.id ? { ...y, status: live ? 'published' : 'draft', published: y.published || (live ? new Date().toISOString() : '') } : y)))
      toast(live ? 'Set to published. Publish website to make it live.' : 'Now a draft. Publish website to take it off the website.', 'good')
    } catch (e) { toast((e as Error).message, 'bad') }
  }
  async function remove(r: PostRow) {
    if (!window.confirm(`Delete "${r.title}"? This cannot be undone.`)) return
    try {
      await api(`/api/posts/${r.id}`, { method: 'DELETE' })
      setRows((x) => x.filter((y) => y.id !== r.id))
      toast(r.status === 'published' ? 'Post deleted. Publish website to take it off the website.' : 'Post deleted.', 'good')
    } catch (e) { toast((e as Error).message, 'bad') }
  }
  if (!rows.length) {
    return <div className="panel"><p className="empty">No posts yet. Press Write a new post to start one. The Blog link appears on the website with the first published post.</p></div>
  }
  return (
    <>
      <div className="actions" style={{ marginBottom: 12 }}>
        <div className="tabs" role="tablist" style={{ margin: 0, border: 0 }}>
          {(['all', 'published', 'draft'] as const).map((s) => (
            <button key={s} role="tab" aria-selected={status === s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
              {s === 'all' ? 'All' : s === 'published' ? 'Published' : 'Drafts'} ({s === 'all' ? rows.length : rows.filter((r) => r.status === s).length})
            </button>
          ))}
        </div>
        <span style={{ flex: 1 }} />
        <input className="input search" style={{ maxWidth: 260 }} placeholder="Search posts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search posts" />
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Title</th><th>Author</th><th>Date</th><th>Status</th><th /></tr></thead>
          <tbody>
            {!shown.length ? <tr><td colSpan={5} className="empty">No posts match.</td></tr> : null}
            {shown.map((r) => (
              <tr key={String(r.id)}>
                <td><Link className="t-title" href={`/admin/posts/${r.id}`}>{r.title}</Link><div className="help">/blog/{r.slug}/</div></td>
                <td>{r.author}</td>
                <td>{r.published ? day(r.published) : '-'}</td>
                <td>{r.status === 'published' ? <span className="chip good">Published</span> : <span className="chip grey">Draft</span>}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Link className="btn small" href={`/admin/posts/${r.id}`}>Edit</Link>{' '}
                  {r.status === 'published'
                    ? <button className="btn small ghost" onClick={() => setLive(r, false)}>Unpublish</button>
                    : <button className="btn small ghost" onClick={() => setLive(r, true)}>Publish</button>}{' '}
                  <button className="btn small ghost" aria-label={`Delete ${r.title}`} onClick={() => remove(r)}>{Icon.trash()}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
