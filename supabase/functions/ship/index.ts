// Aymo Shop — envoi des colis aux sociétés de livraison algériennes.
// Actions: test | send | track | hubs (admin) · logos (public, idempotent).
import { createClient } from 'npm:@supabase/supabase-js@2'

type Kind = 'yalidine' | 'ecotrack' | 'noest' | 'maystro' | 'zr' | 'procolis' | 'zimou' | 'ecom'
interface Carrier { kind: Kind; name: string; base?: string; logo?: string }

export const CARRIERS: Record<string, Carrier> = {
  yalidine: { kind: 'yalidine', name: 'Yalidine', base: 'https://api.yalidine.app', logo: 'https://yalidine-express.com.dz/assets/img/yalidine-logo.png' },
  guepex: { kind: 'yalidine', name: 'Guepex', base: 'https://api.guepex.app', logo: 'https://guepex.app/app/assets/img/guepex-login-logo.jpg' },
  zr: { kind: 'zr', name: 'ZR Express', base: 'https://api.zrexpress.app', logo: 'https://zrexpress.dz/logo/logo-dark.svg' },
  procolis: { kind: 'procolis', name: 'ZR Express (Procolis)', base: 'https://procolis.com/api_v1', logo: 'https://zrexpress.dz/logo/logo-dark.svg' },
  noest: { kind: 'noest', name: 'NOEST Express', base: 'https://app.noest-dz.com', logo: 'https://noest-dz.com/assets/img/logo_colors_new.png' },
  maystro: { kind: 'maystro', name: 'Maystro Delivery', base: 'https://backend.maystro-delivery.com/api', logo: 'https://maystro-delivery.com/img/Maystro-blue-extonly.svg' },
  zimou: { kind: 'zimou', name: 'Zimou Express', base: 'https://zimou.express/api/v3', logo: 'https://zimou.express/storage/configuration_logo/G8HwF08LdNDMiKbG.png' },
  ecom: { kind: 'ecom', name: 'E-com Delivery', base: 'https://ecom-dz.com/api_v2', logo: 'https://www.ecom-dz.com/EC/logo-full.svg' },
  dhd: { kind: 'ecotrack', name: 'DHD Livraison', base: 'https://platform.dhd-dz.com', logo: 'https://dhd-dz.com/assets/img/logo.png' },
  conexlog: { kind: 'ecotrack', name: 'Conexlog', base: 'https://app.conexlog-dz.com', logo: 'https://conexlog-dz.com/assets/img/logo.png' },
  worldexpress: { kind: 'ecotrack', name: 'World Express', base: 'https://world-express.ecotrack.dz' },
  anderson: { kind: 'ecotrack', name: 'Anderson Delivery', base: 'https://anderson-ecommerce.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/anderson/images/login_logoctVbSeP.png' },
  rocket: { kind: 'ecotrack', name: 'Rocket Delivery', base: 'https://rocket.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/rocket/images/login_logogAux6nt.png' },
  msmgo: { kind: 'ecotrack', name: 'MSM Go', base: 'https://msmgo.ecotrack.dz' },
  speeddelivery: { kind: 'ecotrack', name: 'Speed Delivery', base: 'https://speeddelivery.ecotrack.dz' },
  swift: { kind: 'ecotrack', name: 'Swift Express', base: 'https://swift.ecotrack.dz' },
  e48hr: { kind: 'ecotrack', name: '48Hr Livraison', base: 'https://48hr.ecotrack.dz' },
  golivri: { kind: 'ecotrack', name: 'GOLIVRI', base: 'https://golivri.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/golivri/images/login_logoP2208XU.png' },
  rex: { kind: 'ecotrack', name: 'Rex Livraison', base: 'https://rex.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/rex/images/login_logoCu3Rwdm.png' },
  tsl: { kind: 'ecotrack', name: 'TSL Express', base: 'https://tsl.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/tsl/images/login_logoxDIzsCJ.png' },
  distazero: { kind: 'ecotrack', name: 'Distazero', base: 'https://distazero.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/distazero/images/login_logooI8OebS.png' },
  salva: { kind: 'ecotrack', name: 'Salva Delivery', base: 'https://salvadelivery.ecotrack.dz', logo: 'https://cdn1.ecotrack.dz/salvadelivery/images/login_logo6GOyzNz.png' },
  ecotrack_custom: { kind: 'ecotrack', name: 'Ecotrack (شركة أخرى)' },
}

