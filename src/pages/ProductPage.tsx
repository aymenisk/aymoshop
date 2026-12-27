import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchProduct, fetchProducts, useAsync } from '../lib/data'
import { useI18n } from '../lib/i18n'
import { useCart } from '../lib/cart'
import { formatDA } from '../lib/format'
import { ProductImage } from '../components/ProductImage'
import { ProductCard } from '../components/ProductCard'
import { OrderForm } from '../components/OrderForm'

const uniq = (a: string[]) => [...new Set(a)].filter(Boolean)

export function ProductPage() {
  const { slug = '' } = useParams()
  const { t, pick } = useI18n()
  const cart = useCart()
  const { data: p, loading } = useAsync(() => fetchProduct(slug), [slug])
  const related = useAsync(
    () => (p?.category_id ? fetchProducts({ categoryId: p.category_id, limit: 5 }) : Promise.resolve([])),
    [p?.category_id],
  )
  const [img, setImg] = useState(0)
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const optionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setImg(0); setSize(''); setColor(''); setQty(1); setHint(null)
    window.scrollTo(0, 0)
  }, [slug])

  const variants = useMemo(() => p?.product_variants ?? [], [p])
  const sizes = uniq(variants.map((v) => v.size))
  const colors = uniq(variants.map((v) => v.color))

  // Auto-pick when there is only one option.
  const effSize = sizes.length === 1 ? sizes[0] : size
  const effColor = colors.length === 1 ? colors[0] : color
  const variant = variants.find((v) => v.size === (sizes.length ? effSize : '') && v.color === (colors.length ? effColor : ''))
  const stockFor = (s: string, c: string) =>
    variants.filter((v) => (!s || v.size === s) && (!c || v.color === c)).reduce((n, v) => n + v.stock, 0)

  if (loading) return <div className="container section"><div className="pdp skeleton" style={{ height: 480 }} /></div>
  if (!p) return <div className="container section center"><p>404</p><Link to="/boutique" className="btn btn--gold">{t.shop}</Link></div>

  const name = pick(p.name_fr, p.name_ar)
  const desc = pick(p.description_fr, p.description_ar)
  const discount = p.compare_at_price && p.compare_at_price > p.price ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0
  const totalStock = variants.reduce((n, v) => n + v.stock, 0)

  function validate() {
    if (sizes.length > 1 && !effSize) return setHint(t.chooseSize), optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), false
    if (colors.length > 1 && !effColor) return setHint(t.chooseColor), optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), false
    if (!variant || variant.stock < 1) return setHint(t.outOfStock), false
    setHint(null)
    return true
  }

  function addToCart() {
    if (!validate() || !variant || !p) return
    cart.add({
      variantId: variant.id, productId: p.id, slug: p.slug, name_fr: p.name_fr, name_ar: p.name_ar,
      image: p.images[0] ?? null, size: variant.size, color: variant.color, price: p.price,
      quantity: qty, maxStock: variant.stock,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <div className="container section">
      <div className="pdp">
        <div className="gallery">
          <div className="gallery__main">
            <ProductImage src={p.images[img]} alt={name} />
            {discount > 0 && <span className="badge">-{discount}%</span>}
          </div>
          {p.images.length > 1 && (
            <div className="gallery__thumbs">
              {p.images.map((src, i) => (
                <button key={src} className={i === img ? 'on' : ''} onClick={() => setImg(i)}>
                  <img src={src} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp__info">
          <h1 className="pdp__title">{name}</h1>
          <div className="price price--lg">
            <span className="price__now">{formatDA(p.price)}</span>
            {discount > 0 && <s className="price__old">{formatDA(p.compare_at_price!)}</s>}
            {discount > 0 && <span className="badge badge--inline">{t.off} -{discount}%</span>}
          </div>

          <div ref={optionsRef}>
            {sizes.length > 0 && (
              <div className="opt">
                <span className="opt__label">{t.size}{effSize && `: ${effSize}`}</span>
                <div className="opt__list">
                  {sizes.map((s) => {
                    const out = stockFor(s, effColor) === 0
                    return (
                      <button key={s} disabled={out} className={`opt__btn ${effSize === s ? 'on' : ''}`} onClick={() => { setSize(s); setHint(null) }}>{s}</button>
                    )
                  })}
                </div>
              </div>
            )}
            {colors.length > 0 && (
              <div className="opt">
                <span className="opt__label">{t.color}{effColor && `: ${effColor}`}</span>
                <div className="opt__list">
                  {colors.map((c) => {
                    const out = stockFor(effSize, c) === 0
                    return (
                      <button key={c} disabled={out} className={`opt__btn ${effColor === c ? 'on' : ''}`} onClick={() => { setColor(c); setHint(null) }}>{c}</button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="opt">
            <span className="opt__label">{t.quantity}</span>
            <div className="qty">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(variant?.stock ?? 20, 20, q + 1))}>+</button>
            </div>
          </div>

          {hint && <p className="alert">{hint}</p>}

          {totalStock === 0 ? (
            <button className="btn btn--block" disabled>{t.outOfStock}</button>
          ) : (
            <button className="btn btn--outline btn--block" onClick={addToCart}>{added ? t.added : t.addToCart}</button>
          )}

          {desc && <p className="pdp__desc">{desc}</p>}

          {totalStock > 0 && (
            <OrderForm
              items={variant ? [{ variant_id: variant.id, quantity: qty }] : []}
              subtotal={p.price * qty}
              beforeSubmit={validate}
            />
          )}
        </div>
      </div>

      {related.data && related.data.filter((r) => r.id !== p.id).length > 0 && (
        <section className="section">
          <h2 className="section__title">{t.related}</h2>
          <div className="grid-products">
            {related.data.filter((r) => r.id !== p.id).slice(0, 4).map((r) => <ProductCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </div>
  )
}
