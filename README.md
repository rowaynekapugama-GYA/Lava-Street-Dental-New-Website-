# Lava Street Dental website

Live site: https://lavastreetdental.com.au. Repository:
`rowaynekapugama-GYA/Lava-Street-Dental-New-Website-`. Version 1.5.1 (see CHANGELOG.md).

Since v1.3.0 the site has the **GYA website dashboard** at `/admin`, where Dr Meg and the front
desk change wording and photos, fill in practice details, write blog posts, follow up contact enquiries
(Signups) and look after SEO.
Setting it up, the environment variables and the rollout are in **README-CMS.md**. How the practice
uses it is in **docs/HOW-TO-UPDATE.md**.

The public pages are still plain static HTML, written at deploy time. They never read the database
while someone visits, so the website cannot break because of the dashboard.

## Structure

```
content/              the website, as the dashboard edits it (written by the build from the database)
  pages/*.json        37 pages: each section's approved markup with {{fN}} placeholders, and the values
  chrome.json         the footer words shared by every page
  site-settings.json  practice details changed in the dashboard (on top of site.config.mjs)
  redirects.json      old addresses -> new ones
  seo.json            site-wide SEO switches
  posts.json          published blog posts (v1.5.0; [] until the first post)
site.config.mjs       the practice details the site was approved with (the defaults)
public/assets/        CSS, JS, photos, icons (committed). The pages are written into public/ by the build.
src/lib/              the content model and the static build (staticSite.ts is the v1.2.2 build as a module)
src/dashboard/        the dashboard screens, editors, styles (Lava Street Dental tokens at the top of dashboard.css)
src/sitekit/          Payload collections and globals, import and sync
src/app/              Next.js: /admin (dashboard), /cms (Payload, GYA only), /api (forms, dashboard)
src/forms/            the enquiry email (SMTP2GO), as in v1.2.2, plus keeping each sign-up (the waitlist route still answers, unused)
src/lib/opening.ts    opening day: which mode is in force today (v1.5.0)
src/lib/blog.ts       the blog pages (v1.5.0)
src/app/api/cron/     the daily opening-day check (v1.5.0, Vercel Cron in vercel.json)
src/proxy.ts          serves the static pages with clean URLs, redirects and the site's own 404
scripts/              build, render, pull, seed and the QA checks
tools/v122/           the approved v1.2.2 templates and build, kept for the parity check
tools/extract-static-site/  the one-off extractor that turned tools/v122 into content/
```

## Build and deploy

Vercel builds it as a Next.js project (`vercel.json`): install `npm ci`, build `npm run build`,
output `.next`. No other project settings are needed. `npm run build` (scripts/build.mjs):

1. with `DATABASE_URL`: migrate the database, load the website into it the first time, fill in anything
   a release adds to Site Settings while that field is still blank (`scripts/content-fixes.ts`), and pull
   what the dashboard holds into `content/`. If the database cannot be reached, this step is skipped and
   the files in the repository are used.
2. `scripts/render-site.ts`: write every page, `sitemap.xml` and `robots.txt` into `public/`, and run
   the v1.2.2 checks (tokens, structured data, canonical tags, image sizes, links). Problems that would
   break the site stop the build; things the practice can cause by typing are reported as warnings.
3. `next build`.

Locally: `npm ci`, then `npm run build` and `npm start`. Without `DATABASE_URL` the site builds from
the files; the dashboard needs a database (README-CMS.md).

## Practice details and opening day

Practice details (phone, email, address, hours, social links) are edited in the
dashboard under Site Settings, and fill in everywhere: the header phone, every call button, the
footer, the contact page and the Dentist structured data. An empty value hides
everything that depends on it. `site.config.mjs` keeps the approved defaults.

### Opening day (v1.5.0)

**The practice opened on Wednesday 16 December 2026.** Since v1.6.0 the countdown and every opening-soon line are
off the pages and `preOpening` is off. The rest of this section is how the switch works, for reference.

The practice opens on **Wednesday 16 December 2026**. Pages hold two sets of wording where it matters:
opening soon (`{{#preOpening}}`) and open (`{{^preOpening}}`). Which one shows is worked out at build time
(`src/lib/opening.ts`) from Site Settings > GYA tab > **Opening mode**:

| Opening mode | Opening day | The site shows |
|---|---|---|
| Automatic, by the opening day (default) | 2026-12-16 | opening soon until 15 Dec, open from 16 Dec, counted in Melbourne time |
| Automatic | empty | the old switch "Opening soon, when there is no opening day" (as before v1.5.0) |
| Opening soon (set by hand) | any | opening soon, whatever the date |
| Open (set by hand) | any | open, whatever the date |

