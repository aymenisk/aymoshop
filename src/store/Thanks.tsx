import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { checkoutOf } from '../lib/defaults'
import { useStore } from '../lib/store'
import { trackPurchase } from '../lib/pixels'
import { da, waLink } from '../lib/util'

interface Saved {
  id: number; event_id: string; total: number; subtotal: number; shipping: number; phone: string; name: string; wilaya: string; type: string
  lines: { product_id: number; title: string; label: string; qty: number; price: number }[]
}

export default function Thanks() {
  const { id } = useParams()
  const { settings } = useStore()
  const c = checkoutOf(settings)
  const raw = sessionStorage.getItem('aymo_order_' + id)
  const o: Saved | null = raw ? JSON.parse(raw) : null

  useEffect(() => {
    if (!o) return
    trackPurchase({
      order_id: o.id, event_id: o.event_id, total: o.total, phone: o.phone,
      items: o.lines.map((l) => ({ id: l.product_id, name: l.title, price: l.price, qty: l.qty })),
    })
  }, [o?.id])

  const wa = waLink(settings?.whatsapp, `السلام، بعثت الطلب رقم #${id}`)
  return (
    <div className="wrap sec thanks">
      <div className="thanks-ic">✓</div>
      <h1>{c.thanks_title}</h1>
      <p>{c.thanks_text}</p>
      <div className="thanks-no">رقم الطلب: <b dir="ltr">#{id}</b></div>
      {o && (
        <div className="thanks-box">
          {o.lines.map((l, k) => (
            <div key={k} className="tl"><span>{l.title}{l.label && <small> — {l.label}</small>} × {l.qty}</span></div>
          ))}
          <div className="tl"><span>المنتجات</span><b>{da(o.subtotal)}</b></div>
          <div className="tl"><span>التوصيل ({o.type === 'office' ? 'للمكتب' : 'للدار'} · {o.wilaya})</span><b>{o.shipping ? da(o.shipping) : 'مجاني'}</b></div>
          <div className="tl tot"><span>المجموع عند الاستلام</span><b>{da(o.total)}</b></div>
        </div>
      )}
      <div className="thanks-act">
        <Link className="btn primary" to="/">كمّل التسوّق</Link>
        {wa && <a className="btn outline" href={wa} target="_blank" rel="noreferrer">تواصل معانا في واتساب</a>}
      </div>
    </div>
  )
}
