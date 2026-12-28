import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import type { Category, Product, Settings, Wilaya } from './types'
import { themeOf } from './defaults'
import { applyTheme, type Mode } from './theme'

interface Ctx {
  settings: Settings | null
  categories: Category[]
  mode: Mode
  toggleMode: () => void
}
const StoreCtx = createContext<Ctx>({ settings: null, categories: [], mode: 'light', toggleMode: () => {} })
export const useStore = () => useContext(StoreCtx)

function systemMode(): Mode {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
export function initialMode(def?: string): Mode {
  const saved = localStorage.getItem('aymo_mode')
  if (saved === 'light' || saved === 'dark') return saved
  const d = def || localStorage.getItem('aymo_mode_default') || 'auto'
  return d === 'light' || d === 'dark' ? d : systemMode()
}

export function useMode(defaultMode?: string) {
  const [mode, setMode] = useState<Mode>(() => initialMode(defaultMode))
  useEffect(() => {
    if (defaultMode) localStorage.setItem('aymo_mode_default', defaultMode)
    if (!localStorage.getItem('aymo_mode')) setMode(initialMode(defaultMode))
  }, [defaultMode])
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => { if (!localStorage.getItem('aymo_mode') && (localStorage.getItem('aymo_mode_default') || 'auto') === 'auto') setMode(systemMode()) }
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const toggleMode = useCallback(() => {
    setMode((m) => {
      const n = m === 'dark' ? 'light' : 'dark'
      localStorage.setItem('aymo_mode', n)
      return n
    })
  }, [])
  return { mode, toggleMode }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const theme = themeOf(settings)
  const { mode, toggleMode } = useMode(settings ? theme.default_mode : undefined)

  useEffect(() => {
    supabase.from('settings').select('*').eq('id', 1).single().then(({ data }) => setSettings(data as Settings))
    supabase.from('categories').select('*').eq('active', true).order('sort').then(({ data }) => setCategories((data as Category[]) || []))
  }, [])
  useEffect(() => { applyTheme(theme, mode) }, [JSON.stringify(theme), mode])
  useEffect(() => { if (settings?.store_name) document.title = settings.store_name + (settings.tagline ? ' — ' + settings.tagline : '') }, [settings?.store_name, settings?.tagline])

  return <StoreCtx.Provider value={{ settings, categories, mode, toggleMode }}>{children}</StoreCtx.Provider>
}

let wilayaCache: Promise<Wilaya[]> | null = null
export function loadWilayas() {
  wilayaCache ??= Promise.resolve(supabase.from('wilayas').select('*').eq('active', true).order('code')).then(({ data }) => (data as Wilaya[]) || [])
  return wilayaCache
}

export const PRODUCT_SELECT = '*, variants(*)'
export function sortVariants(p: Product): Product {
  return { ...p, variants: [...(p.variants || [])].sort((a, b) => a.sort - b.sort) }
}
export async function loadProducts(filter?: { category_id?: number; featured?: boolean; exclude?: number; limit?: number }) {
  let q = supabase.from('products').select(PRODUCT_SELECT).eq('active', true)
  if (filter?.category_id) q = q.eq('category_id', filter.category_id)
  if (filter?.featured) q = q.eq('featured', true)
  if (filter?.exclude) q = q.neq('id', filter.exclude)
  q = q.order('sort').order('created_at', { ascending: false })
  if (filter?.limit) q = q.limit(filter.limit)
  const { data } = await q
  return ((data as Product[]) || []).map(sortVariants)
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; loading: boolean }>({ loading: true })
  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true }))
    fn().then((data) => alive && setState({ data, loading: false }))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}
