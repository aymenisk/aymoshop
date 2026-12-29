import type { LandingBlock } from './landing'
export type OptionDisplay = 'buttons' | 'swatch' | 'image' | 'select' | 'radio'
export interface ProductOption {
  name: string
  values: string[]
  display?: OptionDisplay
  colors?: Record<string, string>
}
export interface Offer { qty: number; price: number; label?: string; badge?: string }

export interface Category { id: number; name: string; slug: string; image_url: string | null; sort: number; active: boolean }

export interface Product {
  id: number
  title: string
  slug: string
  description: string
  price: number
  compare_at_price: number | null
  category_id: number | null
  images: string[]
  options: ProductOption[]
  offers: Offer[]
  landing: LandingBlock[]
  landing_position: 'above' | 'below'
  active: boolean
  featured: boolean
  track_stock: boolean
  stock: number
  sort: number
  created_at: string
  variants?: Variant[]
}

export interface Variant {
  id: number
  product_id: number
  options: Record<string, string>
  price: number | null
  compare_at_price: number | null
  stock: number
  sku: string | null
  image_url: string | null
  active: boolean
  sort: number
}

export interface Wilaya {
  code: number
  name_ar: string
  name_fr: string
  home_price: number | null
  office_price: number | null
  home_enabled: boolean
  office_enabled: boolean
  active: boolean
}

export type OrderStatus = 'new' | 'confirmed' | 'no_answer' | 'shipped' | 'delivered' | 'returned' | 'cancelled'

export interface OrderItem {
  product_id: number
  variant_id: number | null
  title: string
  options: Record<string, string>
  sku: string | null
  image: string | null
  qty: number
  price: number
  offer?: string | null
}

export interface Order {
  id: number
  created_at: string
  status: OrderStatus
  customer_name: string
  phone: string
  wilaya_code: number
  wilaya_name: string
  commune: string
  address: string
  delivery_type: 'home' | 'office'
  items: OrderItem[]
  subtotal: number
  shipping: number
  total: number
  customer_note: string
  admin_note: string
  extra: Record<string, string> | null
  event_id: string
  source: string | null
  user_agent: string | null
  commune_fr: string | null
  carrier: string | null
  tracking: string | null
  carrier_status: string | null
  label_url: string | null
  shipped_at: string | null
  ship_error: string | null
}

export interface Pixel {
  id: number
  platform: 'meta' | 'tiktok' | 'snap' | 'google'
  pixel_id: string
  conversion_label: string | null
  currency: 'DZD' | 'USD'
  purchase_event: string | null
  enabled: boolean
}

export interface Theme {
  preset?: string
  primary: string
  accent: string
  bg: string
  text: string
  announce_bg: string
  announce_text: string
  font: string
  heading_font: string
  radius: 'sharp' | 'soft' | 'round'
  button_style: 'filled' | 'outline'
  card_ratio: '3/4' | '4/5' | '1/1'
  default_mode: 'light' | 'dark' | 'auto'
  dark_bg: string
  dark_text: string
}

export interface Perk { icon: string; text: string }
export interface HomeConfig {
  hero_kicker: string
  hero_title: string
  hero_subtitle: string
  hero_button: string
  hero_image: string | null
  hero_overlay: number
  perks: Perk[]
  show_categories: boolean
  show_featured: boolean
  featured_title: string
  all_title: string
  show_trust: boolean
  trust: Perk[]
}

export type FieldMode = 'required' | 'optional' | 'hidden'
export interface CustomField {
  id: string
  label: string
  type: 'text' | 'textarea' | 'select'
  options: string[]
  required: boolean
  placeholder?: string
}
export interface CheckoutConfig {
  title: string
  button: string
  sticky_text: string
  trust_line: string
  labels: { name: string; phone: string; wilaya: string; commune: string; address: string; note: string; qty: string }
  placeholders: { name: string; phone: string; commune: string; address: string; note: string }
  fields: { commune: { mode: FieldMode }; address: { mode: FieldMode }; note: { mode: FieldMode } }
  show_qty: boolean
  show_summary: boolean
  custom: CustomField[]
  button_color: string | null
  button_text_color: string | null
  form_border: string | null
  form_bg: string | null
  thanks_title: string
  thanks_text: string
}

export interface Settings {
  id: number
  store_name: string
  tagline: string | null
  announcement: string | null
  logo_url: string | null
  phone: string | null
  whatsapp: string | null
  facebook_url: string | null
  instagram_url: string | null
  tiktok_url: string | null
  usd_rate: number
  office_delivery_enabled: boolean
  free_shipping_threshold: number | null
  theme: Partial<Theme>
  home: Partial<HomeConfig>
  checkout: Partial<CheckoutConfig>
  default_carrier: string | null
}

export interface Commune { id: number; wilaya_code: number; name_fr: string; name_ar: string }
