# Changelog

## 2026-12-22: the practice is open (v1.6.0)

Practice open: removed the countdown and opening-soon content, switched off pre-opening mode. From Dr Meg's
email of 22 Dec 2026; the practice opened on Wednesday 16 December 2026. Design, components and palette unchanged.
- **Home page.** The whole countdown section is gone ("The countdown is on", "Opening soon in Warrnambool.",
  "Opening day 16 December 2026", "Doors open ...", "We are fitting out a space ...", its Book now button and its
  phone-only photo). The line over the main heading reads "Warrnambool" (was "Opening 16 December 2026 · Warrnambool").
  FAQ, on the page and in its structured data: "What does the practice offer?" and "is set up".
- **Privacy policy.** "opening on 16 December 2026" is gone; the waitlist sentence is in the past tense; "Once we
  open." is gone.
- **Five sentences** on Contact, Allansford, Port Fairy and Warrnambool where open mode had brought back older
  wording now have the approved pre-opening sentence with only its tense changed.
- **Pre-opening mode is off:** `preOpening: false` in `site.config.mjs`, and once in the dashboard while it is on.
- One list of edits (`src/sitekit/fixes/v160.ts`), applied to `content/` here and by the build to the
  dashboard's copy, only where the old wording still stands exactly. Lines changed in the dashboard are left
  alone and named in the build log. What is replaced is kept with the page in the dashboard (`history` in its
  model), through later saves; it never reaches the website. Mirrored in `tools/v122`. No new migration.
- Dashboard: "Before opening day" is now "Still to fill in", without the Opening date item; the Opening date box is
  gone from Practice details (no page shows it any more); the button note in the page editor no longer mentions the waitlist.
- Booking buttons: 105 to the portal (106 less the one in the countdown). `qa:switches` now also checks that no
  opening wording is left on any page.

## 2026-12-07: team photos, info@ as the contact address (v1.5.1)

From Dr Meg's email "Photos for website" (7 Dec 2026).
- **Team photos.** Dr Meg's new portrait (green scrubs) on the home page, Meet the Team and her own page; Jaimee's
  and Dilla's photos in place of the initials placeholders on Our Support Team. Cropped to the 4:5 card shape
  (Dr Meg 1000 x 1250, Jaimee and Dilla 800 x 1000, WebP), location and camera data removed, people not
  edited. Dilla's crop leaves out the light switch. Alt text unchanged (already name and role).
  A content fix (`src/sitekit/fixes/v151.ts`) sets each photo in the dashboard only where the old photo or
  placeholder still shows, removes the photographer's TODO notes from those cards, adds the photos to the Media
  Library with their descriptions, and logs one line per person. Mirrored in `tools/v122`.
- **info@lavastreetdental.com.au as the contact address.** `emailActive` is on: the address shows in the
  footer, on the contact page, in the privacy contact and in the structured data, and form notifications go to
  it again (`FORM_TO`, then Site Settings > Form recipients, then info@ and rowayne@). Switched on once in the
  dashboard by a content fix.
- No new migration. `qa:switches` now treats email on as the live state.

## 2026-12-02: online booking instead of the waitlist, opening day, blog (v1.5.0)

From our team on 2 Dec 2026. The practice opens on Wednesday 16 December 2026. Design, components, palette and
fonts unchanged.
- **No waitlist.** The home page "Founding patients waitlist" form and its script, the "Why join the waitlist?"
  section and the two waitlist steps of the opening timeline are gone; "Join the waitlist" wording is gone from
  the home and contact pages (list in the v1.5.0 report). Where the form was, the hero has a "Book now" button;
  the timeline and the contact page's "Booking an appointment" have one each too. `/api/waitlist/` still
  answers (unused); old sign-ups stay in the dashboard, renamed **Signups**. The build log prints the count.
- **Every booking button opens the portal** in a new tab. Header and mobile menu: "Book now". In the page:
  each button's own Book wording. Any `#book` (new) or `#waitlist` link goes there too. Online booking
  off: the same buttons go to the contact page. Switched on once in the dashboard by a content fix.
  The emergency page still has no booking button. The `waitlist` lead event is removed from `site.js`.