const YAL_W: Record<number, string> = { 1: 'Adrar', 2: 'Chlef', 3: 'Laghouat', 4: 'Oum El Bouaghi', 5: 'Batna', 6: 'Béjaïa', 7: 'Biskra', 8: 'Béchar', 9: 'Blida', 10: 'Bouira', 11: 'Tamanrasset', 12: 'Tébessa', 13: 'Tlemcen', 14: 'Tiaret', 15: 'Tizi Ouzou', 16: 'Alger', 17: 'Djelfa', 18: 'Jijel', 19: 'Sétif', 20: 'Saïda', 21: 'Skikda', 22: 'Sidi Bel Abbès', 23: 'Annaba', 24: 'Guelma', 25: 'Constantine', 26: 'Médéa', 27: 'Mostaganem', 28: "M'Sila", 29: 'Mascara', 30: 'Ouargla', 31: 'Oran', 32: 'El Bayadh', 33: 'Illizi', 34: 'Bordj Bou Arreridj', 35: 'Boumerdès', 36: 'El Tarf', 37: 'Tindouf', 38: 'Tissemsilt', 39: 'El Oued', 40: 'Khenchela', 41: 'Souk Ahras', 42: 'Tipaza', 43: 'Mila', 44: 'Aïn Defla', 45: 'Naâma', 46: 'Aïn Témouchent', 47: 'Ghardaïa', 48: 'Relizane', 49: 'Timimoun', 50: 'Bordj Badji Mokhtar', 51: 'Ouled Djellal', 52: 'Béni Abbès', 53: 'In Salah', 54: 'In Guezzam', 55: 'Touggourt', 56: 'Djanet', 57: "El M'Ghair", 58: 'El Menia' }

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

class Fail extends Error {}

async function http(method: string, url: string, o: { headers?: Record<string, string>; json?: unknown; query?: Record<string, string | number> } = {}) {
  const u = new URL(url)
  for (const [k, v] of Object.entries(o.query || {})) u.searchParams.set(k, String(v))
  const r = await fetch(u, {
    method,
    headers: { Accept: 'application/json', ...(o.json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(o.headers || {}) },
    body: o.json !== undefined ? JSON.stringify(o.json) : undefined,
    signal: AbortSignal.timeout(25000),
    redirect: 'follow',
  })
  const text = await r.text()
  let body: any = null
  try { body = text ? JSON.parse(text) : null } catch { body = text }
  if (r.status === 401 || r.status === 403) throw new Fail(`المفاتيح غالطين ولا ما عندهمش الصلاحية (HTTP ${r.status})`)
  if (!r.ok) throw new Fail(`HTTP ${r.status}: ${errText(body)}`)
  return body
}
function errText(b: any): string {
  if (b == null) return ''
  if (typeof b === 'string') return b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)
  if (b.errors) return (Array.isArray(b.errors) ? b.errors.map((e: any) => e.description || e.message || JSON.stringify(e)).join(' · ') : JSON.stringify(b.errors)).slice(0, 300)
  if (b.error && typeof b.error === 'object') return String(b.error.message || b.error.code || JSON.stringify(b.error)).slice(0, 300)
  return String(b.message || b.detail || b.error || JSON.stringify(b)).slice(0, 300)
}

const norm = (s: string) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0600-\u06ff]/g, '')
function pick<T>(list: T[], names: string[], get: (x: T) => string[]): T | null {
  const ns = names.filter(Boolean).map(norm).filter(Boolean)
  for (const n of ns) { const f = list.find((x) => get(x).some((v) => norm(v) === n)); if (f) return f }
  for (const n of ns) { const f = list.find((x) => get(x).some((v) => { const m = norm(v); return m && (m.startsWith(n) || n.startsWith(m)) })); if (f) return f }
  return null
}

interface OD {
  ref: string; name: string; first: string; last: string; phone: string; wilaya: number
  commune: string; communeAr: string; address: string; office: boolean; product: string; qty: number; total: number; note: string
}
interface Result { tracking: string; label?: string | null; status?: string | null; warning?: string }
interface Acct { credentials: Record<string, string>; options: Record<string, any> }

function need(a: Acct, ...keys: string[]) {
  for (const k of keys) if (!a.credentials[k]) throw new Fail(`ناقص ${k} — دخلو في صفحة شركات التوصيل`)
}

