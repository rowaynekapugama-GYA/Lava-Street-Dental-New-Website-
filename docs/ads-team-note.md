# Lava Street Dental: Google Tag Manager for Google Ads

Updated 22 Dec 2026 for website v1.6.0 (the practice opened on Wednesday 16 December 2026; the home page countdown and its "Book now" button are gone). Nothing to change in GTM for v1.6.0.

**Container:** GTM-ML7789N3
**Website:** https://lavastreetdental.com.au (live domain only)

The container loads on every public page of the live domain. It does not load on the demo address, Vercel previews or the website dashboard, so test visits never show up as clicks or conversions. We have not changed anything inside the container.

## What changed in v1.5.0, and what we need from you in GTM

1. **The waitlist conversion has stopped.** The home page waitlist form is gone, so `generate_lead` with `form_name` = `waitlist` no longer fires (the website code no longer sends it). Please:
   - pause or remove any trigger, tag or Google Ads conversion built on `generate_lead` + `form_name` `waitlist`;
   - if a campaign optimises towards the waitlist conversion, switch its primary conversion to `book_online` (below) before you pause the old one, so bidding does not lose its goal.
2. **`book_online` is now the main conversion.** Every booking button opens the practice's online booking portal (Principle, `app.principle.dental`) in a new tab. There are 105 on the site: the "Book now" button in the header and in the mobile menu on every page (38 pages each), and 29 in the page body. Each blog post adds three more (header, mobile menu and its own "Book now").
   - It is a click through to the portal, not a confirmed booking: the portal is on another company's domain and our container is not on it.
   - If you want separate conversions for where people clicked, use the `link_location` parameter (`header`, `mobile_menu`, `page_body`).
3. **`generate_lead` now only means a contact enquiry** (`form_name` = `contact_enquiry`, the form on /contact/). Keep it as a secondary conversion if you use it.
4. **New pages:** /blog/ and /blog/<post>/ once the practice publishes its first post. Nothing new to tag: the same events fire there.
5. **Practice open (v1.6.0):** the countdown section on the home page is gone, with its "Book now" button. Every other button, event and address is the same.

## dataLayer events (v1.5.0)

No personal details are sent with any event: no names, email addresses, phone numbers or message text.

| Event | Fires when | Parameters |
|---|---|---|
| `book_online` | A booking button is clicked. It opens the Principle portal in a new tab. | `link_location` |
| `generate_lead` | The contact form is sent and the website confirms the email to the practice went out. Never on a failed send, a form error or a spam submission. | `form_name`: `contact_enquiry` (the `waitlist` value is gone) |
| `click_to_call` | A phone number link is clicked or tapped. | `link_location` |
| `click_email` | The email address link is clicked. Not firing while the practice's email address is switched off on the website. | `link_location` |
| `get_directions` | A Google Maps or Apple Maps directions link is clicked. None on the site yet. | `link_location` |

`link_location` is one of `header`, `mobile_menu`, `footer` or `page_body`.

## Where `book_online` fires

- `header`: "Book now" at the top of every page (hidden on phones narrower than 400px, where the menu carries it).
- `mobile_menu`: "Book now" inside the phone menu, on every page.
- `page_body`, 29 buttons:
  - Home page (3): "Book now" in the hero, "Book an appointment with Dr Meg" in Meet Dr Meg, "Book an appointment" in the closing panel.
  - Contact page (1): "Book now" under Booking an appointment.
  - 25 more, one each on the About page, the five location pages, Dr Meg's profile, the Services page and 17 treatment pages ("Book an appointment", "Book a consultation", "Book an assessment", "Book an implant assessment", "Book with Dr Meg", "Book a check-up", "Book your child in", "Book a gum assessment", "Book a mouthguard fitting").
- There is still no booking button in the body of the emergency page (emergency appointments cannot be booked online), and none in the footer.

## GTM checklist for the Ads team

- [ ] Pause or remove the waitlist conversion (`generate_lead` where `form_name` equals `waitlist`), its trigger and tag.
- [ ] Make sure a Google Ads conversion is built on `book_online` (Custom Event trigger, event name `book_online`) and set as primary on the campaigns.
- [ ] Optional: a variable for `link_location` if you want to split conversions by where the click happened.
- [ ] Keep `contact_enquiry` (`generate_lead`) as a secondary conversion if used.
- [ ] If the container fires GA4, tell us the measurement ID so the website's own GA4 field stays blank (no double counting).
- [ ] Check in Google Tag Assistant after the v1.5.0 deploy: a click on any Book button shows `book_online`.

Please do not make test bookings without telling the practice first: the portal takes real bookings.
