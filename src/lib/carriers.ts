import { supabase } from './supabase'

export interface CarrierField { key: string; label: string; ph?: string }
export interface CarrierOpt { key: string; label: string; type: 'bool' | 'wilaya' | 'url'; def?: boolean; hint?: string }
export interface CarrierMeta {
  key: string
  name: string
  color: string
  /** fond de la tuile du logo (certains logos sont blancs) */
  tile?: string
  logo: boolean
  site: string
  group: 'top' | 'ecotrack'
  fields: CarrierField[]
  opts?: CarrierOpt[]
  help: string
}

const ECO_FIELDS: CarrierField[] = [{ key: 'token', label: 'API Token', ph: 'eyJ0…' }]
const ECO_OPTS: CarrierOpt[] = [{ key: 'auto_validate', label: 'أكد الطرد مباشرة (يطلب الرماساج)', type: 'bool', def: false, hint: 'إذا ما فعلتهاش، الطرد يبقى "في التحضير" حتى تأكدو من لوحة الشركة' }]
const ECO_HELP = 'في لوحة الشركة (Ecotrack): الإعدادات ← API ← انسخ الـ Token.'

export const CARRIERS: CarrierMeta[] = [
  { key: 'yalidine', name: 'Yalidine', color: '#d62d2e', logo: true, site: 'yalidine.com', group: 'top',
    fields: [{ key: 'api_id', label: 'API ID' }, { key: 'api_token', label: 'API Token' }],
    opts: [{ key: 'from_wilaya', label: 'ولاية الإرسال (منين تبعث)', type: 'wilaya' }],
    help: 'في لوحة Yalidine: Développement ← Gestion API ← انسخ API ID و API Token.' },
  { key: 'zr', name: 'ZR Express', color: '#ffcb05', tile: '#0a0a0a', logo: true, site: 'zrexpress.dz', group: 'top',
    fields: [{ key: 'tenant_id', label: 'Tenant ID (X-Tenant)' }, { key: 'api_key', label: 'API Key (X-Api-Key)' }],
    opts: [{ key: 'ready_to_dispatch', label: 'خلي الطرد "جاهز للإرسال" مباشرة', type: 'bool', def: true }],
    help: 'المنصة الجديدة (zrexpress.app): الإعدادات ← API ← Tenant ID و API Key.' },
  { key: 'procolis', name: 'ZR Express (Procolis)', color: '#ffcb05', tile: '#0a0a0a', logo: true, site: 'procolis.com', group: 'top',
    fields: [{ key: 'token', label: 'Token' }, { key: 'key', label: 'Key' }],
    help: 'الحساب القديم تاع ZR على Procolis: Paramètres ← API ← Token و Key.' },
  { key: 'noest', name: 'NOEST Express', color: '#003362', logo: true, site: 'noest-dz.com', group: 'top',
    fields: [{ key: 'api_token', label: 'API Token' }, { key: 'user_guid', label: 'User GUID' }],
    opts: [
      { key: 'auto_validate', label: 'أكد الطرد مباشرة (validation)', type: 'bool', def: true, hint: 'بلا تأكيد NOEST ما يجيش يرفد الطرد' },
      { key: 'can_open', label: 'الزبون يقدر يحل الطرد قبل ما يخلص', type: 'bool', def: false },
    ],
    help: 'من تطبيق/لوحة NOEST Partenaire: Intégration API ← API Token و GUID (ولا اطلبهم من فريق NOEST).' },
  { key: 'maystro', name: 'Maystro Delivery', color: '#2563eb', logo: true, site: 'maystro-delivery.com', group: 'top',
    fields: [{ key: 'token', label: 'API Token' }],
    help: 'في لوحة Maystro: Settings ← API ← انسخ الـ Token. ملاحظة: Maystro يرفض جوج طلبات بنفس الاسم والهاتف في نفس النهار.' },
  { key: 'guepex', name: 'Guepex', color: '#0e7c66', logo: true, site: 'guepex.app', group: 'top',
    fields: [{ key: 'api_id', label: 'API ID' }, { key: 'api_token', label: 'API Token' }],
    opts: [{ key: 'from_wilaya', label: 'ولاية الإرسال', type: 'wilaya' }],
    help: 'نفس منصة Yalidine: Développement ← Gestion API.' },
  { key: 'zimou', name: 'Zimou Express', color: '#bf1d2d', logo: true, site: 'zimou.express', group: 'top',
    fields: [{ key: 'token', label: 'API Token' }],
    opts: [{ key: 'can_open', label: 'الزبون يقدر يحل الطرد قبل ما يخلص', type: 'bool', def: false }],
    help: 'في لوحة Zimou Express: Profile ← API token ← انسخو. (التوصيل للمكتب يروح لـ Point relais تاع الولاية)' },
  { key: 'ecom', name: 'E-com Delivery', color: '#eb1c24', logo: true, site: 'ecom-dz.com', group: 'top',
    fields: [{ key: 'api_key', label: 'API KEY' }, { key: 'api_token', label: 'API Token' }],
    opts: [{ key: 'auto_validate', label: 'أكد الطرد مباشرة (يروحو يرفدوه)', type: 'bool', def: true, hint: 'إذا ما فعلتهاش، الطرد يبقى "En Préparation" حتى تأكدو من لوحة E-com' }],
    help: 'في لوحة E-com Delivery: Développement (يطلب كلمة السر تاع super admin) ← Identifiants API ← انسخ KEY و Token.' },
  { key: 'dhd', name: 'DHD Livraison', color: '#e30613', logo: true, site: 'dhd-dz.com', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'conexlog', name: 'Conexlog', color: '#5b3cc4', logo: true, site: 'conexlog-dz.com', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'worldexpress', name: 'World Express', color: '#2f4a84', logo: false, site: 'world-express.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'anderson', name: 'Anderson Delivery', color: '#f28c28', logo: false, site: 'anderson-ecommerce.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'rocket', name: 'Rocket Delivery', color: '#ef4444', logo: false, site: 'rocket.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'swift', name: 'Swift Express', color: '#0ea5e9', logo: false, site: 'swift.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'msmgo', name: 'MSM Go', color: '#16a34a', logo: false, site: 'msmgo.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'speeddelivery', name: 'Speed Delivery', color: '#9333ea', logo: false, site: 'speeddelivery.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'e48hr', name: '48Hr Livraison', color: '#dc2626', logo: false, site: '48hr.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'golivri', name: 'GOLIVRI', color: '#059669', logo: false, site: 'golivri.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'rex', name: 'Rex Livraison', color: '#b91c1c', logo: false, site: 'rex.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'tsl', name: 'TSL Express', color: '#1d4ed8', logo: false, site: 'tsl.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'distazero', name: 'Distazero', color: '#0f766e', logo: false, site: 'distazero.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'salva', name: 'Salva Delivery', color: '#7c3aed', logo: false, site: 'salvadelivery.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS, opts: ECO_OPTS, help: ECO_HELP },
  { key: 'ecotrack_custom', name: 'شركة أخرى على Ecotrack', color: '#475569', logo: false, site: 'xxxx.ecotrack.dz', group: 'ecotrack', fields: ECO_FIELDS,
    opts: [{ key: 'base_url', label: 'رابط اللوحة تاعهم', type: 'url', hint: 'مثال: https://nomdelasociete.ecotrack.dz' }, ...ECO_OPTS], help: ECO_HELP },
]

export const carrierOf = (k: string | null | undefined) => CARRIERS.find((c) => c.key === k)
export const carrierLogo = (k: string) => `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/media/carriers/${k}`

export interface ShipAccount { carrier: string; enabled: boolean; options: Record<string, unknown>; last_test: { ok: boolean; msg: string; at: string } | null; fields: Record<string, string> }

export async function ship<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T & { ok: boolean; error?: string }> {
  const { data, error } = await supabase.functions.invoke('ship', { body })
  if (error) {
    // supabase-js met le corps de la réponse dans error.context
    try { const j = await (error as { context?: Response }).context?.json(); if (j) return j } catch { /* */ }
    return { ok: false, error: error.message } as T & { ok: boolean; error?: string }
  }
  return data
}