// ───────────────────────── Yalidine / Guepex
const yal = {
  h: (a: Acct) => ({ 'X-API-ID': a.credentials.api_id, 'X-API-TOKEN': a.credentials.api_token }),
  async test(c: Carrier, a: Acct) { need(a, 'api_id', 'api_token'); await http('GET', `${c.base}/v1/wilayas/`, { headers: yal.h(a), query: { page_size: 1 } }); return 'متصل ✔' },
  async create(c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'api_id', 'api_token')
    const H = yal.h(a)
    let commune = o.commune
    let stopdesk: number | null = null
    if (o.office) {
      const r = await http('GET', `${c.base}/v1/centers/`, { headers: H, query: { wilaya_id: o.wilaya, page_size: 1000 } })
      const centers: any[] = r?.data || []
      if (!centers.length) throw new Fail('ما كاينش مكتب Stop desk تاع هاد الشركة في هاد الولاية')
      const ce = pick(centers, [o.commune, o.communeAr], (x) => [x.commune_name, x.name]) || centers[0]
      stopdesk = Number(ce.center_id); commune = ce.commune_name
    } else {
      const r = await http('GET', `${c.base}/v1/communes/`, { headers: H, query: { wilaya_id: o.wilaya, page_size: 1000 } })
      const m = pick<any>(r?.data || [], [o.commune, o.communeAr], (x) => [x.name])
      if (m) commune = m.name
    }
    const p: Record<string, unknown> = {
      order_id: o.ref, from_wilaya_name: YAL_W[Number(a.options.from_wilaya) || 16], firstname: o.first, familyname: o.last,
      contact_phone: o.phone, address: o.address, to_commune_name: commune, to_wilaya_name: YAL_W[o.wilaya],
      product_list: o.product, price: o.total, do_insurance: false, declared_value: o.total,
      length: 30, width: 20, height: 10, weight: 1, freeshipping: true, is_stopdesk: o.office, has_exchange: false,
    }
    if (stopdesk) p.stopdesk_id = stopdesk
    const r = await http('POST', `${c.base}/v1/parcels/`, { headers: H, json: [p] })
    const e = r?.[o.ref] || Object.values(r || {})[0] as any
    if (!e || e.success === false || e.success === 'false' || !e.tracking) throw new Fail(e?.message || errText(r))
    return { tracking: String(e.tracking), label: e.label || null }
  },
  async track(c: Carrier, a: Acct, t: string) {
    const r = await http('GET', `${c.base}/v1/parcels/${encodeURIComponent(t)}`, { headers: yal.h(a) })
    const d = Array.isArray(r?.data) ? r.data[0] : r?.data || r
    return { status: d?.last_status || null, label: d?.label || null }
  },
}

// ───────────────────────── Ecotrack (DHD, Conexlog, World Express …)
function ecoBase(c: Carrier, a: Acct) {
  const b = (c.base || String(a.options.base_url || '')).replace(/\/+$/, '')
  const host = (() => { try { return new URL(b).hostname } catch { return '' } })()
  if (!b.startsWith('https://') || !(host.endsWith('.ecotrack.dz') || c.base)) throw new Fail('رابط Ecotrack لازم يكون https://xxxx.ecotrack.dz')
  return b
}
const eco = {
  h: (a: Acct) => ({ Authorization: `Bearer ${a.credentials.token}` }),
  async test(c: Carrier, a: Acct) {
    need(a, 'token'); const b = ecoBase(c, a)
    await http('GET', `${b}/api/v1/get/wilayas`, { headers: eco.h(a), query: { api_token: a.credentials.token } })
    return 'متصل ✔'
  },
  async create(c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'token'); const b = ecoBase(c, a); const H = eco.h(a)
    let commune = o.commune
    try {
      const r = await http('GET', `${b}/api/v1/get/communes`, { headers: H, query: { api_token: a.credentials.token, wilaya_id: o.wilaya } })
      const list: any[] = Array.isArray(r) ? r : r?.data || Object.values(r || {})
      const pool = o.office ? list.filter((x) => Number(x.has_stop_desk) === 1) : list
      const m = pick(pool.length ? pool : list, [o.commune, o.communeAr], (x) => [x.nom, x.name])
      if (m) commune = m.nom || m.name
      else if (o.office && pool.length) commune = pool[0].nom || pool[0].name
    } catch (_) { /* on garde le nom tel quel */ }
    const q: Record<string, string | number> = {
      api_token: a.credentials.token, reference: o.ref, nom_client: o.name, telephone: o.phone, adresse: o.address,
      commune, code_wilaya: o.wilaya, montant: o.total, produit: o.product, quantite: o.qty, type: 1, stop_desk: o.office ? 1 : 0,
    }
    if (o.note) q.remarque = o.note
    const r = await http('POST', `${b}/api/v1/create/order`, { headers: H, query: q })
    if (!r?.success || !r?.tracking) throw new Fail(errText(r))
    const res: Result = { tracking: String(r.tracking) }
    if (a.options.auto_validate) {
      try { await http('POST', `${b}/api/v1/valid/order`, { headers: H, query: { api_token: a.credentials.token, tracking: res.tracking, ask_collection: 1 } }) }
      catch (e) { res.warning = 'الطرد تخلق بصح التأكيد (validation) ما مشاش: ' + (e as Error).message }
    }
    return res
  },
  async track(c: Carrier, a: Acct, t: string) {
    const b = ecoBase(c, a)
    const r = await http('GET', `${b}/api/v1/get/orders`, { headers: eco.h(a), query: { api_token: a.credentials.token, tracking: t } })
    const rows: any[] = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : []
    const d = rows.find((x) => String(x.tracking) === t)
    return { status: d?.status || d?.statut || null }
  },
}