- Field names: `openingDay` (the date, `YYYY-MM-DD`) and `openingMode` (`auto`, `soon`, `open`). The words
  shown on the site stay in `openingDate` ("16 December 2026"), which the pages already use as `{{openingDate}}`;
  the date has its own field so the words and the switch never get mixed up. Keep the two in step.
- Defaults in `site.config.mjs`. The build fills the opening day into the dashboard while it is blank, and
  changes the words from "December 2026" to "16 December 2026" while they still say that.
- The dashboard's Opening mode panel says which mode is in force and why.
- **The daily check** (`vercel.json` crons, `/api/cron/opening-day`, 13:05 UTC = 00:05 in Melbourne in
  summer). It compares the mode the live build was made in (`src/generated/site-routes.json`, `built`) with
  the mode Site Settings gives today, and only when they differ it calls the deploy hook (Publish website).
  So on 16 December the site turns open by itself, and on every other day nothing happens. It needs
  `CRON_SECRET` (any random string of 32 or more characters) in Vercel, Production; Vercel sends it as
  `Authorization: Bearer ...`, and without it the route refuses to run. It also needs `PUBLISH_HOOK_URL`
  (already set for Publish website). The last result is kept in Site Status (`openingCheckNote`).
- **Without the cron**, one manual step does the same: on the morning of 16 December, press **Publish
  website** in the dashboard (any build on or after that day is built open).
- What changes on the day: the opening-soon sentences on 10 pages switch to their open wording (listed in
  the v1.5.0 report and checked by `npm run qa:switches`). The home page hero line, the opening timeline
  and the privacy policy's opening and waitlist lines were not behind the switch; v1.6.0 fixed them.

## Online booking buttons (`onlineBooking`)

Added in v1.4.0. The booking portal is Principle: `https://app.principle.dental/portal/booking/Lp8f7z5YyIlPS9W1TYPQ`
(from Dr Meg, 23 Nov 2026). It is linked, never embedded.

- **The link:** Site Settings > Practice details > Booking link (default `bookingUrl` in `site.config.mjs`).
  The build fills it into the dashboard once while that field is blank (`scripts/content-fixes.ts`); a
  different link typed in the dashboard is kept.
- **The switch:** Site Settings > GYA > Opening mode > **Online booking buttons** (default `onlineBooking`
  in `site.config.mjs`, shipped **on**). It is separate from Opening soon mode.

Since v1.5.0 there is no waitlist, so the buttons never go to it:

| Online booking | Booking buttons |
|---|---|
| on, with a link | open the portal in a new tab (`target="_blank" rel="noopener"`): "Book now" in the header and mobile menu, each page's own wording in the page ("Book an appointment", "Book with Dr Meg" ...) |
| off, or no link | the same buttons go to the contact page |

The rule is applied when the pages are written (`bookingButtons` in `src/lib/staticSite.ts`), so it works on
whatever wording the dashboard holds. It covers every button built with the old opening-soon pattern, and
any link whose address is `#book` (v1.5.0: the new Book now buttons; in the page editor, "Book online" in
the list of places a link can go) or an old `#waitlist`. Each portal link carries `data-book`, which
`site.js` reports as the `book_online` event. The emergency page has no booking button in the page and
says emergency appointments cannot be booked online. The contact form is unchanged.

To turn the buttons off: untick Online booking buttons, Save, Publish website. The v1.5.0 build switched it on
once in the dashboard (it was the agreed default); it never switches it on again.

## The practice email address (`emailActive`)

Added in v1.4.0 because info@lavastreetdental.com.au was not receiving mail (the domain and Microsoft 365
were being moved away from GoDaddy). Site Settings > GYA > Opening mode > **Email address is working**
(default `emailActive` in `site.config.mjs`, shipped **off** in v1.4.0 and **on** from v1.5.1: on 7 Dec 2026 Dr Meg
asked for info@lavastreetdental.com.au to be the contact address. The v1.5.1 build switched it on once in the
dashboard; switched off there again, it stays off).

**Off:**
- The address and its mailto links are hidden on every page, by the same rule as an empty phone number:
  the footer line, the contact page's Email row and the `email` in the Dentist structured data go.
