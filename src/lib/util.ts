import type { Offer, Product, ProductOption, Variant } from './types'

const nf = new Intl.NumberFormat('fr-DZ')
/** "2 900 دج", wrapped so it never flips inside Arabic text */
export function da(n: number | null | undefined) {
  return '\u2066' + nf.format(Math.round(Number(n) || 0)) + '\u00a0دج\u2069'
}

export function slugify(s: string) {
  const map: Record<string, string> = { à: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', î: 'i', ï: 'i', ô: 'o', ö: 'o', ù: 'u', û: 'u', ü: 'u', ç: 'c' }
  const out = s.toLowerCase().trim().replace(/[àâäéèêëîïôöùûüç]/g, (c) => map[c] || c)
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '')
  return out || 'produit-' + Date.now().toString(36)
}

const COLORS: Record<string, string> = {
  'أسود': '#111111', 'اسود': '#111111', noir: '#111111', black: '#111111',
  'أبيض': '#ffffff', 'ابيض': '#ffffff', blanc: '#ffffff', white: '#ffffff',
  'رمادي': '#9ca3af', gris: '#9ca3af', grey: '#9ca3af', gray: '#9ca3af',
  'بيج': '#e3d2b4', beige: '#e3d2b4', 'كريمي': '#f3ead6', creme: '#f3ead6', cream: '#f3ead6',
  'بني': '#6b4226', marron: '#6b4226', brown: '#6b4226', camel: '#c19a6b', 'كامل': '#c19a6b',
  'كحلي': '#1e2a4a', marine: '#1e2a4a', navy: '#1e2a4a', 'أزرق': '#2563eb', 'ازرق': '#2563eb', bleu: '#2563eb', blue: '#2563eb',
  'سماوي': '#7dd3fc', 'أخضر': '#16a34a', 'اخضر': '#16a34a', vert: '#16a34a', green: '#16a34a', kaki: '#6b7044', khaki: '#6b7044', 'كاكي': '#6b7044', 'زيتي': '#556b2f', olive: '#556b2f',
  'أحمر': '#dc2626', 'احمر': '#dc2626', rouge: '#dc2626', red: '#dc2626', bordeaux: '#6d1a2a', 'بوردو': '#6d1a2a', 'عنابي': '#6d1a2a',
  'أصفر': '#facc15', jaune: '#facc15', yellow: '#facc15', 'ذهبي': '#c9a24a', or: '#c9a24a', gold: '#c9a24a', 'فضي': '#c0c0c0', argent: '#c0c0c0',
  'وردي': '#f9a8d4', rose: '#f9a8d4', pink: '#f9a8d4', 'برتقالي': '#f97316', orange: '#f97316', 'بنفسجي': '#7c3aed', violet: '#7c3aed',
}
export function colorHex(name: string) {
  const k = name.trim().toLowerCase()
  return COLORS[k] || COLORS[name.trim()] || '#cccccc'
}

export function variantKey(opts: Record<string, string>) {
  return Object.keys(opts).sort().map((k) => k + '=' + opts[k]).join('&')
}

/** every combination of option values */
export function combos(options: ProductOption[]): Record<string, string>[] {
  const opts = options.filter((o) => o.name.trim() && o.values.length)
  let out: Record<string, string>[] = [{}]
  for (const o of opts) out = out.flatMap((c) => o.values.map((v) => ({ ...c, [o.name.trim()]: v })))
  return opts.length ? out : []
}

export function activeVariants(p: Product) {
  return (p.variants || []).filter((v) => v.active)
}
export function findVariant(p: Product, sel: Record<string, string>): Variant | undefined {
  const k = variantKey(sel)
  return activeVariants(p).find((v) => variantKey(v.options) === k)
}
export function variantAvailable(p: Product, v: Variant | undefined) {
  if (!v || !v.active) return false
  return !p.track_stock || v.stock > 0
}
export function inStock(p: Product) {
  const vs = activeVariants(p)
  if (vs.length) return vs.some((v) => variantAvailable(p, v))
  return !p.track_stock || p.stock > 0
}
export function unitPrice(p: Product, v?: Variant) {
  return v?.price ?? p.price
}
export function priceRange(p: Product) {
  const vs = activeVariants(p)
  const ps = vs.length ? vs.map((v) => v.price ?? p.price) : [p.price]
  return [Math.min(...ps), Math.max(...ps)]
}

/** best total for `qty` pieces of a product with quantity offers (greedy, same as the server) */
export function offerTotal(offers: Offer[], unit: number, qty: number, normal = unit * qty) {
  if (!offers?.length) return normal
  let left = qty, sum = 0
  for (const o of [...offers].sort((a, b) => b.qty - a.qty)) {
    while (o.qty >= 1 && left >= o.qty) { sum += o.price; left -= o.qty }
  }
  return Math.min(normal, sum + left * unit)
}

export function normalizePhone(s: string) {
  let p = s.replace(/[^\d+]/g, '')
  if (p.startsWith('+213')) p = '0' + p.slice(4)
  if (p.startsWith('00213')) p = '0' + p.slice(5)
  return p
}
export function validPhone(s: string) {
  const p = normalizePhone(s)
  return /^0[567]\d{8}$/.test(p) || /^0\d{8}$/.test(p)
}

export const ORDER_ERRORS: Record<string, string> = {
  INVALID_PHONE: 'رقم الهاتف ماشي صحيح',
  INVALID_NAME: 'اكتب الاسم الكامل',
  INVALID_COMMUNE: 'اكتب البلدية',
  INVALID_WILAYA: 'اختار الولاية',
  INVALID_DELIVERY: 'اختار طريقة التوصيل',
  DELIVERY_UNAVAILABLE: 'التوصيل بهاد الطريقة ماشي متوفر لهاد الولاية',
  TOO_MANY_ORDERS: 'بعثت بزاف طلبات، استنى شوية وعاود',
  INVALID_ITEMS: 'اختار المنتج',
  INVALID_QTY: 'الكمية ماشي صحيحة',
  PRODUCT_UNAVAILABLE: 'هاد المنتج ماشي متوفر دروك',
  VARIANT_REQUIRED: 'اختار المقاس / اللون',
  OUT_OF_STOCK: 'هاد الاختيار كمل من المخزون',
  INVALID_ADDRESS: 'اكتب العنوان',
  MISSING_FIELD: 'كمّل الخانات اللازمة',
}
export function orderError(msg: string) {
  const code = Object.keys(ORDER_ERRORS).find((k) => msg.includes(k))
  return code ? ORDER_ERRORS[code] : 'صرا مشكل، عاود جرّب'
}

export function waLink(num: string | null | undefined, text = '') {
  if (!num) return null
  let n = num.replace(/\D/g, '')
  if (n.startsWith('0')) n = '213' + n.slice(1)
  return `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}`
}

/** contrast text color for a background */
export function contrast(hex: string) {
  const h = hex.replace('#', '')
  if (h.length < 6) return '#ffffff'
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#111111' : '#ffffff'
}
export function luminance(hex: string) {
  return contrast(hex) === '#111111' ? 1 : 0
}

export function isNew(created: string) {
  return Date.now() - new Date(created).getTime() < 21 * 864e5
}
