/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from './supabase'
import type { Pixel } from './types'

declare global {
  interface Window { fbq?: any; _fbq?: any; ttq?: any; TiktokAnalyticsObject?: string; snaptr?: any; dataLayer?: any[]; gtag?: any }
}

let pixels: Pixel[] = []
let usdRate = 265
let ready: Promise<void> | null = null
const debug = () => localStorage.getItem('aymo_pixel_debug') === '1'
const log = (...a: unknown[]) => { if (debug()) console.log('%c[pixel]', 'color:#c9a24a;font-weight:bold', ...a) }

function script(src: string) {
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

function loadMeta(ids: string[]) {
  if (!window.fbq) {
    const n: any = function (...args: any[]) { n.callMethod ? n.callMethod(...args) : n.queue.push(args) }
    window.fbq = n; window._fbq = n
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []
    script('https://connect.facebook.net/en_US/fbevents.js')
  }
  ids.forEach((id) => window.fbq('init', id))
}

function loadTikTok(ids: string[]) {
  if (!window.ttq) {
    const w = window as any
    w.TiktokAnalyticsObject = 'ttq'
    const ttq: any = (w.ttq = w.ttq || [])
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
    ttq.setAndDefer = (t: any, e: string) => { t[e] = (...a: any[]) => { t.push([e, ...a]) } }
    ttq.methods.forEach((m: string) => ttq.setAndDefer(ttq, m))
    ttq.instance = (t: string) => { const e = ttq._i[t] || []; ttq.methods.forEach((m: string) => ttq.setAndDefer(e, m)); return e }
    ttq._i = {}; ttq._t = {}; ttq._o = {}
    ttq.load = (e: string) => {
      const r = 'https://analytics.tiktok.com/i18n/pixel/events.js'
      ttq._i[e] = []; ttq._i[e]._u = r; ttq._t[e] = +new Date(); ttq._o[e] = {}
      script(r + '?sdkid=' + e + '&lib=ttq')
    }
  }
  ids.forEach((id) => window.ttq.load(id))
}

function loadSnap(ids: string[]) {
  if (!window.snaptr) {
    const a: any = function (...args: any[]) { a.handleRequest ? a.handleRequest(...args) : a.queue.push(args) }
    a.queue = []
    window.snaptr = a
    script('https://sc-static.net/scevent.min.js')
  }
  ids.forEach((id) => window.snaptr('init', id, {}))
}

function loadGoogle(ids: string[]) {
  if (!window.gtag) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments)
    }
    window.gtag('js', new Date())
    script('https://www.googletagmanager.com/gtag/js?id=' + ids[0])
  }
  ids.forEach((id) => window.gtag('config', id))
}

export function initPixels() {
  ready ??= (async () => {
    const [{ data: px }, { data: s }] = await Promise.all([
      supabase.from('pixels').select('*').eq('enabled', true),
      supabase.from('settings').select('usd_rate').eq('id', 1).single(),
    ])
    pixels = (px as Pixel[]) || []
    usdRate = Number(s?.usd_rate) || 265
    const by = (p: Pixel['platform']) => [...new Set(pixels.filter((x) => x.platform === p).map((x) => x.pixel_id))]
    try {
      if (by('meta').length) loadMeta(by('meta'))
      if (by('tiktok').length) loadTikTok(by('tiktok'))
      if (by('snap').length) loadSnap(by('snap'))
      if (by('google').length) loadGoogle(by('google'))
    } catch (e) { console.warn('pixel init', e) }
    log('loaded', pixels.map((p) => p.platform + ':' + p.pixel_id))
  })()
  return ready
}

function value(px: Pixel, dzd: number) {
  return px.currency === 'USD' ? Math.round((dzd / usdRate) * 100) / 100 : dzd
}

export interface ContentInfo { id: number | string; name: string; price: number; qty?: number }
const contents = (c: ContentInfo[]) => c.map((x) => ({ id: String(x.id), quantity: x.qty || 1, item_price: x.price }))

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export async function trackPageView() {
  await initPixels()
  for (const px of pixels) {
    try {
      if (px.platform === 'meta') window.fbq?.('trackSingle', px.pixel_id, 'PageView')
      if (px.platform === 'tiktok') window.ttq?.instance(px.pixel_id).page()
      if (px.platform === 'snap') window.snaptr?.('track', 'PAGE_VIEW')
      if (px.platform === 'google') window.gtag?.('event', 'page_view', { send_to: px.pixel_id })
    } catch { /* ignore */ }
  }
  log('PageView', location.hash || location.pathname)
}

