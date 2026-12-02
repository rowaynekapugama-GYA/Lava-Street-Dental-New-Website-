import type { CollectionConfig } from 'payload'
import { adminOrEditor } from '../access'
import { touchSite } from '../hooks/touchSite'
import { cleanPostBody, imagesWithoutAlt } from '../sanitize'

/** "Caring for your teeth after a filling" -> "caring-for-your-teeth-after-a-filling" */
export const slugify = (s: string) =>
  String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

export const DEFAULT_AUTHOR = 'Lava Street Dental'

/**
 * Blog Posts (v1.5.0). Written by the practice (Editors) and GYA in the dashboard at /admin/posts. Only
 * Published posts go on the website, at /blog/<web address>/, the next time someone presses Publish website.
 * The public site never reads this collection directly: the build does (scripts/pull-content.ts), so reading is
 * for signed-in staff only.
 */
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Blog Post', plural: 'Blog Posts' },
  access: { read: adminOrEditor, create: adminOrEditor, update: adminOrEditor, delete: adminOrEditor },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'publishedAt'],
    group: 'Website',
    description: 'Written in the dashboard (Blog Posts). Only Published posts go on the website, after Publish website.',
  },
  hooks: {
    beforeValidate: [({ data }) => {
      if (data && !String(data.slug || '').trim() && data.title) data.slug = slugify(String(data.title))
      if (data && data.slug) data.slug = slugify(String(data.slug))
      return data
    }],
    afterChange: [touchSite],
    afterDelete: [touchSite],
  },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Title' },
    {
      name: 'slug', type: 'text', required: true, unique: true, index: true, label: 'Web address',
      admin: { description: 'Filled in from the title. Lower case words joined by hyphens: /blog/<this>/' },
    },
    {
      name: 'status', type: 'select', required: true, defaultValue: 'draft', label: 'Status',
      options: [{ label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }],
    },
    { name: 'publishedAt', type: 'date', label: 'Publish date', admin: { date: { pickerAppearance: 'dayOnly' } } },
    {
      name: 'author', type: 'text', label: 'Author', defaultValue: DEFAULT_AUTHOR,
      admin: { description: 'Lava Street Dental, or a member of the team as the Meet the Team pages name them.' },
    },
    { name: 'featuredImage', type: 'upload', relationTo: 'media', label: 'Featured image' },
    {
      name: 'featuredAlt', type: 'text', label: 'Featured image description',
      validate: (v: unknown, { siblingData }: { siblingData?: { featuredImage?: unknown } }) =>
        !siblingData?.featuredImage || String(v ?? '').trim().length > 0 || 'Describe the featured image for people who cannot see it.',
    },
    { name: 'summary', type: 'textarea', label: 'Summary', admin: { description: 'One or two sentences for the blog page.' } },
    {
      name: 'body', type: 'textarea', maxLength: 400000, label: 'Post',
      hooks: { beforeChange: [({ value }) => (typeof value === 'string' ? cleanPostBody(value) : value)] },
      validate: (v: unknown) => imagesWithoutAlt(String(v ?? '')) === 0 || 'Every photo in the post needs a description.',
    },
    {
      name: 'relatedServices', type: 'json', label: 'Related services',
      admin: { description: 'Up to two service pages, by their page key (for example services--dental-implants).' },
      validate: (v: unknown) => v == null || (Array.isArray(v) && v.length <= 2 && v.every((x) => typeof x === 'string')) || 'Choose up to two services.',
    },
    { name: 'metaTitle', type: 'text', label: 'SEO title' },
    { name: 'metaDescription', type: 'textarea', label: 'SEO description' },
    { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'Share image' },
  ],
}