- **"December 2026" now "16 December 2026"** in the opening date words (hero line and timeline) and 12 sentences ("From opening in
  December 2026" reads "From opening on 16 December 2026"), future tense kept.
- **Opening day.** New Site Settings > GYA > Opening mode (Automatic by the opening day, or Opening soon /
  Open set by hand) and Opening day (`openingDay` 2026-12-16), resolved at build time in Melbourne time
  (`src/lib/opening.ts`). Daily Vercel Cron `/api/cron/opening-day` (needs `CRON_SECRET`) asks for a new build
  only when the mode changes. Manual fallback: Publish website on the morning of the 16th.
- **Blog.** Blog Posts in the dashboard for Editors and GYA (TipTap editor, AHPRA warnings, risks reminder);
  `/blog/` (9 a page) and `/blog/<web address>/` with breadcrumbs, BlogPosting and BreadcrumbList data,
  canonical and sitemap lastmod. With no posts: an empty-state line, noindex, out of the sitemap, no links.
  Blog joins the menu, mobile menu and footer with the first published post.
- All page edits are made by one list (`src/sitekit/fixes/v150.ts`), applied to `content/` here and to the
  dashboard's copy by the build, only where the old wording still stands; anything changed in the dashboard
  is left alone and named in the build log. The reference templates in `tools/v122` carry the same edits.
- `site.webmanifest` was being sent to `/site.webmanifest/` (404) by the address rules; it is served again.
- Migration `20261202_031529_opening_day_and_blog` (`IF NOT EXISTS`). New checks `qa:blog` and `qa:access`;
  `qa:parity` compares both opening modes, `qa:switches` covers the opening day. New dependencies: TipTap
  3.32.2 and sanitize-html 2.18.1 (as the GYA standard dashboard).

## 2026-12-01: Google Search Console verification tag (v1.4.1)

- The Search Console HTML tag (`google-site-verification`) is in `<head>` on every page of the live domain,
  not on the demo address, previews or the dashboard. New field Site Settings > Tracking > Google Search
  Console verification (GYA only, validated; the whole tag can be pasted), default in `site.config.mjs`,
  filled into the dashboard once while blank. Migration `20261201_111345_search_console_verification`
  (`IF NOT EXISTS`). The render step checks it is on each live page exactly once. Nothing else changes.

## 2026-11-24: booking portal, staff bios, email switch (v1.4.0)

From Dr Meg's email of 23 Nov 2026.
- **Online booking.** New switch `onlineBooking` (Site Settings > GYA > Online booking buttons, default on),
  separate from Opening soon mode. With the booking link set, all 99 booking buttons (header and mobile
  menu on every page, plus the page buttons) read "Book an appointment" or their own "Book ..." wording
  and open the Principle portal in a new tab. Off, or no link: exactly as v1.3.4. The link is in
  `site.config.mjs` and is filled into the dashboard once while blank. `book_online` now fires.
- **Staff bios.** Dilla's and Jaimee's bios on Our Support Team, in Dr Meg's wording (three and two
  paragraphs). Names, role lines and photos unchanged. A content fix puts them into the dashboard's copy
  only where the old wording still stands. The reference templates in `tools/v122` carry them too.
- **Email address switch.** New switch `emailActive` (Site Settings > GYA > Email address is working,
  default off): info@lavastreetdental.com.au is hidden everywhere and left out of the structured data,
  form notifications go to meg@lavastreetdental.com.au and rowayne@gyaclients.com (CC unchanged), and
  the patient confirmation's Reply-To is meg@. On: exactly as v1.3.4.
- **Meet the Team.** The striped "IMAGE: Support team portrait" placeholder box was visible to visitors;
  it is hidden until photos arrive. The compliance sentence and its label are untouched.
