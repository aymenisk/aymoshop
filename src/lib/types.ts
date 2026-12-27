export type Category = {
  id: number
  slug: string
  name_fr: string
  name_ar: string
  image_url: string | null
  position: number
}

export type Variant = {
  id: number
  product_id: number
  size: string
  color: string
  stock: number
}

export type Product = {
  id: number
  slug: string
  category_id: number | null
  name_fr: string
  name_ar: string
  description_fr: string
  description_ar: string
  price: number
  compare_at_price: number | null
  images: string[]
  is_active: boolean
  is_featured: boolean
  created_at: string
  product_variants?: Variant[]
}

export type Wilaya = {
  id: number
  name_fr: string
  name_ar: string
  home_price: number
  desk_price: number | null
  is_active: boolean
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'returned'

export type OrderItem = {
  id: number
  product_name: string
  size: string
  color: string
  unit_price: number
  quantity: number
}

export type Order = {
  id: number
  order_number: string
  customer_name: string
  phone: string
  wilaya_id: number
  commune: string
  address: string
  delivery_type: 'home' | 'desk'
  note: string
  subtotal: number
  shipping: number
  total: number
  status: OrderStatus
  created_at: string
  order_items?: OrderItem[]
  wilayas?: { name_fr: string } | null
}