- Wording written around the address falls back (`emailOffFallbacks` in `src/lib/staticSite.ts`):
  the privacy contact keeps Phone and Post; the contact page's feedback line reads "Speak to Jaimee
  Griffiths and we will look into it."; "get in touch at" on Our Support Team shows the phone number; the
  forms' error hint reads "You can also call 03 5208 9006."
- Form emails (`src/forms/mail.ts`): practice notifications go to meg@lavastreetdental.com.au and
  rowayne@gyaclients.com, never to the switched-off address, **whatever `FORM_TO` or Site Settings > Form
  recipients say**. The CC is unchanged (brett@generateyouraudience.com, or `FORM_CC`). The patient's
  confirmation has meg@lavastreetdental.com.au as its Reply-To.
- In the page editor, the few paragraphs that hold the address cannot be clicked into while it is off,
  so saving a page cannot drop the address from them. The build warns if a page still shows the address
  because someone typed it into a paragraph.

**On:** everything shows and sends exactly as before v1.4.0, with no page edits. The address is the first
recipient again (`FORM_TO`, then Form recipients, then info@ and rowayne@) and the Reply-To.

To switch it on when Dr Meg confirms the inbox works: tick Email address is working, Save, send a test
enquiry (form emails follow the switch as soon as it is saved), then Publish website for the pages.

## Team photos (headshots)

Since v1.5.1 the team photos Dr Meg sent on 7 Dec 2026 ("Photos for website") are on the site: Dr Meg
(`assets/images/team/dr-meg-takiguchi.webp`: home page, Meet the Team, her own page), Jaimee and Dilla
(`team/jaimee-griffiths-photo.webp`, `team/dilla-shauqy-photo.webp`: Our Support Team). They are cropped to 4:5
from the originals, nothing else is changed, and their location and camera data is removed. The build put them
in the dashboard only where the old photo or the initials placeholder still showed, and added each one to the
Media Library with its description. The earlier files stay in the repository, unused.

**Jaimee and Dilla are not dentists, so their photos go on the website only when Dr Meg sends them for the
website** (as she did on 7 Dec 2026). No stock or stand-in photos. To change a photo later, with no release:

1. Prepare the photo: portrait, 4:5 (for example 800 x 1000 or 1200 x 1500 pixels), JPG or PNG, face
   in the upper middle. Any shape works, since the frame crops to 4:5, but 4:5 avoids surprises.
