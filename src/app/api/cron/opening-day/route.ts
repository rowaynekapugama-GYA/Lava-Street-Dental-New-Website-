/**
 * The daily opening-day check (v1.5.0). Vercel Cron calls this once a day, just after midnight in Melbourne
 * (vercel.json). It works out which mode the website should be in today (src/lib/opening.ts, from Site
 * Settings) and compares it with the mode the live build was made in (src/generated/site-routes.json, written
 * by the build). Only when they differ does it press Publish website for the practice (the deploy hook), so on
 * 16 December 2026 the site turns open by itself and on every other day nothing happens.
 *
 * Protected: Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set in the project's
 * environment variables. Without CRON_SECRET the check refuses to run.
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import site from '@/generated/site-routes.json'
import { mergeSettings } from '@/lib/site'
import { openingState } from '@/lib/opening'
import { settingsFileFromGlobal } from '@/sitekit/sync'
import { json } from '@/dashboard/lib/routeAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Built = { preOpening: boolean; day: string; mode: string }
const mode = (pre: boolean) => (pre ? 'opening soon' : 'open')

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET || ''
  if (secret.length < 16) return json(503, { error: 'CRON_SECRET is not set in Vercel, so the opening-day check does not run.' })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return json(401, { error: 'Not allowed.' })

  const payload = await getPayload({ config })
  const g = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
  const now = openingState(mergeSettings(settingsFileFromGlobal(g as never)))
  const built = (site as { built?: Built }).built
  const record = async (note: string, published = false) => {
    await payload.updateGlobal({
      slug: 'site-status',
      depth: 0,
      overrideAccess: true,
      context: { skipTouch: true },
      data: {
        openingCheckAt: new Date().toISOString(),
        openingCheckNote: note,
        ...(published ? { lastPublishedAt: new Date().toISOString(), lastPublishBy: 'Opening day check (automatic)' } : {}),
      } as never,
    })
  }

  if (!built) {
    await record(`${now.today}: the live build has no opening record (built before v1.5.0); nothing done`)
    return json(200, { changed: false, today: now.today, should: mode(now.preOpening), built: null })
  }
  if (built.preOpening === now.preOpening) {
    await record(`${now.today}: the website is ${mode(now.preOpening)} as it should be; nothing to do`)
    return json(200, { changed: false, today: now.today, mode: mode(now.preOpening) })
  }

  const hook = process.env.PUBLISH_HOOK_URL
  if (!hook) {
    await record(`${now.today}: the website should now be ${mode(now.preOpening)}, but PUBLISH_HOOK_URL is not set. Press Publish website.`)
    return json(503, { error: 'PUBLISH_HOOK_URL is not set', today: now.today, should: mode(now.preOpening) })
  }
  const res = await fetch(hook, { method: 'POST' }).catch(() => null)
  if (!res || !res.ok) {
    await record(`${now.today}: the website should now be ${mode(now.preOpening)}, but the rebuild could not be started. Press Publish website.`)
    return json(502, { error: 'The deploy hook did not answer', today: now.today, should: mode(now.preOpening) })
  }
  await record(`${now.today}: the website was ${mode(built.preOpening)} and should now be ${mode(now.preOpening)} (${now.reason}); rebuild started`, true)
  return json(200, { changed: true, today: now.today, from: mode(built.preOpening), to: mode(now.preOpening) })
}
