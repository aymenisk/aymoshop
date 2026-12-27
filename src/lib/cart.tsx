import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type CartLine = {
  variantId: number
  productId: number
  slug: string
  name_fr: string
  name_ar: string
  image: string | null
  size: string
  color: string
  price: number
  quantity: number
  maxStock: number
}

type Ctx = {
  lines: CartLine[]
  count: number
  subtotal: number
  add: (line: CartLine) => void
  setQty: (variantId: number, qty: number) => void
  remove: (variantId: number) => void
  clear: () => void
}

const CartContext = createContext<Ctx | null>(null)
const KEY = 'aymo_cart_v1'

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(lines))
  }, [lines])

  const value = useMemo<Ctx>(() => {
    const clamp = (q: number, max: number) => Math.max(1, Math.min(q, max, 20))
    return {
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.quantity * l.price, 0),
      add: (line) =>
        setLines((prev) => {
          const existing = prev.find((l) => l.variantId === line.variantId)
          if (existing) {
            return prev.map((l) =>
              l.variantId === line.variantId ? { ...l, quantity: clamp(l.quantity + line.quantity, line.maxStock) } : l,
            )
          }
          return [...prev, { ...line, quantity: clamp(line.quantity, line.maxStock) }]
        }),
      setQty: (variantId, qty) =>
        setLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(qty, l.maxStock) } : l))),
      remove: (variantId) => setLines((prev) => prev.filter((l) => l.variantId !== variantId)),
      clear: () => setLines([]),
    }
  }, [lines])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart outside provider')
  return ctx
}