// ───────────────────────── NOEST
const noest = {
  B: 'https://app.noest-dz.com',
  h: (a: Acct) => ({ Authorization: `Bearer ${a.credentials.api_token}` }),
  async test(_c: Carrier, a: Acct) { need(a, 'api_token', 'user_guid'); await http('GET', `${noest.B}/api/public/get/wilayas`, { headers: noest.h(a) }); return 'متصل ✔' },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'api_token', 'user_guid'); const H = noest.h(a)
    let commune = o.commune
    let station: string | null = null
    if (o.office) {
      const d = await http('GET', `${noest.B}/api/public/desks`, { headers: H })
      const desks: any[] = Object.values(d || {}).filter((x: any) => x && new RegExp(`^${o.wilaya}[A-Za-z]`).test(String(x.code)))
      if (!desks.length) throw new Fail('ما كاينش مكتب NOEST في هاد الولاية')
      const m = pick(desks, [o.commune, o.communeAr], (x) => [x.commune, x.name]) || desks[0]
      station = String(m.code); commune = m.commune || commune
    } else {
      try {
        const r = await http('GET', `${noest.B}/api/public/get/communes/${o.wilaya}`, { headers: H })
        const list: any[] = Array.isArray(r) ? r : Object.values(r || {})
        const m = pick(list, [o.commune, o.communeAr], (x) => [x.nom, x.name])
        if (m) commune = m.nom || m.name
      } catch (_) { /* nom tel quel */ }
    }
    const body: Record<string, unknown> = {
      user_guid: a.credentials.user_guid, reference: o.ref, client: o.name, phone: o.phone, adresse: o.address,
      wilaya_id: o.wilaya, commune, montant: o.total, produit: o.product, type_id: 1, poids: 1,
      stop_desk: o.office ? 1 : 0, can_open: a.options.can_open ? 1 : 0,
    }
    if (station) body.station_code = station
    if (o.note) body.remarque = o.note
    const r = await http('POST', `${noest.B}/api/public/create/order`, { headers: H, json: body })
    if (!r?.success || !r?.tracking) throw new Fail(errText(r))
    const res: Result = { tracking: String(r.tracking) }
    if (a.options.auto_validate !== false) {
      try { await http('POST', `${noest.B}/api/public/valid/order`, { headers: H, json: { user_guid: a.credentials.user_guid, tracking: res.tracking } }) }
      catch (e) { res.warning = 'الطرد راهو مسودة (ما تأكدش): ' + (e as Error).message }
    }
    return res
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const r = await http('POST', `${noest.B}/api/public/get/trackings/info`, { headers: noest.h(a), json: { user_guid: a.credentials.user_guid, trackings: [t] } })
    const e = r?.[t]
    const acts: any[] = e?.activity || []
    const last = acts.length ? acts[acts.length - 1] : null
    return { status: last?.event || e?.OrderInfo?.status || null }
  },
}

// ───────────────────────── Maystro
const may = {
  B: 'https://backend.maystro-delivery.com/api',
  h: (a: Acct) => ({ Authorization: `Token ${a.credentials.token}` }),
  async test(_c: Carrier, a: Acct) { need(a, 'token'); await http('GET', `${may.B}/shared/wilayas/`, { headers: may.h(a), query: { country: 1 } }); return 'متصل ✔' },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'token'); const H = may.h(a)
    const r = await http('GET', `${may.B}/shared/communes/`, { headers: H, query: { wilaya: o.wilaya } })
    const list: any[] = Array.isArray(r) ? r : r?.data || r?.results || []
    const m = pick(list, [o.commune, o.communeAr], (x) => [x.name, x.nom, x.name_ar])
    if (!m) throw new Fail(`البلدية "${o.commune}" ما لقيناهاش عند Maystro — صححها في الطلب`)
    const body: Record<string, unknown> = {
      source: 4, wilaya: o.wilaya, commune: Number(m.id), customer_phone: o.phone, customer_name: o.name,
      product_price: Math.round(o.total), delivery_type: o.office ? 2 : 1, express: false,
      products: [{ quantity: 1, logistical_description: o.product.slice(0, 250) }],
      external_order_id: o.ref, destination_text: o.address,
    }
    if (o.note) body.note_to_driver = o.note
    const d = await http('POST', `${may.B}/stores/orders/`, { headers: H, json: body })
    const t = d?.tracking || d?.display_id || d?.id
    if (!t) throw new Fail(errText(d))
    return { tracking: String(t) }
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const d = await http('GET', `${may.B}/stores/orders/${encodeURIComponent(t)}/`, { headers: may.h(a) })
    return { status: d?.status_display || (d?.status != null ? `status ${d.status}` : null) }
  },
}