- **Team photos.** Portrait frames now hold 4:5 whatever is uploaded, so headshots can be added in the
  dashboard with a focal point (no visible change to today's photos).
- Migration `20261124_011407_booking_and_email_switches` (`IF NOT EXISTS`, no defaults: `site.config.mjs`
  decides until a choice is saved). New check `npm run qa:switches` (all 8 switch combinations).
- README: "Online booking buttons", "The practice email address", "Team photos (headshots)", "If the
  domain or its DNS moves". Open items added to the go-live checklist.

## 2026-11-11: Google Tag Manager for Google Ads (v1.3.4)

- Container GTM-ML7789N3 on every public page of the live domain: the `gtm.js` snippet as supplied, first
  in `<head>`, and the `<noscript>` iframe straight after `<body>`. Not on the demo address, previews or
  the dashboard (the demo copies and the editor preview strip it, with GA4 and the Meta Pixel).
- Site Settings > Tracking: new "Google Tag Manager ID" field (GYA only, validated). Default in
  `site.config.mjs`; `scripts/content-fixes.ts` (new build step) fills it into the dashboard once while
  blank. Migration `20261111_023444_gtm_container_id` adds the column (`IF NOT EXISTS`).
- dataLayer events in `site.js`: `generate_lead` (only after a confirmed SMTP2GO send, which the form
  functions now report as `sent: true`), `click_to_call`, `click_email`, `book_online`,
  `get_directions`, with `form_name` or `link_location`. No personal details.
- The render step stops the build unless every live page has exactly one GTM script and noscript and
  the demo copies have none. `qa:parity` and `qa:editor` compare pages with tracking taken out.
- README: "Tracking: Google Tag Manager". Open item: the Privacy Policy still says the site has no
  analytics or advertising tracking (suggested wording sent for the client to approve).

## 2026-11-09: demo address kept out of Google (v1.3.3)

Client request: lava-street-dental.vercel.app was ranking first for "lava street dental".
- Every address except the live domain (Site Settings > Website address: lavastreetdental.com.au) now
  serves noindex copies of the pages (`public/_demo/`): robots meta `noindex, nofollow`, no canonical,
  no og:url, no structured data or tracking; plus `X-Robots-Tag: noindex, nofollow` on every response,
  an empty sitemap and a crawlable robots.txt. The live domain is unchanged (byte for byte).
- "Hide the whole website from search engines" (SEO, GYA) now puts noindex on every page and keeps
  crawling allowed, instead of `Disallow: /`, so Google can see the noindex.
- README: "Search engines: demo address vs live domain".

## 2026-11-09: CC on form emails (v1.3.2)

- Every waitlist and enquiry notification to the practice is now copied (CC) to
  brett@generateyouraudience.com. The patient's confirmation email is unchanged and goes to them only.
- Optional `FORM_CC` in Vercel overrides the CC list (comma separated, or `none`). No other changes.

## 2026-11-06: Blob photo columns migration (v1.3.1)

- Fix: on Vercel (with `BLOB_READ_WRITE_TOKEN` set) the Blob storage plugin adds two columns to the
  photos table (`prefix`, `_objectKey`) that the first migration did not have, because it was made
  without a token. Pulling content from the dashboard failed with `column "_objectkey" does not exist`,
  so the build fell back to the repository files and dashboard edits would not have been published.
- `alwaysInsertFields: true` on the Blob plugin, so the database schema is the same with or without a
  token, and a new migration `20261106_073918_blob_storage_fields` adds the two columns
  (`IF NOT EXISTS`). It runs by itself on the next build. Nothing else changes.

## 2026-11-06: website dashboard (v1.3.0)

Update to the existing repo. Adds the GYA client dashboard at `/admin`; the website looks and reads
exactly as v1.2.2 (byte for byte, 0.0000% pixel difference).

- Dashboard: sign in, Dashboard home (Before opening day list, stats, quick actions, latest sign-ups,
  recently edited), Pages, visual page editor (words in place, links with a section picker, photos
  with a focal point, Sections with repeating items, SEO), Team, Waitlist, Media Library, SEO, Site
  Settings, Redirects and Users. Lava Street Dental colours, type, corners and shadows.
- Backend: Payload 3.92 on Neon Postgres, photos on Vercel Blob, Payload's own screens at `/cms` (GYA
  only). Publish website calls the Vercel deploy hook; the build pulls the dashboard into `content/`.
