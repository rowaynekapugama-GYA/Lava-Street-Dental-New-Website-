import Link from 'next/link'
import { payloadClient, requireUser } from '@/dashboard/lib/server'
import { PostEditor } from '@/dashboard/editors/PostEditor'
import { DEFAULT_AUTHOR } from '@/sitekit/collections/Posts'
import { postOptions } from '../postdata'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Write a new post' }

export default async function NewPost() {
  await requireUser()
  const payload = await payloadClient()
  const o = await postOptions(payload)
  return (
    <>
      <div className="pd-crumb"><Link href="/admin/posts">Blog Posts</Link> &rsaquo; New post</div>
      <div className="pd-head"><div className="grow"><h1>Write a new post</h1></div></div>
      <PostEditor isNew authors={o.authors} services={o.services} initial={{
        slug: '', title: '', status: 'draft', publishedAt: '', author: DEFAULT_AUTHOR, summary: '',
        image: '', imageMedia: null, imageAlt: '', body: '', related: [],
        seo: { title: '', description: '', ogImage: '', ogImageMedia: null, canonical: '', noindex: false },
      }} />
    </>
  )
}