// ───────────────────────── ZR Express (nouvelle plateforme)
const zr = {
  B: 'https://api.zrexpress.app/api/v1',
  h: (a: Acct) => ({ 'X-Tenant': a.credentials.tenant_id, 'X-Api-Key': a.credentials.api_key }),
  async test(_c: Carrier, a: Acct) { need(a, 'tenant_id', 'api_key'); await http('POST', `${zr.B}/workflows/search`, { headers: zr.h(a), json: { pageNumber: 1, pageSize: 1 } }); return 'متصل ✔' },
  async territories(a: Acct, level: string, parentId?: string) {
    const filters: any[] = [{ field: 'level', operator: 'eq', value: level }]
    if (parentId) filters.push({ field: 'parentId', operator: 'eq', value: parentId })
    const items: any[] = []
    for (let p = 1; p <= 10; p++) {
      const r = await http('POST', `${zr.B}/territories/search`, { headers: zr.h(a), json: { pageNumber: p, pageSize: 1000, advancedFilter: { logic: 'and', filters } } })
      items.push(...(r?.items || []))
      if (!r?.hasNext) break
    }
    return items
  },
  async hubs(a: Acct) {
    const r = await http('POST', `${zr.B}/hubs/search`, { headers: zr.h(a), json: { pageNumber: 1, pageSize: 500, includeServices: false } })
    return (r?.items || []) as any[]
  },
  async readyState(a: Acct): Promise<string | null> {
    try {
      const r = await http('POST', `${zr.B}/workflows/search`, { headers: zr.h(a), json: { pageNumber: 1, pageSize: 100 } })
      let found: string | null = null
      const walk = (x: any) => {
        if (found || !x || typeof x !== 'object') return
        if (!Array.isArray(x) && typeof x.id === 'string' && [x.name, x.code, x.key].some((v) => norm(String(v || '')) === 'readytodispatch')) { found = x.id; return }
        for (const v of Object.values(x)) walk(v)
      }
      walk(r)
      return found
    } catch { return null }
  },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'tenant_id', 'api_key'); const H = zr.h(a)
    const ws = await zr.territories(a, 'wilaya')
    const city = ws.find((x) => Number(x.code) === o.wilaya) || pick(ws, [YAL_W[o.wilaya]], (x) => [x.name])
    if (!city) throw new Fail('الولاية ما لقيناهاش عند ZR')
    const cs = await zr.territories(a, 'commune', city.id)
    const dist = pick(cs, [o.commune, o.communeAr], (x) => [x.name, x.nameArabic || ''])
    if (!dist) throw new Fail(`البلدية "${o.commune}" ما لقيناهاش عند ZR — صححها في الطلب`)
    const body: Record<string, unknown> = {
      customer: { customerId: crypto.randomUUID(), name: o.name.slice(0, 100), phone: { number1: '+213' + o.phone.replace(/^0/, '') } },
      deliveryAddress: { cityTerritoryId: city.id, districtTerritoryId: dist.id, street: o.address || null },
      orderedProducts: [{ productName: o.product.slice(0, 250), unitPrice: o.total, quantity: 1, stockType: 'none' }],
      deliveryType: o.office ? 'pickup-point' : 'home', description: o.product.slice(0, 250).padEnd(2, '.'), amount: o.total, externalId: o.ref,
    }
    if (o.office) {
      const hubs = (await zr.hubs(a)).filter((h) => h.isPickupPoint && h.address?.cityTerritoryId === city.id)
      if (!hubs.length) throw new Fail('ما كاينش مكتب ZR (Stop desk) في هاد الولاية')
      body.hubId = (hubs.find((h) => h.address?.districtTerritoryId === dist.id) || hubs[0]).id
    }
    const st = a.options.ready_to_dispatch === false ? null : await zr.readyState(a)
    if (st) body.stateId = st
    const r = await http('POST', `${zr.B}/parcels`, { headers: H, json: body })
    const id = r?.id
    if (!id) throw new Fail(errText(r))
    let tracking = String(id)
    try { const p = await http('GET', `${zr.B}/parcels/${id}`, { headers: H }); if (p?.trackingNumber) tracking = String(p.trackingNumber) } catch { /* id */ }
    return { tracking, warning: st ? undefined : 'الطرد دخل بحالة OrderReceived — بدلو لـ ReadyToDispatch من لوحة ZR' }
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const p = await http('GET', `${zr.B}/parcels/${encodeURIComponent(t)}`, { headers: zr.h(a) })
    return { status: p?.state?.name || p?.stateName || p?.status || null }
  },
}