export async function trackViewContent(c: ContentInfo) {
  await initPixels()
  for (const px of pixels) {
    const v = value(px, c.price)
    try {
      if (px.platform === 'meta') window.fbq?.('trackSingle', px.pixel_id, 'ViewContent', { content_ids: [String(c.id)], content_name: c.name, content_type: 'product', value: v, currency: px.currency })
      if (px.platform === 'tiktok') window.ttq?.instance(px.pixel_id).track('ViewContent', { contents: [{ content_id: String(c.id), content_name: c.name, content_type: 'product', price: v, quantity: 1 }], value: v, currency: px.currency })
      if (px.platform === 'snap') window.snaptr?.('track', 'VIEW_CONTENT', { item_ids: [String(c.id)], price: v, currency: px.currency })
      if (px.platform === 'google') window.gtag?.('event', 'view_item', { send_to: px.pixel_id, value: v, currency: px.currency, items: [{ id: String(c.id), name: c.name }] })
    } catch { /* ignore */ }
  }
  log('ViewContent', c)
}

export async function trackInitiateCheckout(c: ContentInfo[], total: number) {
  await initPixels()
  const num = c.reduce((a, x) => a + (x.qty || 1), 0)
  for (const px of pixels) {
    const v = value(px, total)
    try {
      if (px.platform === 'meta') window.fbq?.('trackSingle', px.pixel_id, 'InitiateCheckout', { content_ids: c.map((x) => String(x.id)), content_type: 'product', contents: contents(c), num_items: num, value: v, currency: px.currency })
      if (px.platform === 'tiktok') window.ttq?.instance(px.pixel_id).track('InitiateCheckout', { contents: c.map((x) => ({ content_id: String(x.id), content_name: x.name, quantity: x.qty || 1, price: value(px, x.price) })), value: v, currency: px.currency })
      if (px.platform === 'snap') window.snaptr?.('track', 'START_CHECKOUT', { item_ids: c.map((x) => String(x.id)), number_items: num, price: v, currency: px.currency })
      if (px.platform === 'google') window.gtag?.('event', 'begin_checkout', { send_to: px.pixel_id, value: v, currency: px.currency })
    } catch { /* ignore */ }
  }
  log('InitiateCheckout', total, c)
}

export interface PurchaseInfo { order_id: number; event_id: string; total: number; phone: string; items: ContentInfo[] }

/** fires once per order, even if the thank-you page is reloaded */
export async function trackPurchase(p: PurchaseInfo) {
  const fired: number[] = JSON.parse(localStorage.getItem('aymo_fired') || '[]')
  if (fired.includes(p.order_id)) { log('Purchase already sent for', p.order_id); return }
  localStorage.setItem('aymo_fired', JSON.stringify([...fired, p.order_id].slice(-50)))
  await initPixels()
  const ph = '213' + p.phone.replace(/^0/, '')
  const num = p.items.reduce((a, x) => a + (x.qty || 1), 0)
  let phoneHash = ''
  try { phoneHash = await sha256('+' + ph) } catch { /* no crypto.subtle */ }
  for (const px of pixels) {
    const v = value(px, p.total)
    try {
      if (px.platform === 'meta') {
        window.fbq?.('init', px.pixel_id, { ph, country: 'dz' })
        window.fbq?.('trackSingle', px.pixel_id, 'Purchase', { content_ids: p.items.map((x) => String(x.id)), content_type: 'product', contents: contents(p.items), num_items: num, value: v, currency: px.currency, order_id: String(p.order_id) }, { eventID: p.event_id })
      }
      if (px.platform === 'tiktok') {
        const t = window.ttq?.instance(px.pixel_id)
        if (phoneHash) t?.identify({ phone_number: phoneHash })
        t?.track(px.purchase_event || 'CompletePayment', { contents: p.items.map((x) => ({ content_id: String(x.id), content_name: x.name, quantity: x.qty || 1, price: value(px, x.price) })), content_type: 'product', value: v, currency: px.currency, order_id: String(p.order_id) }, { event_id: p.event_id })
      }
      if (px.platform === 'snap') window.snaptr?.('track', 'PURCHASE', { item_ids: p.items.map((x) => String(x.id)), number_items: num, price: v, currency: px.currency, transaction_id: String(p.order_id), client_dedup_id: p.event_id })
      if (px.platform === 'google') window.gtag?.('event', 'conversion', { send_to: px.pixel_id + '/' + (px.conversion_label || ''), value: v, currency: px.currency, transaction_id: String(p.order_id) })
    } catch { /* ignore */ }
  }
  log('Purchase', p)
}

/** where the visitor came from (ads click ids, utm, referrer), kept for the session */
export function orderSource() {
  const saved = sessionStorage.getItem('aymo_src')
  if (saved) return saved
  const q = new URLSearchParams(location.search || (location.hash.split('?')[1] ?? ''))
  const parts: string[] = []
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) if (q.get(k)) parts.push(`${k.replace('utm_', '')}=${q.get(k)}`)
  if (q.get('fbclid')) parts.push('facebook (fbclid)')
  if (q.get('ttclid')) parts.push('tiktok (ttclid)')
  if (q.get('ScCid')) parts.push('snapchat')
  if (q.get('gclid')) parts.push('google (gclid)')
  if (!parts.length && document.referrer && !document.referrer.includes(location.host)) {
    try { parts.push(new URL(document.referrer).hostname) } catch { /* ignore */ }
  }
  const src = parts.join(' · ') || 'direct'
  sessionStorage.setItem('aymo_src', src)
  return src
}
