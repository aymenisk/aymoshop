import type { CheckoutConfig, HomeConfig, Settings, Theme } from './types'

export const BODY_FONTS = ['Cairo', 'Tajawal', 'Almarai', 'IBM Plex Sans Arabic', 'Noto Kufi Arabic', 'Readex Pro', 'Changa', 'El Messiri']
export const HEADING_FONTS = [...BODY_FONTS, 'Montserrat', 'Playfair Display', 'Marcellus', 'Cormorant Garamond', 'Cinzel', 'Poppins']

export const DEFAULT_THEME: Theme = {
  preset: 'Aymo',
  primary: '#111111',
  accent: '#c9a24a',
  bg: '#faf8f4',
  text: '#16130f',
  announce_bg: '#0a0a0a',
  announce_text: '#e9c874',
  font: 'Cairo',
  heading_font: 'Montserrat',
  radius: 'soft',
  button_style: 'filled',
  card_ratio: '3/4',
  default_mode: 'auto',
  dark_bg: '#0b0b0c',
  dark_text: '#f2ede3',
}

export const THEME_PRESETS: { name: string; t: Partial<Theme> }[] = [
  { name: 'Aymo', t: { primary: '#111111', accent: '#c9a24a', bg: '#faf8f4', text: '#16130f', announce_bg: '#0a0a0a', announce_text: '#e9c874' } },
  { name: 'Gold', t: { primary: '#b8892f', accent: '#111111', bg: '#fffdf8', text: '#1d1810', announce_bg: '#b8892f', announce_text: '#ffffff' } },
  { name: 'Navy', t: { primary: '#14213d', accent: '#fca311', bg: '#f7f8fb', text: '#0f1626', announce_bg: '#14213d', announce_text: '#fca311' } },
  { name: 'Olive', t: { primary: '#3f4a2b', accent: '#c2a46b', bg: '#f8f7f1', text: '#1f2316', announce_bg: '#3f4a2b', announce_text: '#f3ead6' } },
  { name: 'Burgundy', t: { primary: '#5c1a2b', accent: '#d4af6a', bg: '#fbf7f6', text: '#26100f', announce_bg: '#5c1a2b', announce_text: '#f6e3c1' } },
  { name: 'Steel', t: { primary: '#2b2f36', accent: '#4f8cc9', bg: '#f5f6f8', text: '#15181d', announce_bg: '#2b2f36', announce_text: '#ffffff' } },
]

export const DEFAULT_HOME: HomeConfig = {
  hero_kicker: 'MODE MASCULINE',
  hero_title: 'الأناقة تبدا من هنا',
  hero_subtitle: 'ملابس رجالية بجودة مضمونة وأحسن سعر — توصيل لـ58 ولاية',
  hero_button: 'تسوّق دروك',
  hero_image: null,
  hero_overlay: 45,
  perks: [
    { icon: '🚚', text: 'التوصيل لـ58 ولاية' },
    { icon: '💵', text: 'الدفع عند الاستلام' },
    { icon: '✅', text: 'جودة مضمونة' },
  ],
  show_categories: true,
  show_featured: true,
  featured_title: 'الأكثر طلباً',
  all_title: 'كل المنتجات',
  show_trust: true,
  trust: [
    { icon: '🚚', text: 'توصيل سريع لكل الولايات' },
    { icon: '💵', text: 'تخلّص كي توصلك السلعة' },
    { icon: '🔁', text: 'تبديل المقاس ساهل' },
    { icon: '📞', text: 'نعيطولك نأكدو الطلب' },
  ],
}

export const DEFAULT_CHECKOUT: CheckoutConfig = {
  title: 'اطلب دروك — الدفع عند الاستلام',
  button: 'أكّد الطلب',
  sticky_text: 'اطلب دروك',
  trust_line: '🔒 ما تخلّص حتى توصلك السلعة',
  labels: { name: 'الاسم واللقب', phone: 'رقم الهاتف', wilaya: 'الولاية', commune: 'البلدية', address: 'العنوان', note: 'ملاحظة', qty: 'الكمية' },
  placeholders: { name: 'مثال: محمد بن علي', phone: '05 / 06 / 07 …', commune: 'اسم البلدية', address: 'الحي، الشارع…', note: 'حاجة تحب تزيدها؟' },
  fields: { commune: { mode: 'required' }, address: { mode: 'optional' }, note: { mode: 'hidden' } },
  show_qty: true,
  show_summary: true,
  custom: [],
  button_color: null,
  button_text_color: null,
  form_border: null,
  form_bg: null,
  thanks_title: 'شكراً! الطلب تاعك وصل ✓',
  thanks_text: 'راح نعيطولك في أقرب وقت باش نأكدو الطلب. خلّي التيليفون قريب منك.',
}

export function themeOf(s: Pick<Settings, 'theme'> | null | undefined): Theme {
  return { ...DEFAULT_THEME, ...(s?.theme || {}) }
}
export function homeOf(s: Pick<Settings, 'home'> | null | undefined): HomeConfig {
  return { ...DEFAULT_HOME, ...(s?.home || {}) }
}
export function checkoutOf(s: Pick<Settings, 'checkout'> | null | undefined): CheckoutConfig {
  const c = s?.checkout || {}
  return {
    ...DEFAULT_CHECKOUT,
    ...c,
    labels: { ...DEFAULT_CHECKOUT.labels, ...(c.labels || {}) },
    placeholders: { ...DEFAULT_CHECKOUT.placeholders, ...(c.placeholders || {}) },
    fields: {
      commune: c.fields?.commune || DEFAULT_CHECKOUT.fields.commune,
      address: c.fields?.address || DEFAULT_CHECKOUT.fields.address,
      note: c.fields?.note || DEFAULT_CHECKOUT.fields.note,
    },
    custom: c.custom || [],
  }
}
