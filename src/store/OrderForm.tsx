import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { checkoutOf } from '../lib/defaults'
import { loadWilayas, useStore } from '../lib/store'
import { orderSource, trackInitiateCheckout, type ContentInfo } from '../lib/pixels'
import type { Commune, Product, Wilaya } from '../lib/types'
import { contrast, da, normalizePhone, orderError, validPhone } from '../lib/util'

export interface Line { product_id: number; variant_id: number | null; qty: number; label: string; price: number }

export default function OrderForm({ product, lines, subtotal, beforeFields, checkPieces, formRef }: {
  product: Product
  lines: Line[]
  subtotal: number
  beforeFields?: ReactNode
  checkPieces: () => string | null
  formRef: React.RefObject<HTMLFormElement | null>
}) {
  const { settings } = useStore()
  const c = checkoutOf(settings)
  const nav = useNavigate()
  const [wilayas, setWilayas] = useState<Wilaya[]>([])
  const [f, setF] = useState({ name: '', phone: '', wilaya: '', commune: '', address: '', note: '', type: 'home' as 'home' | 'office' })
  const [extra, setExtra] = useState<Record<string, string>>({})
  const [err, setErr] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [topErr, setTopErr] = useState('')
  const started = useRef(false)

  useEffect(() => { loadWilayas().then(setWilayas) }, [])
  const [communes, setCommunes] = useState<Commune[]>([])
  useEffect(() => {
    setCommunes([])
    if (!f.wilaya) return
    let live = true
    supabase.from('communes').select('id,name_ar,name_fr').eq('wilaya_code', Number(f.wilaya)).order('name_ar')
      .then(({ data }) => { if (live) setCommunes((data as Commune[]) || []) })
    return () => { live = false }
  }, [f.wilaya])
  useEffect(() => { if (communes.length && f.commune && !communes.some((x) => x.name_ar === f.commune)) setF((s) => ({ ...s, commune: '' })) }, [communes])
  const w = wilayas.find((x) => String(x.code) === f.wilaya)
  const officeOn = !!settings?.office_delivery_enabled
  const homeOk = !!w && w.home_enabled && w.home_price != null
  const officeOk = !!w && officeOn && w.office_enabled && w.office_price != null
  useEffect(() => {
    if (!w) return
    if (f.type === 'home' && !homeOk && officeOk) setF((s) => ({ ...s, type: 'office' }))
    if (f.type === 'office' && !officeOk && homeOk) setF((s) => ({ ...s, type: 'home' }))
  }, [w, homeOk, officeOk, f.type])

  const free = settings?.free_shipping_threshold != null && subtotal >= settings.free_shipping_threshold
  const shipping = useMemo(() => {
    if (!w) return null
    const p = f.type === 'home' ? (homeOk ? w.home_price : null) : (officeOk ? w.office_price : null)
    if (p == null) return null
    return free ? 0 : p
  }, [w, f.type, homeOk, officeOk, free])
  const total = subtotal + (shipping || 0)
  const set = (k: keyof typeof f, v: string) => { setF((s) => ({ ...s, [k]: v })); setErr((e) => ({ ...e, [k]: '' })) }

  function onFocus() {
    if (started.current) return
    started.current = true
    const items: ContentInfo[] = lines.map((l) => ({ id: product.id, name: product.title, price: l.price, qty: l.qty }))
    trackInitiateCheckout(items, subtotal)
  }

  function validate() {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 2) e.name = 'اكتب الاسم الكامل'
    if (!validPhone(f.phone)) e.phone = 'رقم الهاتف لازم يكون 10 أرقام (05، 06 ولا 07)'
    if (!w) e.wilaya = 'اختار الولاية'
    else if (shipping == null) e.wilaya = 'التوصيل ماشي متوفر لهاد الولاية'
    if (c.fields.commune.mode === 'required' && f.commune.trim().length < 2) e.commune = 'اكتب البلدية'
    if (c.fields.address.mode === 'required' && f.type === 'home' && f.address.trim().length < 3) e.address = 'اكتب العنوان'
    if (c.fields.note.mode === 'required' && f.note.trim().length < 2) e.note = 'هاد الخانة لازمة'
    for (const cf of c.custom) if (cf.required && !(extra[cf.id] || '').trim()) e['x_' + cf.id] = 'هاد الخانة لازمة'
    return e
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    setTopErr('')
    const pieceErr = checkPieces()
    const e = validate()
    setErr(e)
    if (pieceErr) { setTopErr(pieceErr); return }
    if (Object.keys(e).length) {
      const first = formRef.current?.querySelector('.field.bad input, .field.bad select, .field.bad textarea') as HTMLElement | null
      first?.focus()
      return
    }
    setSending(true)
    const event_id = crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2)
    const extraOut: Record<string, string> = {}
    for (const cf of c.custom) if ((extra[cf.id] || '').trim()) extraOut[cf.label] = extra[cf.id].trim()
    const { data, error } = await supabase.rpc('place_order', {
      p: {
        name: f.name.trim(), phone: normalizePhone(f.phone), wilaya_code: Number(f.wilaya), commune: f.commune.trim(),
        address: f.address.trim(), delivery_type: f.type, note: f.note.trim(), extra: extraOut, event_id,
        source: orderSource(), user_agent: navigator.userAgent,
        items: lines.map((l) => ({ product_id: l.product_id, variant_id: l.variant_id, qty: l.qty })),
      },
    })
    setSending(false)
    if (error) { setTopErr(orderError(error.message)); return }
    const r = data as { id: number; event_id: string; total: number; subtotal: number; shipping: number }
    sessionStorage.setItem('aymo_order_' + r.id, JSON.stringify({
      ...r, phone: normalizePhone(f.phone), name: f.name.trim(), wilaya: w ? `${w.code} - ${w.name_ar}` : '', type: f.type,
      lines: lines.map((l) => ({ ...l, title: product.title })), image: product.images[0] || null,
    }))
    nav(`/merci/${r.id}`)
  }

  const btnStyle = c.button_color ? { background: c.button_color, borderColor: c.button_color, color: c.button_text_color || contrast(c.button_color) } : c.button_text_color ? { color: c.button_text_color } : undefined
  const field = (k: 'name' | 'phone' | 'commune' | 'address' | 'note', type = 'text', req = true, extraProps: Record<string, unknown> = {}) => (
    <label className={'field' + (err[k] ? ' bad' : '')}>
      <span>{c.labels[k]} {req ? <i>*</i> : <small>(اختياري)</small>}</span>
      {k === 'note'
        ? <textarea rows={2} value={f[k]} placeholder={c.placeholders[k]} onChange={(e) => set(k, e.target.value)} />
        : <input type={type} value={f[k]} placeholder={c.placeholders[k]} onChange={(e) => set(k, e.target.value)} {...extraProps} />}
      {err[k] && <em>{err[k]}</em>}
    </label>
  )

  return (
    <form ref={formRef} className="oform" id="order" onSubmit={submit} onFocus={onFocus} noValidate
      style={{ ...(c.form_border ? { borderColor: c.form_border } : {}), ...(c.form_bg ? { background: c.form_bg } : {}) }}>
      {c.title && <h2 className="oform-t">{c.title}</h2>}
      {beforeFields}
      {field('name', 'text', true, { autoComplete: 'name', maxLength: 80 })}
      {field('phone', 'tel', true, { inputMode: 'tel', autoComplete: 'tel', dir: 'ltr', maxLength: 16 })}
      <label className={'field' + (err.wilaya ? ' bad' : '')}>
        <span>{c.labels.wilaya} <i>*</i></span>
        <select value={f.wilaya} onChange={(e) => set('wilaya', e.target.value)}>
          <option value="">اختار الولاية</option>
          {wilayas.map((x) => <option key={x.code} value={x.code}>{String(x.code).padStart(2, '0')} - {x.name_ar}</option>)}
        </select>
        {err.wilaya && <em>{err.wilaya}</em>}
      </label>
      {c.fields.commune.mode !== 'hidden' && (communes.length ? (
        <label className={'field' + (err.commune ? ' bad' : '')}>
          <span>{c.labels.commune} {c.fields.commune.mode === 'required' ? <i>*</i> : <small>(اختياري)</small>}</span>
          <select value={f.commune} onChange={(e) => set('commune', e.target.value)}>
            <option value="">اختار البلدية</option>
            {communes.map((x) => <option key={x.id} value={x.name_ar}>{x.name_ar} — {x.name_fr}</option>)}
          </select>
          {err.commune && <em>{err.commune}</em>}
        </label>
      ) : field('commune', 'text', c.fields.commune.mode === 'required', { maxLength: 80 }))}
      <div className="dtype">
        <button type="button" className={f.type === 'home' ? 'on' : ''} disabled={!!w && !homeOk} onClick={() => set('type', 'home')}>
          <span>🏠 للدار</span>
          <small>{!w ? '—' : homeOk ? (free ? 'مجاني' : da(w.home_price)) : 'ما كاينش'}</small>
        </button>
        {officeOn && (
          <button type="button" className={f.type === 'office' ? 'on' : ''} disabled={!!w && !officeOk} onClick={() => set('type', 'office')}>
            <span>🏢 للمكتب</span>
            <small>{!w ? '—' : officeOk ? (free ? 'مجاني' : da(w.office_price)) : 'ما كاينش'}</small>
          </button>
        )}
      </div>
      {c.fields.address.mode !== 'hidden' && f.type === 'home' && field('address', 'text', c.fields.address.mode === 'required', { maxLength: 200, autoComplete: 'street-address' })}
      {c.custom.map((cf) => (
        <label key={cf.id} className={'field' + (err['x_' + cf.id] ? ' bad' : '')}>
          <span>{cf.label} {cf.required ? <i>*</i> : <small>(اختياري)</small>}</span>
          {cf.type === 'select' ? (
            <select value={extra[cf.id] || ''} onChange={(e) => { setExtra({ ...extra, [cf.id]: e.target.value }); setErr({ ...err, ['x_' + cf.id]: '' }) }}>
              <option value="">اختار…</option>
              {cf.options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : cf.type === 'textarea' ? (
            <textarea rows={2} placeholder={cf.placeholder} value={extra[cf.id] || ''} onChange={(e) => { setExtra({ ...extra, [cf.id]: e.target.value }); setErr({ ...err, ['x_' + cf.id]: '' }) }} />
          ) : (
            <input placeholder={cf.placeholder} value={extra[cf.id] || ''} onChange={(e) => { setExtra({ ...extra, [cf.id]: e.target.value }); setErr({ ...err, ['x_' + cf.id]: '' }) }} />
          )}
          {err['x_' + cf.id] && <em>{err['x_' + cf.id]}</em>}
        </label>
      ))}
      {c.fields.note.mode !== 'hidden' && field('note', 'text', c.fields.note.mode === 'required')}

      {c.show_summary && (
        <div className="summary">
          <div><span>المنتج</span><b>{da(subtotal)}</b></div>
          <div><span>التوصيل</span><b>{shipping == null ? 'اختار الولاية' : shipping === 0 ? 'مجاني' : da(shipping)}</b></div>
          <div className="tot"><span>المجموع</span><b>{da(total)}</b></div>
        </div>
      )}
      {topErr && <p className="form-err" role="alert">{topErr}</p>}
      <button className="btn primary block big" style={btnStyle} disabled={sending}>{sending ? '… راهو يتبعث' : c.button}</button>
      {c.trust_line && <p className="trust-line">{c.trust_line}</p>}
    </form>
  )
}