// ───────────────────────── ZR Express (Procolis, ancienne plateforme)
const pro = {
  B: 'https://procolis.com/api_v1',
  h: (a: Acct) => ({ token: a.credentials.token, key: a.credentials.key }),
  async test(_c: Carrier, a: Acct) { need(a, 'token', 'key'); const r = await http('GET', `${pro.B}/token`, { headers: pro.h(a) }); return r?.Statut || 'متصل ✔' },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'token', 'key')
    const r = await http('POST', `${pro.B}/add_colis`, { headers: pro.h(a), json: { Colis: [{
      Tracking: o.ref, TypeLivraison: o.office ? '1' : '0', TypeColis: '0', Confrimee: '1', Client: o.name, MobileA: o.phone,
      Adresse: o.address, IDWilaya: String(o.wilaya).padStart(2, '0'), Commune: o.commune, Total: String(o.total),
      Note: o.note || '', TProduit: o.product, id_Externe: o.ref, Source: 'Aymo Shop',
    }] } })
    const c = r?.Colis?.[0]
    if (!c || c.MessageRetour !== 'Good') throw new Fail(c?.MessageRetour === 'Double Tracking' ? 'هاد الطلب راهو مبعوث من قبل' : (c?.MessageRetour || errText(r)))
    return { tracking: String(c.Tracking || o.ref) }
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const r = await http('POST', `${pro.B}/lire`, { headers: pro.h(a), json: { Colis: [{ Tracking: t }] } })
    const c = r?.Colis?.[0]
    return { status: c?.Situation || c?.Statut || null }
  },
}

// ───────────────────────── Zimou Express (zimou.express/api/v3)
const zim = {
  B: 'https://zimou.express/api/v3',
  h: (a: Acct) => ({ Authorization: `Bearer ${a.credentials.token}` }),
  async test(_c: Carrier, a: Acct) { need(a, 'token'); await http('GET', `${zim.B}/user`, { headers: zim.h(a) }); return 'متصل ✔' },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'token'); const H = zim.h(a)
    const body: Record<string, unknown> = {
      type: 'ecommerce', name: o.product.slice(0, 250), client_first_name: o.first, client_last_name: o.last,
      client_phone: o.phone, address: o.address || o.commune, order_id: o.ref, price: o.total, free_delivery: true,
      delivery_type: o.office ? 'Point relais' : String(a.options.home_type || 'Express'), wilaya: String(o.wilaya), commune: o.commune,
      can_be_opened: !!a.options.can_open, quantity_items: o.qty,
    }
    if (o.note) body.observation = o.note
    if (o.office) {
      const r = await http('GET', `${zim.B}/store-stopdesks`, { headers: H, query: { 'filter[wilaya_id]': o.wilaya } })
      const list: any[] = Array.isArray(r) ? r : r?.data || []
      if (!list.length) throw new Fail('ما كاينش Point relais تاع Zimou في هاد الولاية')
      const m = pick(list, [o.commune, o.communeAr], (x) => [x.commune_name, x.commune?.name, x.commune, x.name].filter((v) => typeof v === 'string')) || list[0]
      body.office_id = m.office_id ?? m.id
      const cn = m.commune_name || m.commune?.name
      if (typeof cn === 'string') body.commune = cn
    }
    const r = await http('POST', `${zim.B}/packages`, { headers: H, json: body })
    if (r && Number(r.error) === 1) throw new Fail(r.message || errText(r))
    const d = r?.data || r
    const t = d?.tracking_code || d?.id
    if (!t) throw new Fail(errText(r))
    return { tracking: String(t), label: d?.print_url || null, status: d?.status_name || null }
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const r = await http('GET', `${zim.B}/packages/status`, { headers: zim.h(a), query: { 'packages[]': t } })
    const rows: any[] = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : r?.data ? Object.values(r.data) : []
    const d = rows.find((x) => x?.tracking_code === t) || rows[0]
    return { status: d?.status_name || d?.status || null, label: d?.print_url || null }
  },
}

