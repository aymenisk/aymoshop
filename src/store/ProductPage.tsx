import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { checkoutOf } from '../lib/defaults'
import { loadProducts, PRODUCT_SELECT, sortVariants, useAsync, useStore } from '../lib/store'
import { trackViewContent } from '../lib/pixels'
import type { Product } from '../lib/types'
import { activeVariants, da, findVariant, inStock, offerTotal, unitPrice, variantAvailable } from '../lib/util'
import { OptionPicker } from './Options'
import OrderForm, { type Line } from './OrderForm'
import { LandingView } from '../lib/landing'
import { Grid } from './ProductCard'
import Img from './Img'
import { IconChevron } from './Icons'

type Sel = Record<string, string>

function Gallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { setI(0); ref.current?.scrollTo({ left: 0 }) }, [images[0]])
  const go = (n: number) => {
    const k = (n + images.length) % images.length
    setI(k)
    const el = ref.current
    if (el) el.scrollTo({ left: -k * el.clientWidth * (document.dir === 'rtl' ? 1 : -1), behavior: 'smooth' })
  }
  const onScroll = () => {
    const el = ref.current
    if (el) setI(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))
  }
  if (!images.length) return <div className="gallery"><div className="g-main"><Img src={null} alt={title} /></div></div>
  return (
    <div className="gallery">
      <div className="g-main-wrap">
        <div className="g-main" ref={ref} onScroll={onScroll}>
          {images.map((src, k) => <div className="g-slide" key={src + k}><Img src={src} alt={title} eager={k === 0} /></div>)}
        </div>
        {images.length > 1 && (
          <>
            <button className="g-arrow prev" onClick={() => go(i - 1)} aria-label="السابقة"><IconChevron dir="right" /></button>
            <button className="g-arrow next" onClick={() => go(i + 1)} aria-label="التالية"><IconChevron dir="left" /></button>
            <div className="g-dots">{images.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="g-thumbs">
          {images.map((src, k) => <button key={src + k} className={k === i ? 'on' : ''} onClick={() => go(k)}><Img src={src} /></button>)}
        </div>
      )}
    </div>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const { settings } = useStore()
  const c = checkoutOf(settings)
  const [p, setP] = useState<Product | null | undefined>(undefined)
  const [offerIdx, setOfferIdx] = useState(0)
  const [pieces, setPieces] = useState<Sel[]>([{}])
  const [qty, setQty] = useState(1)
  const [tried, setTried] = useState(false)
  const [formVisible, setFormVisible] = useState(true)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    setP(undefined)
    supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug!).eq('active', true).maybeSingle().then(({ data }) => {
      const prod = data ? sortVariants(data as Product) : null
      setP(prod)
      if (prod) {
        const pre: Sel = {}
        prod.options.forEach((o) => { if (o.values.length === 1) pre[o.name] = o.values[0] })
        setPieces([pre]); setQty(1); setTried(false)
        setOfferIdx(0)
        trackViewContent({ id: prod.id, name: prod.title, price: prod.price })
        document.title = prod.title + ' — ' + (settings?.store_name || 'Aymo Shop')
      }
    })
  }, [slug])

  useEffect(() => {
    const el = formRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting || e.boundingClientRect.top < 0 && e.boundingClientRect.bottom > 0), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [p?.id])

  const related = useAsync(() => (p ? loadProducts({ category_id: p.category_id || undefined, exclude: p.id, limit: 4 }) : Promise.resolve([])), [p?.id])

  // offers: choice 0 = one piece (unless the admin already made an offer for 1)
  const choices = useMemo(() => {
    if (!p?.offers?.length) return []
    const list = [...p.offers].sort((a, b) => a.qty - b.qty)
    return list[0].qty === 1 ? list : [{ qty: 1, price: p.price }, ...list]
  }, [p])
  const offerMode = choices.length > 0
  const count = offerMode ? choices[offerIdx]?.qty || 1 : qty

  useEffect(() => {
    if (!offerMode) return
    setPieces((ps) => Array.from({ length: count }, (_, k) => ps[k] || { ...ps[0] }))
  }, [count, offerMode])

  if (p === undefined) return <div className="wrap sec"><div className="pdp skel-pdp"><div /><div /></div></div>
  if (p === null) return <div className="wrap sec"><p className="empty">هاد المنتج ما كاينش ولا ماشي متوفر. <Link to="/">ارجع للمتجر</Link></p></div>

  const hasVariants = activeVariants(p).length > 0
  const opts = hasVariants ? p.options.filter((o) => o.values.length) : []
  const usedPieces = offerMode ? pieces.slice(0, count) : [pieces[0] || {}]
  const firstVariant = hasVariants ? findVariant(p, usedPieces[0] || {}) : undefined
  const shownUnit = unitPrice(p, firstVariant)
  const images = [...new Set([firstVariant?.image_url, ...p.images].filter(Boolean) as string[])]
  const available = inStock(p)

  // lines sent to the server, grouped by variant
  const lineMap = new Map<string, Line>()
  usedPieces.forEach((sel) => {
    const v = hasVariants ? findVariant(p, sel) : undefined
    const key = String(v?.id ?? 'none')
    const unit = unitPrice(p, v)
    const n = offerMode ? 1 : qty
    const cur = lineMap.get(key)
    if (cur) cur.qty += n
    else lineMap.set(key, { product_id: p.id, variant_id: v?.id ?? null, qty: n, price: unit, label: Object.values(sel).join(' / ') })
  })
  const lines = [...lineMap.values()]
  const normal = lines.reduce((a, l) => a + l.price * l.qty, 0)
  const subtotal = offerTotal(p.offers, p.price, count, normal)

  function checkPieces() {
    setTried(true)
    if (!available) return 'هاد المنتج كمل من المخزون'
    if (!hasVariants) {
      if (p!.track_stock && p!.stock < count) return 'الكمية المطلوبة ماشي متوفرة'
      return null
    }
    for (let k = 0; k < usedPieces.length; k++) {
      const miss = opts.find((o) => !usedPieces[k][o.name])
      const tag = usedPieces.length > 1 ? ` (القطعة ${k + 1})` : ''
      if (miss) return `اختار ${miss.name}${tag}`
      const v = findVariant(p!, usedPieces[k])
      if (!variantAvailable(p!, v)) return `هاد الاختيار كمل من المخزون${tag}`
    }
    return null
  }
  const pick = (k: number, name: string, value: string) => setPieces((ps) => ps.map((s, i) => (i === k ? { ...s, [name]: value } : s)))

  const pickers = opts.length > 0 && (
    <div className="pieces">
      {usedPieces.map((sel, k) => (
        <div key={k} className={usedPieces.length > 1 ? 'piece' : ''}>
          {usedPieces.length > 1 && <div className="piece-h">القطعة {k + 1}</div>}
          {opts.map((o) => <OptionPicker key={o.name} p={p} opt={o} sel={sel} compact={usedPieces.length > 1} error={tried && !sel[o.name]} onPick={(v) => pick(k, o.name, v)} />)}
        </div>
      ))}
    </div>
  )

  const offerBlock = offerMode && (
    <div className="offers">
      {choices.map((o, k) => {
        const save = o.qty * p.price - o.price
        return (
          <button key={k} type="button" className={'offer' + (k === offerIdx ? ' on' : '')} onClick={() => setOfferIdx(k)}>
            <i className="radio" />
            <span className="offer-t">{o.label || (o.qty === 1 ? 'قطعة وحدة' : o.qty === 2 ? 'زوج قطع' : `${o.qty} قطع`)}{save > 0 && <small>وفّر {da(save)}</small>}</span>
            <b>{da(o.price)}</b>
            {o.badge && <em className="badge">{o.badge}</em>}
          </button>
        )
      })}
    </div>
  )

  const qtyBlock = !offerMode && c.show_qty && (
    <div className="qty-row">
      <span>{c.labels.qty}</span>
      <div className="qty">
        <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="زيد">+</button>
        <b>{qty}</b>
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="نقّص">−</button>
      </div>
    </div>
  )

  const sale = p.compare_at_price && p.compare_at_price > shownUnit ? p.compare_at_price - shownUnit : 0

  const landingAt = (where: 'above' | 'below') =>
    available && (p.landing?.length || 0) > 0 && (p.landing_position === 'above' ? 'above' : 'below') === where && (
      <LandingView blocks={p.landing} buttonText={c.sticky_text || 'اطلب الآن'} className={where === 'above' ? 'top' : ''}
        buttonStyle={c.button_color ? { background: c.button_color, borderColor: c.button_color, color: c.button_text_color || undefined } : undefined}
        onOrder={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
    )

  return (
    <div className="wrap sec">
      <nav className="crumbs"><Link to="/">الرئيسية</Link><span>/</span><b>{p.title}</b></nav>
      {landingAt('above')}
      <div className="pdp">
        <Gallery images={images} title={p.title} />
        <div className="pdp-info">
          <h1>{p.title}</h1>
          <div className="pdp-price">
            <b>{da(shownUnit)}</b>
            {sale > 0 && <><s>{da(p.compare_at_price)}</s><span className="save">وفّر {da(sale)}</span></>}
          </div>
          {!available && <p className="soldout">نفد من المخزون</p>}
          {available && (
            <OrderForm product={p} lines={lines} subtotal={subtotal} checkPieces={checkPieces} formRef={formRef}
              beforeFields={<>{offerBlock}{pickers}{qtyBlock}</>} />
          )}
          <div className="acc">
            {p.description && (
              <details open>
                <summary>الوصف</summary>
                <div className="desc" dangerouslySetInnerHTML={{ __html: p.description }} />
              </details>
            )}
            <details>
              <summary>التوصيل والدفع</summary>
              <ul className="desc">
                <li>🚚 التوصيل لـ58 ولاية، للدار ولا للمكتب (Stop desk).</li>
                <li>💵 الدفع عند الاستلام: ما تخلّص حتى توصلك السلعة وتشوفها.</li>
                <li>📞 من بعد ما تبعث الطلب، نعيطولك باش نأكدو.</li>
                {settings?.free_shipping_threshold != null && <li>🎁 التوصيل مجاني ابتداءً من {da(settings.free_shipping_threshold)}.</li>}
              </ul>
            </details>
          </div>
        </div>
      </div>

      {landingAt('below')}

      {(related.data?.length || 0) > 0 && (
        <section className="sec">
          <h2 className="sec-t">حتى هادو يعجبوك</h2>
          <Grid products={related.data} />
        </section>
      )}

      {available && !formVisible && (
        <div className="sticky-cta">
          <div><small>{p.title}</small><b>{da(subtotal)}</b></div>
          <button className="btn primary" onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{c.sticky_text}</button>
        </div>
      )}
    </div>
  )
}
