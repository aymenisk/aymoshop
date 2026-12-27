import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Category, Product, Wilaya } from './types'

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    fn()
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(String(e?.message ?? e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { data, error, loading, reload: () => setTick((t) => t + 1) }
}

const PRODUCT_SELECT = '*, product_variants(*)'

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('position')
  if (error) throw error
  return data
}

export async function fetchProducts(opts: { categoryId?: number; featured?: boolean; limit?: number } = {}) {
  let q = supabase.from('products').select(PRODUCT_SELECT).eq('is_active', true)
  if (opts.categoryId) q = q.eq('category_id', opts.categoryId)
  if (opts.featured) q = q.eq('is_featured', true)
  q = q.order('created_at', { ascending: false })
  if (opts.limit) q = q.limit(opts.limit)
  const { data, error } = await q
  if (error) throw error
  return data as Product[]
}

export async function fetchProduct(slug: string) {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data as Product | null
}

export async function fetchWilayas(): Promise<Wilaya[]> {
  const { data, error } = await supabase.from('wilayas').select('*').order('id')
  if (error) throw error
  return data
}

export type PlaceOrderInput = {
  customer_name: string
  phone: string
  wilaya_id: number
  commune: string
  address: string
  delivery_type: 'home' | 'desk'
  note: string
  items: { variant_id: number; quantity: number }[]
}

export async function placeOrder(input: PlaceOrderInput) {
  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: input.customer_name,
    p_phone: input.phone,
    p_wilaya_id: input.wilaya_id,
    p_commune: input.commune,
    p_address: input.address,
    p_delivery_type: input.delivery_type,
    p_note: input.note,
    p_items: input.items,
  })
  if (error) throw new Error(error.message)
  return data as { order_number: string; subtotal: number; shipping: number; total: number }
}