// ───────────────────────── E-com Delivery (ecom-dz.com/api_v2)
const ecm = {
  B: 'https://ecom-dz.com/api_v2',
  h: (a: Acct) => ({ 'X-API-Key': a.credentials.api_key, 'X-API-Token': a.credentials.api_token }),
  async test(_c: Carrier, a: Acct) { need(a, 'api_key', 'api_token'); await http('GET', `${ecm.B}/wilayas`, { headers: ecm.h(a) }); return 'متصل ✔' },
  async create(_c: Carrier, a: Acct, o: OD): Promise<Result> {
    need(a, 'api_key', 'api_token'); const H = ecm.h(a)
    const colis: Record<string, unknown> = {
      nom_complet: o.name.slice(0, 60), mobile_1: o.phone, id_wilaya: o.wilaya, total: o.total, stopdesk: o.office ? 1 : 0,
      article: o.product.slice(0, 250), quantite: 1, id_externe: o.ref.slice(0, 20),
    }
    if (o.address) colis.adresse = o.address.slice(0, 100)
    if (o.note) colis.note_fournisseur = o.note.slice(0, 255)
    if (a.options.auto_validate) colis.confirmee = 1
    if (o.office) {
      const r = await http('GET', `${ecm.B}/stopdesks`, { headers: H, query: { id_wilaya: o.wilaya } })
      const list: any[] = (Array.isArray(r) ? r : r?.data || []).filter((d: any) => d && d.code_stopdesk != null)
      if (!list.length) throw new Fail('ما كاينش Stop desk تاع E-com في هاد الولاية')
      const m = pick(list, [o.commune, o.communeAr], (x) => [x.commune, x.nom_bureau].filter((v) => typeof v === 'string')) || list[0]
      colis.code_stopdesk = String(m.code_stopdesk)
    } else {
      const r = await http('GET', `${ecm.B}/communes`, { headers: H, query: { id_wilaya: o.wilaya } })
      const list: any[] = (Array.isArray(r) ? r : r?.data || []).filter((c: any) => c && c.livrable !== false)
      const m = pick(list, [o.commune, o.communeAr], (x) => [x.commune, x.nom].filter((v) => typeof v === 'string'))
      if (!m) throw new Fail(`البلدية "${o.commune}" ما يوصلوش ليها E-com ولا ما لقيناهاش`)
      colis.commune = m.commune || m.nom
    }
    const r = await http('POST', `${ecm.B}/colis`, { headers: H, json: [colis] })
    const line = Array.isArray(r?.resultats) ? r.resultats[0] : null
    if (!line) throw new Fail(errText(r))
    if (line.ok !== true) throw new Fail(line.erreur || line.code || 'E-com رفضو الطرد')
    if (!line.tracking) throw new Fail(errText(r))
    return { tracking: String(line.tracking), warning: a.options.auto_validate ? undefined : 'الطرد راهو "En Préparation" — أكدو من لوحة E-com ولا فعّل التأكيد الأوتوماتيكي' }
  },
  async track(_c: Carrier, a: Acct, t: string) {
    const d = await http('GET', `${ecm.B}/colis/${encodeURIComponent(t)}`, { headers: ecm.h(a) })
    const x = d?.data || d
    return { status: [x?.situation, x?.etat_logistique].filter(Boolean).join(' · ') || null }
  },
}

const IMPL: Record<Kind, { test: Function; create: Function; track: Function }> = { yalidine: yal, ecotrack: eco, noest, maystro: may, zr, procolis: pro, zimou: zim, ecom: ecm }

// ───────────────────────── logos → Storage (media/carriers/<key>)
async function syncLogos(svc: any, force: boolean) {
  const { data: have } = await svc.storage.from('media').list('carriers', { limit: 200 })
  const exists = new Set((have || []).map((f: any) => f.name))
  const report: Record<string, string> = {}
  for (const [key, c] of Object.entries(CARRIERS)) {
    if (!force && exists.has(key)) { report[key] = 'exists'; continue }
    let url = c.logo
    try {
      if (!url && c.base && c.base.includes('ecotrack.dz')) {
        const html = await (await fetch(c.base + '/login', { signal: AbortSignal.timeout(15000) })).text()
        url = html.match(/https:\/\/cdn1\.ecotrack\.dz\/[^"'\s)]+login_logo[^"'\s)]+/)?.[0]
      }
      if (!url) { report[key] = 'no-logo'; continue }
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } })
      const type = r.headers.get('content-type') || ''
      if (!r.ok || !type.startsWith('image/')) { report[key] = `fail ${r.status} ${type}`; continue }
      const buf = new Uint8Array(await r.arrayBuffer())
      if (buf.length > 1_500_000) { report[key] = 'too-big'; continue }
      const { error } = await svc.storage.from('media').upload(`carriers/${key}`, buf, { contentType: type.split(';')[0], upsert: true, cacheControl: '604800' })
      report[key] = error ? 'upload ' + error.message : 'ok'
    } catch (e) { report[key] = 'err ' + (e as Error).message }
  }
  return report
}

