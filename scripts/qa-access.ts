/**
 * Who can do what in the dashboard (v1.5.0), checked from the code with no database and no sign-ins:
 * the Payload access rules for each collection and global, the guard on each dashboard screen, and the menu.
 *
 *   Editors (the practice) must be able to: write, edit, publish and delete blog posts; edit pages; use the
 *   Media Library; press Publish website; see Signups.
 *   Editors must not see: Users, or the GYA settings (Site Settings fields marked GYA, Redirects).
 *
 *   npm run qa:access
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Access, FieldAccess } from 'payload'
import { Posts } from '../src/sitekit/collections/Posts'
import { Pages } from '../src/sitekit/collections/Pages'
import { Media } from '../src/sitekit/collections/Media'
import { Signups } from '../src/sitekit/collections/Signups'
import { Users } from '../src/sitekit/collections/Users'
import { Redirects } from '../src/sitekit/collections/Redirects'
import { SiteSettings } from '../src/sitekit/globals/SiteSettings'

let bad = 0
const ok = (cond: boolean, what: string) => { if (!cond) { bad++; console.log(`  x ${what}`) } }
const users = { admin: { id: 1, role: 'admin' }, editor: { id: 2, role: 'editor' }, nobody: null }
type Who = keyof typeof users
const allowed = async (fn: Access | FieldAccess | undefined, who: Who) => {
  if (!fn) return false
  const r = await (fn as (a: unknown) => unknown)({ req: { user: users[who] }, id: undefined, data: {}, siblingData: {}, doc: {} })
  return r === true || (typeof r === 'object' && r !== null)
}

async function main() {
  console.log('Editors (the practice)')
  for (const op of ['create', 'read', 'update', 'delete'] as const) ok(await allowed(Posts.access?.[op], 'editor'), `Blog Posts: editors cannot ${op}`)
  ok(!(await allowed(Posts.access?.read, 'nobody')), 'Blog Posts: drafts must not be readable without signing in')
  ok(await allowed(Pages.access?.update, 'editor') && await allowed(Pages.access?.read, 'editor'), 'Pages: editors cannot read or update')
  for (const op of ['create', 'update', 'delete'] as const) ok(await allowed(Media.access?.[op], 'editor'), `Media: editors cannot ${op}`)
  ok(await allowed(Signups.access?.read, 'editor') && await allowed(Signups.access?.update, 'editor'), 'Signups: editors cannot see or follow up')
  ok(!(await allowed(Users.access?.create, 'editor')) && !(await allowed(Users.access?.delete, 'editor')), 'Users: editors must not add or remove users')
  ok(!(await allowed(Users.access?.admin as Access, 'editor')), 'Users: editors must not open Payload\'s own screens at /cms')
  ok(!(await allowed(Redirects.access?.create, 'editor')), 'Redirects: GYA only')
  const gya = ['siteUrl', 'preOpening', 'openingDay', 'openingMode', 'onlineBooking', 'emailActive', 'formRecipients', 'tracking', 'features']
  for (const name of gya) {
    const f = SiteSettings.fields.find((x) => 'name' in x && x.name === name) as { access?: { read?: FieldAccess; update?: FieldAccess } } | undefined
    ok(!!f && !(await allowed(f.access?.read, 'editor')) && !(await allowed(f.access?.update, 'editor')), `Site Settings > ${name}: should be GYA only`)
    ok(!!f && await allowed(f.access?.update, 'admin'), `Site Settings > ${name}: GYA should be able to change it`)
  }

  // the dashboard screens and the Publish website button
  const app = path.join('src', 'app', '(dashboard)', 'admin', '(app)')
  const guard = (rel: string) => {
    const src = fs.readFileSync(path.join(app, rel), 'utf8')
    return /requireAdmin\(\)/.test(src) ? 'admin' : /requireUser\(/.test(src) ? 'user' : 'none'
  }
  for (const rel of ['posts/page.tsx', 'posts/new/page.tsx', 'posts/[id]/page.tsx', 'pages/page.tsx', 'pages/[id]/page.tsx', 'media/page.tsx', 'waitlist/page.tsx', 'settings/page.tsx']) ok(guard(rel) === 'user', `${rel}: should be open to editors (signed in)`)
  for (const rel of ['users/page.tsx', 'redirects/page.tsx']) ok(guard(rel) === 'admin', `${rel}: should be GYA only`)
  const publish = fs.readFileSync(path.join('src', 'app', 'api', 'publish-site', 'route.ts'), 'utf8')
  ok(/if \(!user\)/.test(publish) && !/role/.test(publish), 'Publish website: any signed-in user should be able to press it')
  const shell = fs.readFileSync(path.join('src', 'dashboard', 'ui', 'Shell.tsx'), 'utf8')
  ok(/label: 'Users', icon: 'users', adminOnly: true/.test(shell), 'Menu: Users should be GYA only')
  ok(/label: 'Signups'/.test(shell) && /label: 'Blog Posts'/.test(shell), 'Menu: Signups and Blog Posts should be there')
  const form = fs.readFileSync(path.join('src', 'dashboard', 'editors', 'SettingsForm.tsx'), 'utf8')
  ok(/\{isAdmin \? \(\s*<div className="tabs"/.test(form), 'Site Settings: the GYA tab should only show for GYA')

  console.log(bad ? `qa:access: ${bad} problem(s)` : 'qa:access: editors can write, publish and delete blog posts, edit pages, use Media, publish the website and see Signups; Users and the GYA settings are GYA only.')
  process.exit(bad ? 1 : 0)
}
void main()