- The site is now built from `content/` (the v1.2.2 templates as a content model) by
  `scripts/render-site.ts`, and served by Next.js with the same clean addresses and redirects.
  The v1.2.2 templates and build are kept in `tools/v122/` for the parity check.
- Forms: same addresses and emails; each sign-up and enquiry is also kept in the dashboard.
- Opening mode, recipients, tracking IDs (GA4, Meta Pixel) and the website address are in Site
  Settings for GYA. Blog and Before & After stay switched off.
- New env vars: `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `PAYLOAD_SECRET`, `PUBLISH_HOOK_URL`,
  `NEXT_PUBLIC_SERVER_URL`, and `ALLOW_FIRST_USER` once. See README-CMS.md.
- Moved: `src/assets` to `public/assets`; `api/` to `src/app/api` and `src/forms`; the redirects from
  `vercel.json` to `content/redirects.json`.
- Docs: README-CMS.md, docs/HOW-TO-UPDATE.md, docs/VERIFICATION.md, docs/screenshots/.
  Terminal rollout: `scripts/push-to-github.sh`.

## 2026-11-06: forms use the SMTP2GO API (v1.2.2)

- The waitlist and contact forms send through the SMTP2GO HTTP API with an
  API key, the same setup as the other GYA sites, instead of an SMTP login.
  nodemailer removed; no dependencies.
- Env vars: `SMTP2GO_API_KEY` (required), `FORM_FROM` and `FORM_TO`
  (optional). Without `FORM_TO`, recipients fall back to
  info@lavastreetdental.com.au and rowayne@gyaclients.com.
- Forms post to `/api/waitlist/` and `/api/enquiry/` (trailing slash, so no
  redirect first).

## 2026-11-06: privacy policy details (v1.2.1)

- Privacy Policy placeholders filled from the site's own details: the
  practice name (Lava Street Dental) and the privacy contact email
  (info@lavastreetdental.com.au, from `site.config.mjs`). Phone and address
  already came from the config.
- The ABN is not on the site, so the ABN mention is removed rather than
  guessed. The practice location (116 Lava Street, Warrnambool VIC 3280)
  is used for "Who we are", the postal contact and the line on where patient
  records are managed.

## 2026-11-06: go-live (v1.2.0): working forms, privacy policy, mobile refresh

- Forms now send email. Before this, both forms were front-end only and
  nothing was sent or stored.
  - `api/waitlist.js` (home page waitlist) and `api/enquiry.js` (contact
    form) are Vercel functions that send over SMTP (SMTP2GO, via
    nodemailer 10.2.1): a notification to the practice and a confirmation
    to the person.
  - Shared code in `api/_lib/forms.js`.
  - Env vars only: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
    `WAITLIST_TO_EMAIL`, `WAITLIST_FROM_EMAIL` (see `.env.example` and
    README).
  - Server-side validation (names, email, Australian phone, consent),
    honeypot, two-second timing check and per-IP rate limit.
  - Required consent tick box linking to the Privacy Policy.
  - Inline success and error states, and the button is disabled while
    sending.
  - "Preview only" notices removed.
- "Join the waitlist" buttons now go to the waitlist form on the home page
  (smooth scroll on the home page). Open-mode links are unchanged.
- New Privacy Policy page at `/privacy-policy/`, linked in every footer and
  from both consent boxes. Highlighted placeholders: legal name, ABN, privacy
  contact email, practice software data location.
- Mobile (768px and below):
  - a practice photo under the hero headline
  - the hero paragraph hidden
  - trust tags on one row
  - a shorter waitlist intro and a tighter card
  - photos added in the welcome and opening sections
  - a shorter Dr Meg bio with a link to her profile
  - anchor and focus offsets for the sticky header and Safari's toolbar
  - the mobile menu sized to the visible viewport
- Accessibility:
  - footer headings are now h2, with the same look
  - links inside lists are underlined
- Build notice now also flags short placeholders like [ABN].

## 2026-11-05: practice phone number

- Phone 03 5208 9006 set in `site.config.mjs`. It now shows in the header,
  mobile menu, footer and contact page, on the "Call" buttons, and in the
  emergency wording, with tel: links to +61352089006 (142 links across 36
  pages).
- Dentist JSON-LD `telephone` uses the international format (+61352089006).
- Contact page pre-opening line now offers the phone as well as the form.
- Still hidden until `preOpening` is false: the "Ready to book?" lines on the
  location pages and the emergency page "Call us now" button.

## 2026-10-22: client updates (address, hours, waitlist, team, payments, emergency)

Client feedback from Dr Meg Takiguchi, 22 Oct 2026. No design changes.

- Address 116 Lava Street, Warrnambool VIC 3280 set in `site.config.mjs`:
  footer, contact page, location pages, map embed (contact and location
  pages) and Dentist JSON-LD streetAddress. Phone still empty and hidden.
- Opening hours set in `site.config.mjs`: footer, contact page, all five
  location pages and JSON-LD openingHours. Saturday and Sunday show Closed.
- New `preOpening` flag in `site.config.mjs` (true). Every "Book ..." button
  (97 across 36 pages) reads "Join the waitlist" with the same link, and
  copy that described the practice as already open now reads as pre-opening.
  Setting the flag to false restores the open-practice wording everywhere.
- Our Support Team: Dilla Shauqy, Senior Dental Assistant, with a DS
  initials placeholder at `assets/images/team/dilla-shauqy.webp` and a
  "bio coming soon" line.
- Parking: paid street parking and free two-hour parking at the nearby
  shopping centre, on the contact page and location pages.
- Payments: on-the-spot health fund claiming with a Tyro terminal; card
  payments, Afterpay and humm. Contact page, home FAQ (visible and JSON-LD),
  JSON-LD paymentAccepted.
- Straumann named on the dental implants and single tooth implants pages.
- Emergency: two same-day emergency appointments each day, call first thing
  in the morning, not bookable online. After-hours care is not offered; go
  to the Emergency Department. Emergency page, contact page, general
  dentistry page and location page FAQs. The emergency call panel shows only
  when the practice is open and has a phone number.
- Practice images replaced with the client's HD versions of the same shots:
  waiting area (2111x745), reception desk and corridor (2100x749) and
  treatment room (2112x745). Same file names, placements and crops. WebP
  srcset 480 to 2112px, every file under 150KB. Width, height and srcset
  updated; alt text unchanged. New 1200x630 share image from the HD waiting
  area.

## 2026-10-21: client revision round (pre-launch)

Client revision round from Dr Meg Takiguchi, 21 Oct 2026. No design changes.

- Project now builds: `npm run build` renders `src/` into `dist/` from
  `site.config.mjs`, the single source of truth for name, phone, emails,
  address, hours, opening date, socials and the form recipient. Vercel runs
  the build (see `vercel.json`).
- Canonical domain https://lavastreetdental.com.au on every canonical tag,
  og:url, sitemap.xml, robots.txt and JSON-LD. Internal links stay relative,
  so the Vercel preview address keeps working.
- Public email info@lavastreetdental.com.au in the footer, contact page and
  mailto links. Dr Meg's address (meg@lavastreetdental.com.au) is held in the
  config; the old .com address did not appear anywhere in the build.
- Phone is empty in the config, so tel: links, Call buttons and phone lines
  are hidden. Address and hours follow the same rule: the site shows
  "Lava Street, Warrnambool VIC 3280" until the street number is confirmed,
  and hides hours until they are supplied.
- Stock clinic interiors replaced with the client's three practice images,
  served as WebP with srcset, per-placement focal points, lazy loading below
  the fold and a priority hero. Six stock files removed.
- Pre-launch SEO: robots meta tags and the robots.txt block removed; sitemap.xml
  and robots.txt generated for the .com.au domain; Open Graph and Twitter tags
  with a 1200x630 reception share image; Dentist JSON-LD built from the
  config on the home, contact and location pages (no address number, hours,
  phone or reviews invented); "Opening December 2026" in the home hero line
  and timeline; new 404 page.
- Build checks fail the deploy on unrendered tokens, contact placeholders,
  the domain without .au, preview addresses, no-index directives, filler or
  to-be-announced text, invalid JSON-LD, duplicate titles or descriptions, missing canonicals, more or
  fewer than one H1, images without dimensions, and broken internal links.

## 2026-10-21: practice manager profile

Client change request from Dr Meg Takiguchi, 21 Oct 2026.

- Our Support Team page: the practice manager placeholder card is now
  Jaimee Griffiths, Practice Manager. Credentials line and bio as supplied
  by the client, bio verbatim in first person.
- Headshot placeholder: JG initials on Fuscous Gray at
  `assets/images/team/jaimee-griffiths.webp` (800x1000, 4:5). Overwrite that
  file with the professional headshot in November; no markup change needed.
- Contact page: the feedback line now names Jaimee Griffiths in place of the
  practice manager placeholder.
- Removed from the card with the placeholder: the "Relocated from New South
  Wales" line and the agency written role paragraphs, pending client
  confirmation.

## 2026-10-20: favicon and typography

- Favicon set built from the supplied monogram: ico, svg, 16 and 32 png,
  apple touch icon, 192 and 512 png, maskable 512, web manifest, theme-color.
  Head tags on all 35 pages. Tab sizes enlarge the mark to stay legible;
  app icon sizes use it as drawn.
- Typography moved to the brand faces. Neue Haas Grotesk (Medium for headings
  and labels, Roman for body) and Acumin Condensed (Medium, for supporting
  labels). Both are Adobe Fonts families: stacks name the Adobe slugs first,
  Inter and Roboto Condensed serve from Google Fonts until the kit ID is added
  at the commented LAUNCH-TODO line in the head.
- Fraunces and Karla retired. Variation axis settings removed. Weights
  reduced to the two the guidelines name. Display floors lowered a step for
  narrow screens, inner page H1 ceiling lowered to keep three lines.
- Em dashes removed from agency authored strings in robots.txt, site.js and
  the form preview notices.

## 2026-10-20: brand palette

Applied the approved palette from the Lava Street Dental brand guidelines,
page 03. Colours only. No layout, content, font or functionality change.

- Seven brand tokens defined once on `:root`, with channel triplets for
  translucent fills. Every rule now references a token. No raw colour values
  remain outside `:root` and the two logo SVGs.
- Semantic tokens renamed from the retired blue and cream scheme:
  `--ink`, `--ink-soft`, `--olive`, `--olive-deep`, `--clay`, `--sage`,
  `--surface`, `--surface-soft`, `--surface-dark`, `--line`, `--on-dark`.
- Footer is now a dark section, Mine Shaft with Pearl Bush text, per the
  guidelines. Footer logo switched to the reversed mark on all 35 pages.
- Logo fills corrected to exact palette values: `#585A4E` to `#575A4D`,
  and the reversed mark to Pearl Bush.
- Accessibility corrections: input outlines lifted to Fuscous Gray for a
  3:1 component boundary, all sage panel text set to Mine Shaft, validation
  message text set to Mine Shaft, footer link hover set to Pearl Bush,
  placeholders set to Fuscous Gray, root element colour set so pure black no
  longer sits at the top of the cascade.
- Housekeeping: em dashes removed from CSS comments, per the GYA standard.
  Client copy in the HTML is untouched.

Verified: zero off-palette values, all text meets WCAG AA against the painted
background on 35 pages at two widths, every interactive state checked, and
element geometry identical to the previous build.

## 2026-09-16: logo and mobile

- Brand logo installed in header, footer and the homepage closing band,
  traced to SVG so the keyline stays crisp at any size.
- Mobile fixes: masthead children no longer flex-shrink, header CTA hidden
  below 400px with the drawer CTA pinned, burger icon geometry corrected,
  footer and breadcrumb tap targets lifted above 24px.

## 2026-08-24: full site

- 35 pages built from the approved copy documents, static HTML and CSS.
- Staging safeguards: noindex on every page, robots.txt disallow, Dentist
  schema withheld until the business details are confirmed, forms in preview
  mode with no endpoint.