2. Dashboard > Pages > **Our Support Team** (or the page the person is on). Click the photo, Upload, and
   choose the file. Or, for a photo used on several pages (Dr Meg's), Media Library > the photo > Upload a
   replacement, which changes it everywhere.
3. Photo description: `Jaimee Griffiths, Practice Manager at Lava Street Dental`,
   `Dilla Shauqy, Senior Dental Assistant at Lava Street Dental` or
   `Dr Meg Takiguchi, principal dentist at Lava Street Dental, Warrnambool` (already filled in; keep them).
4. Focal point: click the face, so it stays in view in the 4:5 frame.
5. Save changes, then Publish website.

The striped "IMAGE: Support team portrait" box on Meet the Team is hidden (v1.4.0); it needs a release to
become a photo.

## If the domain or its DNS moves (GoDaddy, Microsoft 365)

The website and the form emails depend on DNS records in the lavastreetdental.com.au zone. If the
nameservers change or the zone is rebuilt somewhere else, copy these across first, with the exact
values from the current zone (GoDaddy > DNS) or the services named. No secret values are involved.

| What | Type | Host | Points to | Breaks without it |
|---|---|---|---|---|
| Website | A | `@` (lavastreetdental.com.au) | the Vercel address shown in Vercel > lava-street-dental-new-website > Settings > Domains | the whole website |
| Website | CNAME | `www` | the Vercel target shown on the same screen | www.lavastreetdental.com.au |
| Form emails (SMTP2GO sender domain) | CNAME x 3 | the three hosts shown in SMTP2GO > Sending > Verified Senders > lavastreetdental.com.au (one `em...`, one `s...._domainkey`, one `link`) | the three smtp2go.net targets shown there | waitlist and enquiry emails (they are sent from hello@lavastreetdental.com.au) |
| Google Search Console, if the domain was verified by DNS | TXT | `@` | the `google-site-verification=...` value in the current zone | Search Console access (the site itself keeps working) |

Microsoft 365 adds its own records (MX, autodiscover, an SPF TXT). They sit alongside the ones above
and must not replace them. Moving only the registration (same nameservers and zone) changes nothing.
After any change: `bash lava-street-dental-v1.4.0.sh check`, and a test enquiry from the contact page.

## Search engines: demo address vs live domain

Only the live domain may appear in Google. The switch is one setting: **Site Settings > Website address**
(GYA tab), `https://lavastreetdental.com.au` (default in `site.config.mjs` as `siteUrl`). Requests on that
host and its `www` form get the normal pages. **Every other address** (lava-street-dental.vercel.app, the
`*-new-website.vercel.app` address, every Vercel preview) gets:

- `<meta name="robots" content="noindex, nofollow">` at the top of every page (the copies in `public/_demo/`,
  written by `scripts/render-site.ts`; design and words identical);
- an `X-Robots-Tag: noindex, nofollow` header on every response (`src/proxy.ts`, and `next.config.mjs` for
  `*.vercel.app` files such as images);
- no canonical tag, no `og:url`, no structured data (Dentist, FAQ), no tracking or site verification tags;
- an empty `sitemap.xml`, and a `robots.txt` that still **allows** crawling, with a comment saying why.
  Do not add `Disallow: /`: Google must crawl a page to see its noindex, otherwise the old listing stays.

### Going live: how to enable indexing

The live domain is already indexable; nothing needs switching on for lavastreetdental.com.au. Indexing
follows the Website address setting, so the only reason to touch it is a domain change.

**Moving to a different domain later:** set the new address in Site Settings > Website address (or
`siteUrl`), add the domain in Vercel, press Publish website (or redeploy), check
`curl -sI https://<new domain> | grep -i x-robots` prints nothing and the old address now shows the
header, then add the domain to Search Console and submit `https://<new domain>/sitemap.xml`.

**Hiding everything** (emergency): Dashboard > SEO > "Hide the whole website from search engines" (GYA)
puts noindex on every page on every address and empties the sitemap. Crawling stays allowed.

Checks after a deploy:

```
curl -sI https://lava-street-dental.vercel.app | grep -i x-robots-tag     # x-robots-tag: noindex, nofollow
curl -s  https://lava-street-dental.vercel.app | grep -i 'name="robots"'   # noindex, nofollow
curl -sI https://lavastreetdental.com.au | grep -i x-robots-tag           # (nothing: the live site stays indexable)
curl -s  https://lavastreetdental.com.au | grep -i 'name="robots"'         # (nothing)
```

## Tracking: Google Tag Manager

Added in v1.3.4 for the Google Ads campaign. Container **GTM-ML7789N3**.

- **Where it loads:** every public page of the live domain (lavastreetdental.com.au and www), including
  the 404 page, the privacy policy and the location pages. The `gtm.js` snippet is the first thing in
  `<head>`, exactly as Google supplied it, and the `<noscript>` iframe sits straight after `<body>`
  opens. Both are in the HTML the server sends (`finishPage` in `src/lib/staticSite.ts`).
- **Where it does not:** the demo address, Vercel previews (`stripTracking` in the `_demo/` copies) and
  the dashboard, including its page preview. Test visits never reach Google Ads.
- **The setting:** Dashboard > Site Settings > GYA > Tracking > Google Tag Manager ID (GYA only; it must
  look like `GTM-` followed by letters and numbers). Default in `site.config.mjs` (`tracking.gtmId`).
  The live value comes from the database, so the build fills the default in once while the dashboard
  field is blank (`scripts/content-fixes.ts`, build log line `[content-fixes] Google Tag Manager ...`). A
  different ID typed in the dashboard is kept. **To remove GTM:** blank `tracking.gtmId` in
  `site.config.mjs` and in the dashboard, otherwise the next build puts it back.
- **GA4 and the Meta Pixel** still have their own fields and load directly when filled in. If the GTM
  container also fires GA4 (or the same Google Ads conversion), clear the direct field in Site Settings
  and press Publish website, or visits are counted twice.
- **The render check** stops the build if a live page does not have exactly one GTM script and one
  noscript, or if a demo copy has any.

### Google Search Console verification

Added in v1.4.1. The ownership tag `<meta name="google-site-verification" content="flLWkKWD...">` goes in
`<head>` on every page of the live domain, never on the demo address, previews or the dashboard. The value
is in Site Settings > GYA > Tracking > Google Search Console verification (the whole HTML tag can be pasted
there; only its content value is kept). Default in `site.config.mjs` (`tracking.gscVerification`); the build
fills it into the dashboard once while the field is blank (`scripts/content-fixes.ts`). **Keep it after
verifying:** Google re-checks it, and Search Console loses access if it disappears. The render check stops
the build if a live page does not have it exactly once.

### dataLayer events

Pushed by `public/assets/js/site.js`. No personal details are ever included (no names, emails, phone
numbers or message text). GTM itself has no tags yet; the Google Ads team builds those.

| Event | When | Parameters |
|---|---|---|
| `generate_lead` | the contact form is sent and the function confirms the practice email went out through SMTP2GO (`{ ok: true, sent: true }`). Never on a failed send, a validation error, a server error or the spam trap | `form_name`: `contact_enquiry` (v1.5.0: the home page sign-up form and its `waitlist` value are gone) |
| `click_to_call` | any `tel:` link | `link_location` |
| `click_email` | any `mailto:` link | `link_location` |
| `book_online` | a link with `data-book`, a link to a booking platform (HotDoc, HealthEngine, Centaur, D4W, Cliniko, Core Practice, Dentally), or an outside link whose path starts with `/book` | `link_location` |
| `get_directions` | a link with `data-directions`, or a Google Maps or Apple Maps link | `link_location` |

`link_location` is `header`, `mobile_menu`, `footer`, `sticky_mobile_bar` or `page_body`
(`data-track-location="..."` on a link or a parent overrides it). Every booking button sends `book_online`
(105 on the site since v1.6.0, plus each blog post's Book now). The site has no directions links yet. The map on
the contact and location pages is an embedded Google map, which cannot report clicks.

Check after a deploy: `bash lava-street-dental-gtm.sh check`, then Google Tag Assistant
(tagassistant.google.com) on https://lavastreetdental.com.au.

## Blog (v1.5.0)

Written in the dashboard under **Blog Posts** (Editors and GYA). Only **Published** posts are built, on the
next Publish website. How the practice writes one: docs/HOW-TO-UPDATE.md, "Writing a blog post".

- Collection `posts` (`src/sitekit/collections/Posts.ts`): title, web address (from the title, editable),
  status Draft or Published, publish date, author (Lava Street Dental, or a person named on the Meet the
  Team pages), featured image from the Media Library with a required description, summary, the post (H2,
  H3, paragraphs, bold, italic, links, lists, photos with a description; cleaned again on the server by
  `src/sitekit/sanitize.ts`), up to two related services, SEO title, description and share image.
- The editor warns (never blocks) on AHPRA wording: pain-free, painless, guaranteed, best, expert, leading,
  testimonials and reviews, before and after. Posts that mention surgical or invasive treatment get a
  reminder to add a risks line.
- The build pulls published posts into `content/posts.json` and writes `/blog/` (9 a page, newest first,
  then `/blog/page/2/` ...) and `/blog/<web address>/` with breadcrumbs, `BlogPosting` and
  `BreadcrumbList` structured data (absolute image address), canonical, `og:type` article, and sitemap
  entries with the post's own lastmod. Photos are on Vercel Blob as WebP (the Media Library converts every
  upload), shown with `next/image` unoptimised as before.
- **With no published posts** `/blog/` still answers with "There are no posts yet. Please check back soon.",
  but it is noindex, follow and out of the sitemap, and there is no Blog link anywhere. The first published
  post switches all of that on: Blog appears in the desktop menu (before Contact, at every desktop width,
  measured at 860 to 939px), in the mobile menu and in the footer's Explore list.
- `npm run qa:blog` checks both cases with test posts; nothing is written to a database.

## Forms and email

Unchanged in behaviour since v1.2.2, now Next.js routes at the same addresses (`/api/enquiry/`, and
`/api/waitlist/`, which still answers but no page uses since v1.5.0). Each sends a notification and a confirmation through the SMTP2GO HTTP API
(`SMTP2GO_API_KEY`, optional `FORM_FROM`, `FORM_TO`). The sender is on the practice's own domain
(hello@lavastreetdental.com.au), verified in SMTP2GO by DNS records (see the domain section above). New in v1.3.0: each sign-up is also kept in the
dashboard (Signups), and if the practice email fails the person is still on the list there. Old waitlist
sign-ups stay there; the build log prints how many (`Waitlist sign-ups kept in the dashboard`), never who.
While the practice address is switched off (`emailActive`, above) notifications go to
meg@lavastreetdental.com.au and rowayne@gyaclients.com instead and the rest of this paragraph's
recipient rules are set aside. Otherwise, recipients: `FORM_TO` if set, else Site Settings > Form
recipients (GYA), else info@lavastreetdental.com.au and rowayne@gyaclients.com. Every practice notification is also copied
(CC) to brett@generateyouraudience.com, or to `FORM_CC` if set (`none` turns it off). The person who
filled in the form only ever gets their own confirmation. Spam protection as before: honeypot, a
two-second check and five posts per address per 10 minutes.

## Checks

```
npm run typecheck     TypeScript
npm run qa:parity     content/ renders byte for byte as the v1.2.2 build, opening soon and open (78 of 78 files), with the
                      v1.5.0, v1.5.1 and v1.6.0 planned differences applied to the reference (see the top of scripts/qa-parity.ts)
npm run qa:editor     the editor's preview is the live page plus markers, nothing else
npm run qa:switches   opening mode, online booking and the email switch in all 8 combinations, plus the opening day
                      and no opening wording left in the open site (v1.6.0)
                      (15, 16 and 17 December, and the manual setting winning both ways)
npm run qa:blog       the blog with no posts and with eleven test posts
npm run qa:access     what Editors can and cannot do in the dashboard
npm run qa:banned     em dashes and AHPRA wording in everything GYA wrote (not the approved copy)
npm run qa:secrets    keys, tokens and database addresses
DATABASE_URL=<empty test database> npx tsx scripts/qa-roundtrip.ts   seed, pull, compare
```

## Go-live checklist (open items)

- [x] Phone, street address, hours, map, privacy policy, forms (v1.2.x)
- [ ] SMTP2GO sender domain verified and `SMTP2GO_API_KEY` set in Vercel (plus the SmileOx intake address in `FORM_TO` or Site Settings)
- [ ] Dashboard set up: Neon, Blob, `PAYLOAD_SECRET`, deploy hook, first login, photos imported (README-CMS.md)
- [ ] Logins for Dr Meg and the front desk (Users, as Editors): names and emails requested from the client with v1.5.0
- [ ] Have the Privacy Policy checked against the practice management software and professional advice
- [ ] Editorial placeholders (the Dashboard's "Still to fill in" list): wisdom tooth note, the "Compliance note (must appear on page):" label (still showing on Meet the Team). The support team portrait box is hidden since v1.4.0
- [ ] Instagram and Facebook links once the accounts exist
- [x] Opening day: the site turned open on 16 Dec 2026 (v1.5.0)
- [x] Countdown and opening-soon wording off the site (v1.6.0, Dr Meg 22 Dec 2026)
- [ ] Privacy Policy: v1.6.0 put the opening and waitlist lines in the past tense. Content team to decide whether the waitlist details still held need the remaining mentions, and to set a new "Last updated" date (it says November 2026)
- [ ] Search Console: verify the property with the HTML tag (on the live site from v1.4.1), then submit `https://lavastreetdental.com.au/sitemap.xml`
- [ ] Privacy Policy updated for Google Tag Manager, Google Analytics and Google Ads (wording sent to the client with v1.3.4; it still says the site has no analytics or advertising tracking)
- [ ] Google Ads team: tags and conversions built in GTM-ML7789N3, and no GA4 counted twice (GA4 added and verified by 1 Dec 2026: keep Site Settings > Tracking > GA4 blank if it runs through the container)
- [x] info@lavastreetdental.com.au: on from v1.5.1 (Dr Meg, 7 Dec 2026). Send a test enquiry after the deploy, and if `FORM_TO` is set in Vercel, make sure it holds info@lavastreetdental.com.au (it wins over Site Settings)
- [ ] Before the domain or Microsoft 365 moves from GoDaddy: pass on the DNS records in "If the domain or its DNS moves"
- [x] Team photos for Dr Meg, Jaimee and Dilla (v1.5.1). Dilla's is a phone photo against a plain wall; a studio photo with the same backdrop as the other two would make the set match
- [ ] Dr Meg to confirm: the portal is ready to take bookings; Jaimee's title (Practice Manager on the site, dental assistant in her new bio); "both worked with Dr Meg before" for Jaimee; whether her own bio changes
- [ ] Next.js 16.4.4 has moderate security advisories fixed in 16.4.6 (none in features this site uses); upgrade in its own small release
- [ ] Desktop header from 860px: the menu button (three lines) still shows next to Book now (the `.burger` rule in mobile fix 5); fix in its own small release
- [ ] Google Ads team: retire the waitlist conversion (`generate_lead` with `form_name` waitlist) in GTM-ML7789N3 and use `book_online` (docs: ads-team-note.md)
