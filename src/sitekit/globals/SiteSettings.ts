import type { GlobalConfig } from 'payload'
import { adminFieldOnly, adminOrEditor } from '../access'
import { touchSiteGlobal } from '../hooks/touchSite'

const gya = { read: adminFieldOnly, update: adminFieldOnly }
const gyaUpdate = { update: adminFieldOnly }

/**
 * Practice details and site switches. Mirrors site.config.mjs (the approved defaults): the build merges
 * these on top (content/site-settings.json), and every page, the footer, the structured data and the
 * sitemap follow. Fields marked GYA are hidden from the practice.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  access: { read: adminOrEditor, update: adminOrEditor },
  hooks: { afterChange: [touchSiteGlobal] },
  fields: [
    { name: 'name', type: 'text', label: 'Practice name' },
    { name: 'phone', type: 'text', label: 'Phone' },
    { name: 'publicEmail', type: 'email', label: 'Email' },
    { name: 'streetAddress', type: 'text', label: 'Street address' },
    { name: 'locality', type: 'text', label: 'Suburb or town' },
    { name: 'region', type: 'text', label: 'State', access: gyaUpdate },
    { name: 'postcode', type: 'text', label: 'Postcode' },
    { name: 'postalAddress', type: 'text', label: 'Postal address' },
    { name: 'mapsUrl', type: 'text', label: 'Google Maps link' },
    { name: 'hours', type: 'array', label: 'Opening hours', fields: [{ name: 'line', type: 'text', required: true }] },
    { name: 'hoursSchema', type: 'array', label: 'Opening hours for Google', access: gya, fields: [{ name: 'line', type: 'text', required: true }] },
    { name: 'openingDate', type: 'text', label: 'Opening date' },
    {
      name: 'socials', type: 'group', label: 'Social links',
      fields: [
        { name: 'instagram', type: 'text' },
        { name: 'facebook', type: 'text' },
        { name: 'google', type: 'text', label: 'Google Business Profile' },
      ],
    },
    { name: 'bookingUrl', type: 'text', label: 'Booking link' },
    { name: 'healthFunds', type: 'textarea', label: 'Health funds and HICAPS' },
    // GYA only
    { name: 'siteUrl', type: 'text', label: 'Website address', access: gya },
    { name: 'preOpening', type: 'checkbox', label: 'Opening soon mode', access: gya },
    // v1.5.0: the opening day and which mode is in force (src/lib/opening.ts). No defaults on purpose: until saved,
    // the columns are empty and site.config.mjs decides (the build fills the opening day in while it is blank).
    {
      name: 'openingDay', type: 'text', label: 'Opening day', access: gya,
      validate: (v: unknown) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) && !Number.isNaN(Date.parse(String(v)))) || 'Use a date like 2026-12-16.',
    },
    {
      name: 'openingMode', type: 'select', label: 'Opening mode', access: gya,
      options: [
        { label: 'Automatic, by the opening day', value: 'auto' },
        { label: 'Opening soon', value: 'soon' },
        { label: 'Open', value: 'open' },
      ],
    },
    // v1.4.0. No default on purpose: until GYA saves a choice the column is empty and site.config.mjs decides.
    { name: 'onlineBooking', type: 'checkbox', label: 'Online booking buttons', access: gya },
    { name: 'emailActive', type: 'checkbox', label: 'Email address is working', access: gya },
    { name: 'paymentAccepted', type: 'array', access: gya, fields: [{ name: 'line', type: 'text', required: true }] },
    { name: 'formRecipients', type: 'array', label: 'Form emails go to', access: gya, fields: [{ name: 'email', type: 'email', required: true }] },
    {
      name: 'tracking', type: 'group', access: gya,
      fields: [
        { name: 'ga4', type: 'text', label: 'GA4 measurement ID' },
        { name: 'metaPixel', type: 'text', label: 'Meta Pixel ID' },
        {
          name: 'gtmId', type: 'text', label: 'Google Tag Manager ID',
          validate: (v: unknown) => !v || /^GTM-[A-Z0-9]+$/.test(String(v).trim()) || 'Use the container ID from Google Tag Manager, for example GTM-ML7789N3.',
        },
        {
          name: 'gscVerification', type: 'text', label: 'Google Search Console verification',
          validate: (v: unknown) => !v || /^[A-Za-z0-9_-]{20,100}$/.test(String(v).trim()) || 'Use the content value from the Search Console HTML tag (letters, numbers, - and _).',
        },
      ],
    },
    {
      name: 'features', type: 'group', access: gya,
      fields: [
        { name: 'blog', type: 'checkbox', label: 'Blog', defaultValue: false },
        { name: 'beforeAfter', type: 'checkbox', label: 'Before and after gallery', defaultValue: false },
      ],
    },
  ],
}