function itemsText(items: any[]): { text: string; qty: number } {
  let qty = 0
  const text = (items || []).map((it) => {
    qty += Number(it.qty) || 1
    const opts = Object.values(it.options || {}).join(' / ')
    return `${it.title}${opts ? ' (' + opts + ')' : ''} x${it.qty}`
  }).join(' + ')
  return { text: text.slice(0, 250) || 'Vêtements', qty: qty || 1 }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = Deno.env.get('SUPABASE_URL')!
  const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  let body: any = {}
  try { body = await req.json() } catch { /* vide */ }
  const action = String(body.action || '')

  try {
    if (action === 'logos') return out({ ok: true, report: await syncLogos(svc, false) })

    // ── admin seulement
    const auth = req.headers.get('Authorization') || ''
    const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } })
    const { data: isAdmin } = await user.rpc('is_admin')
    if (isAdmin !== true) return out({ ok: false, error: 'FORBIDDEN' }, 403)

    if (action === 'logos_force') return out({ ok: true, report: await syncLogos(svc, true) })

    const loadAcct = async (key: string) => {
      const c = CARRIERS[key]
      if (!c) throw new Fail('شركة ما نعرفوهاش')
      const { data } = await svc.from('shipping_accounts').select('*').eq('carrier', key).maybeSingle()
      if (!data) throw new Fail(`${c.name} ماشي مربوطة — دخل المفاتيح في صفحة شركات التوصيل`)
      return { c, a: { credentials: data.credentials || {}, options: data.options || {} } as Acct, enabled: data.enabled }
    }

    if (action === 'test') {
      const { c, a } = await loadAcct(body.carrier)
      let res: { ok: boolean; msg: string }
      try { res = { ok: true, msg: await IMPL[c.kind].test(c, a) } } catch (e) { res = { ok: false, msg: (e as Error).message } }
      await svc.from('shipping_accounts').update({ last_test: { ...res, at: new Date().toISOString() } }).eq('carrier', body.carrier)
      return out(res)
    }

    if (action === 'hubs') {
      const { a } = await loadAcct('zr')
      const hubs = await zr.hubs(a)
      return out({ ok: true, hubs: hubs.map((h) => ({ id: h.id, name: h.name, pickup: !!h.isPickupPoint })) })
    }

    if (action === 'send') {
      const ids: number[] = (body.order_ids || []).map(Number).filter(Boolean).slice(0, 50)
      if (!ids.length) throw new Fail('ما اخترتش حتى طلب')
      const { c, a, enabled } = await loadAcct(body.carrier)
      if (!enabled) throw new Fail(`${c.name} راهي موقفة`)
      const { data: orders } = await svc.from('orders').select('*').in('id', ids)
      const results: any[] = []
      for (const o of orders || []) {
        try {
          if (o.tracking && !body.force) throw new Fail(`راهو مبعوث من قبل (${o.tracking})`)
          if (['cancelled', 'returned', 'delivered'].includes(o.status)) throw new Fail('حالة الطلب ما تسمحش بالإرسال')
          const parts = String(o.customer_name || '').trim().split(/\s+/)
          const { data: cm } = await svc.from('communes').select('name_ar').eq('wilaya_code', o.wilaya_code).eq('name_fr', o.commune_fr || '').maybeSingle()
          const it = itemsText(o.items)
          const od: OD = {
            ref: `AYMO-${o.id}`, name: o.customer_name, first: parts[0] || o.customer_name, last: parts.slice(1).join(' ') || parts[0] || '-',
            phone: String(o.phone).replace(/\D/g, '').replace(/^213/, '0'), wilaya: Number(o.wilaya_code),
            commune: o.commune_fr || o.commune || '', communeAr: cm?.name_ar || o.commune || '',
            address: (o.address || o.commune_fr || o.commune || '').slice(0, 250), office: o.delivery_type === 'office',
            product: it.text, qty: it.qty, total: Math.round(Number(o.total) || 0), note: String(o.customer_note || '').slice(0, 250),
          }
          if (!od.commune) throw new Fail('البلدية فارغة — زيدها في الطلب')
          const r: Result = await IMPL[c.kind].create(c, a, od)
          const upd: Record<string, unknown> = {
            carrier: body.carrier, tracking: r.tracking, label_url: r.label || null, shipped_at: new Date().toISOString(),
            ship_error: r.warning || null, carrier_status: r.status || 'تبعث',
          }
          if (['new', 'confirmed', 'no_answer'].includes(o.status)) upd.status = 'shipped'
          await svc.from('orders').update(upd).eq('id', o.id)
          results.push({ id: o.id, ok: true, tracking: r.tracking, warning: r.warning })
        } catch (e) {
          const msg = (e as Error).message
          await svc.from('orders').update({ ship_error: msg }).eq('id', o.id)
          results.push({ id: o.id, ok: false, error: msg })
        }
      }
      return out({ ok: true, results })
    }

    if (action === 'track') {
      const { data: o } = await svc.from('orders').select('id, carrier, tracking').eq('id', Number(body.order_id)).maybeSingle()
      if (!o?.tracking || !o.carrier) throw new Fail('هاد الطلب ما تبعثش لحتى شركة')
      const { c, a } = await loadAcct(o.carrier)
      const r = await IMPL[c.kind].track(c, a, o.tracking)
      const upd: Record<string, unknown> = { carrier_status: r.status || 'ما كاين حتى تحديث' }
      if (r.label) upd.label_url = r.label
      await svc.from('orders').update(upd).eq('id', o.id)
      return out({ ok: true, ...r })
    }

    return out({ ok: false, error: 'BAD_ACTION' }, 400)
  } catch (e) {
    return out({ ok: false, error: (e as Error).message }, e instanceof Fail ? 200 : 500)
  }
})
