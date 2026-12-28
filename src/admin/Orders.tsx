import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Order, OrderItem, OrderStatus, Wilaya } from '../lib/types'
import { da, waLink } from '../lib/util'
import { Modal, STATUSES, StatusPill, fmtDate, statusOf, useToast } from './ui'
import { carrierOf, ship, type ShipAccount } from '../lib/carriers'
import { CarrierLogo } from './Shipping'
import type { Commune } from '../lib/types'

const PAGE = 50

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any
function applyFilters(q: Q, f: { q: string; from: string; to: string }): Q {
  let r: Q = q
  const s = f.q.trim().replace(/[,()%]/g, ' ').trim()
  if (s) {
    const ors = [`customer_name.ilike.%${s}%`, `phone.ilike.%${s.replace(/\s/g, '')}%`, `commune.ilike.%${s}%`]
    if (/^#?\d+$/.test(s)) ors.push(`id.eq.${s.replace('#', '')}`)
    r = r.or(ors.join(','))
  }
  if (f.from) r = r.gte('created_at', new Date(f.from + 'T00:00:00').toISOString())
  if (f.to) r = r.lt('created_at', new Date(new Date(f.to + 'T00:00:00').getTime() + 864e5).toISOString())
  return r
}

const itemsText = (items: OrderItem[]) => items.map((i) => `${i.title}${Object.values(i.options || {}).length ? ' (' + Object.values(i.options).join(' / ') + ')' : ''} ×${i.qty}`).join(' | ')

function csv(rows: Order[]) {
  const head = ['رقم الطلب', 'التاريخ', 'الحالة', 'الاسم', 'الهاتف', 'الولاية', 'البلدية', 'العنوان', 'التوصيل', 'المنتجات', 'SKU', 'الكمية', 'سعر المنتجات', 'سعر التوصيل', 'المجموع', 'ملاحظة الزبون', 'خانات إضافية', 'ملاحظة داخلية', 'المصدر']
  const esc = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  const lines = rows.map((o) => [
    o.id, fmtDate(o.created_at), statusOf(o.status).label, o.customer_name, o.phone, `${o.wilaya_code} - ${o.wilaya_name}`, o.commune, o.address,
    o.delivery_type === 'home' ? 'للدار' : 'للمكتب', itemsText(o.items), o.items.map((i) => i.sku).filter(Boolean).join(' | '),
    o.items.reduce((a, i) => a + i.qty, 0), o.subtotal, o.shipping, o.total, o.customer_note,
    Object.entries(o.extra || {}).map(([k, v]) => `${k}: ${v}`).join(' | '), o.admin_note, o.source,
  ].map(esc).join(','))
  const blob = new Blob(['\ufeff' + [head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

function useCarriers() {
  const [list, setList] = useState<ShipAccount[]>([])
  const [def, setDef] = useState('')
  useEffect(() => {
    supabase.rpc('admin_shipping_list').then(({ data }) => setList(((data as ShipAccount[]) || []).filter((a) => a.enabled)))
    supabase.from('settings').select('default_carrier').eq('id', 1).single().then(({ data }) => setDef((data as { default_carrier: string | null } | null)?.default_carrier || ''))
  }, [])
  return { list, def }
}

type SendRes = { id: number; ok: boolean; tracking?: string; error?: string; warning?: string }

export default function Orders() {
  const toast = useToast()
  const [f, setF] = useState({ q: '', from: '', to: '' })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<Order[]>([])
  const [count, setCount] = useState(0)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [open, setOpen] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [bulk, setBulk] = useState<OrderStatus | ''>('')
  const carriers = useCarriers()
  const [bulkCarrier, setBulkCarrier] = useState('')
  const [sending, setSending] = useState(false)
  const [report, setReport] = useState<SendRes[] | null>(null)
  useEffect(() => { if (!bulkCarrier && carriers.list.length) setBulkCarrier(carriers.def && carriers.list.some((a) => a.carrier === carriers.def) ? carriers.def : carriers.list[0].carrier) }, [carriers, bulkCarrier])

  useEffect(() => { const t = setTimeout(() => setF((x) => ({ ...x, q })), 350); return () => clearTimeout(t) }, [q])
  useEffect(() => { setPage(0) }, [f, status])

  const load = useCallback(async () => {
    setLoading(true)
    let qq = applyFilters(supabase.from('orders').select('*', { count: 'exact' }), f)
    if (status) qq = qq.eq('status', status)
    const { data, count: c } = await qq.order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1)
    setRows((data as Order[]) || []); setCount(c || 0); setLoading(false)
    const res = await Promise.all(STATUSES.map((s) => applyFilters(supabase.from('orders').select('id', { count: 'exact', head: true }), f).eq('status', s.key)))
    setCounts(Object.fromEntries(STATUSES.map((s, i) => [s.key, res[i].count || 0])))
  }, [f, status, page])
  useEffect(() => { load(); setSel(new Set()) }, [load])

  async function setOrderStatus(o: Order, s: OrderStatus) {
    const { error } = await supabase.from('orders').update({ status: s }).eq('id', o.id)
    if (error) return toast(error.message, 'err')
    setRows((r) => r.map((x) => (x.id === o.id ? { ...x, status: s } : x)))
    toast(`#${o.id} ← ${statusOf(s).label}`)
    load()
  }
  async function applyBulk() {
    if (!bulk || !sel.size) return
    const { error } = await supabase.from('orders').update({ status: bulk }).in('id', [...sel])
    if (error) return toast(error.message, 'err')
    toast(`تبدّلت ${sel.size} طلبية ← ${statusOf(bulk).label}`)
    setBulk(''); load()
  }
  async function bulkSend() {
    if (!sel.size || !bulkCarrier) return
    const c = carrierOf(bulkCarrier)
    if (!confirm(`تبعث ${sel.size} طلبية لـ ${c?.name}؟`)) return
    setSending(true)
    const r = await ship<{ results: SendRes[] }>({ action: 'send', carrier: bulkCarrier, order_ids: [...sel] })
    setSending(false)
    if (!r.ok) return toast(r.error || 'مشكل', 'err')
    const ok = r.results.filter((x) => x.ok).length
    toast(`تبعثو ${ok} من ${r.results.length}`, ok === r.results.length ? undefined : 'err')
    setReport(r.results); load()
  }
  async function exportCsv() {
    let qq = applyFilters(supabase.from('orders').select('*'), f)
    if (status) qq = qq.eq('status', status)
    if (sel.size) qq = qq.in('id', [...sel])
    const { data, error } = await qq.order('created_at', { ascending: false }).limit(5000)
    if (error) return toast(error.message, 'err')
    csv((data as Order[]) || [])
  }
  const all = rows.length > 0 && rows.every((r) => sel.has(r.id))
  const totalAll = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <>
      <div className="ph">
        <h1>الطلبات <small className="muted">({count})</small></h1>
        <button className="b3" onClick={exportCsv}>⬇ CSV {sel.size ? `(${sel.size})` : ''}</button>
      </div>
      <div className="chips">
        <button className={status === '' ? 'on' : ''} onClick={() => setStatus('')}>الكل <b>{totalAll}</b></button>
        {STATUSES.map((s) => (
          <button key={s.key} className={status === s.key ? 'on' : ''} style={{ '--c': s.color } as React.CSSProperties} onClick={() => setStatus(s.key)}>
            <i style={{ background: s.color }} />{s.label} <b>{counts[s.key] ?? 0}</b>
          </button>
        ))}
      </div>
      <div className="filters">
        <input className="grow" placeholder="🔎 بحث بالاسم، الهاتف ولا رقم الطلب…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label>من <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label>
        <label>حتى <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
        {(f.from || f.to || q) && <button className="b4" onClick={() => { setQ(''); setF({ q: '', from: '', to: '' }) }}>مسح</button>}
      </div>
      {sel.size > 0 && (
        <div className="bulk">
          <b>{sel.size} محددة</b>
          <select value={bulk} onChange={(e) => setBulk(e.target.value as OrderStatus)}>
            <option value="">بدّل الحالة إلى…</option>
            {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <button className="b1" disabled={!bulk} onClick={applyBulk}>طبّق</button>
          {carriers.list.length > 0 && (
            <span className="bulk-ship">
              <select value={bulkCarrier} onChange={(e) => setBulkCarrier(e.target.value)}>
                {carriers.list.map((a) => <option key={a.carrier} value={a.carrier}>{carrierOf(a.carrier)?.name || a.carrier}</option>)}
              </select>
              <button className="b1 gold" disabled={sending} onClick={bulkSend}>{sending ? '… راهو يبعث' : '🚚 ابعث لشركة التوصيل'}</button>
            </span>
          )}
          <button className="b4" onClick={() => setSel(new Set())}>إلغاء</button>
        </div>
      )}
      <div className="box flush">
        <div className="tbl-wrap">
          <table className="tbl orders">
            <thead>
              <tr>
                <th><input type="checkbox" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} /></th>
                <th>#</th><th>الزبون</th><th>الولاية</th><th>المنتجات</th><th>المجموع</th><th>الحالة</th><th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('input,select,a,button')) setOpen(o) }} className="click">
                  <td><input type="checkbox" checked={sel.has(o.id)} onChange={() => setSel((s) => { const n = new Set(s); n.has(o.id) ? n.delete(o.id) : n.add(o.id); return n })} /></td>
                  <td><b dir="ltr">#{o.id}</b></td>
                  <td>{o.customer_name}<br /><a dir="ltr" className="small" href={`tel:${o.phone}`}>{o.phone}</a></td>
                  <td>{o.wilaya_name}<br /><small className="muted">{o.commune} · {o.delivery_type === 'home' ? '🏠' : '🏢'}</small></td>
                  <td className="items-cell">{itemsText(o.items)}</td>
                  <td><b>{da(o.total)}</b></td>
                  <td>
                    <select className="st-sel" value={o.status} style={{ color: statusOf(o.status).color }} onChange={(e) => setOrderStatus(o, e.target.value as OrderStatus)}>
                      {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </select>
                    {o.tracking && <small className="trk" dir="ltr" title={carrierOf(o.carrier)?.name}>🚚 {o.tracking}</small>}
                    {!o.tracking && o.ship_error && <small className="trk bad" title={o.ship_error}>⚠ ما تبعثش</small>}
                  </td>
                  <td className="small muted">{fmtDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !rows.length && <p className="muted center">ما كاين حتى طلبية.</p>}
        {loading && <p className="muted center">…</p>}
      </div>
      {count > PAGE && (
        <div className="pager">
          <button className="b4" disabled={page === 0} onClick={() => setPage(page - 1)}>→ السابقة</button>
          <span>{page + 1} / {Math.ceil(count / PAGE)}</span>
          <button className="b4" disabled={(page + 1) * PAGE >= count} onClick={() => setPage(page + 1)}>التالية ←</button>
        </div>
      )}
      {report && (
        <Modal title="نتيجة الإرسال" onClose={() => setReport(null)}>
          <div className="ship-rep">
            {report.map((x) => (
              <div key={x.id} className={x.ok ? 'good' : 'bad'}>
                <b dir="ltr">#{x.id}</b> {x.ok ? <>✔ <span dir="ltr">{x.tracking}</span>{x.warning && <small> — ⚠ {x.warning}</small>}</> : <>✖ {x.error}</>}
              </div>
            ))}
          </div>
        </Modal>
      )}
      {open && <OrderModal order={open} carriers={carriers} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load() }} onShipped={load} />}
    </>
  )
}

function OrderModal({ order, carriers, onClose, onSaved, onShipped }: { order: Order; carriers: ReturnType<typeof useCarriers>; onClose: () => void; onSaved: () => void; onShipped: () => void }) {
  const toast = useToast()
  const [o, setO] = useState<Order>(order)
  const [wilayas, setWilayas] = useState<Wilaya[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => { supabase.from('wilayas').select('*').order('code').then(({ data }) => setWilayas((data as Wilaya[]) || [])) }, [])
  const [communes, setCommunes] = useState<Commune[]>([])
  useEffect(() => { supabase.from('communes').select('*').eq('wilaya_code', o.wilaya_code).order('name_fr').then(({ data }) => setCommunes((data as Commune[]) || [])) }, [o.wilaya_code])
  const set = <K extends keyof Order>(k: K, v: Order[K]) => setO((x) => ({ ...x, [k]: v }))
  const [carrier, setCarrier] = useState('')
  useEffect(() => { if (!carrier && carriers.list.length) setCarrier(carriers.def && carriers.list.some((a) => a.carrier === carriers.def) ? carriers.def : carriers.list[0].carrier) }, [carriers, carrier])
  const [shipping, setShipping] = useState(false)
  const dirty = JSON.stringify({ ...o, status: order.status }) !== JSON.stringify(order)
  const cm = communes.find((c) => [c.name_ar, c.name_fr].some((n) => n.trim().toLowerCase() === o.commune.trim().toLowerCase()))
  async function refresh() {
    const { data } = await supabase.from('orders').select('*').eq('id', o.id).single()
    if (data) setO(data as Order)
  }
  async function sendShip(force = false) {
    if (dirty) return toast('احفظ التعديلات قبل ما تبعث', 'err')
    if (!carrier) return
    setShipping(true)
    const r = await ship<{ results: SendRes[] }>({ action: 'send', carrier, order_ids: [o.id], force })
    setShipping(false)
    if (!r.ok) return toast(r.error || 'مشكل', 'err')
    const x = r.results[0]
    if (x?.ok) toast(`تبعث ✓ Tracking: ${x.tracking}`)
    else toast(x?.error || 'ما تبعثش', 'err')
    await refresh(); onShipped()
  }
  async function track() {
    setShipping(true)
    const r = await ship<{ status: string }>({ action: 'track', order_id: o.id })
    setShipping(false)
    if (!r.ok) return toast(r.error || 'مشكل', 'err')
    toast(`الحالة: ${r.status || '—'}`); refresh()
  }
  const setItem = (i: number, p: Partial<OrderItem>) => set('items', o.items.map((it, k) => (k === i ? { ...it, ...p } : it)))
  const subtotal = o.items.reduce((a, i) => a + i.qty * i.price, 0)
  const total = subtotal + (Number(o.shipping) || 0)

  async function save() {
    setBusy(true)
    const w = wilayas.find((x) => x.code === Number(o.wilaya_code))
    const { error } = await supabase.from('orders').update({
      customer_name: o.customer_name, phone: o.phone, wilaya_code: o.wilaya_code, wilaya_name: w?.name_ar || o.wilaya_name,
      commune: o.commune, address: o.address, delivery_type: o.delivery_type, status: o.status, admin_note: o.admin_note,
      items: o.items, subtotal, shipping: Number(o.shipping) || 0, total,
    }).eq('id', o.id)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast('تحفظت الطلبية ✓'); onSaved()
  }
  async function del() {
    if (!confirm(`تمسح الطلبية #${o.id} نهائياً؟`)) return
    await supabase.from('orders').update({ status: 'cancelled' }).eq('id', o.id) // gives the stock back
    const { error } = await supabase.from('orders').delete().eq('id', o.id)
    if (error) return toast(error.message, 'err')
    toast('تمسحت'); onSaved()
  }
  const info = `طلب #${o.id}\n${o.customer_name}\n${o.phone}\n${o.wilaya_code} - ${o.wilaya_name} / ${o.commune}${o.address ? '\n' + o.address : ''}\n${o.delivery_type === 'home' ? 'للدار' : 'للمكتب'}\n${itemsText(o.items)}\nالمجموع: ${total} دج`
  const wa = waLink(o.phone, `السلام عليكم ${o.customer_name}، معاك Aymo Shop بخصوص الطلب تاعك #${o.id} (${itemsText(o.items)}) — المجموع ${total} دج. نأكدو؟`)

  return (
    <Modal title={<>الطلبية <span dir="ltr">#{o.id}</span> <StatusPill s={order.status} /></>} onClose={onClose} wide>
      <div className="quick">
        <a className="b3" href={`tel:${o.phone}`}>📞 عيّط</a>
        {wa && <a className="b3 wa" href={wa} target="_blank" rel="noreferrer">💬 واتساب</a>}
        <button className="b3" onClick={() => { navigator.clipboard.writeText(info); toast('تنسخت المعلومات ✓') }}>📋 نسخ</button>
      </div>
      <div className="st-pick">
        {STATUSES.map((s) => <button key={s.key} className={o.status === s.key ? 'on' : ''} style={{ '--c': s.color } as React.CSSProperties} onClick={() => set('status', s.key)}>{s.label}</button>)}
      </div>
      <div className="grid2">
        <label className="f"><span>الاسم</span><input value={o.customer_name} onChange={(e) => set('customer_name', e.target.value)} /></label>
        <label className="f"><span>الهاتف</span><input dir="ltr" value={o.phone} onChange={(e) => set('phone', e.target.value)} /></label>
        <label className="f"><span>الولاية</span>
          <select value={o.wilaya_code} onChange={(e) => set('wilaya_code', Number(e.target.value))}>
            {wilayas.map((w) => <option key={w.code} value={w.code}>{String(w.code).padStart(2, '0')} - {w.name_ar}</option>)}
            {!wilayas.length && <option value={o.wilaya_code}>{o.wilaya_name}</option>}
          </select>
        </label>
        <label className="f"><span>البلدية {o.commune && (cm ? <small className="good" dir="ltr">✔ {cm.name_fr}</small> : <small className="bad">⚠ ما تعرفتش — اختارها من القائمة</small>)}</span>
          <input list={`cm-${o.id}`} value={o.commune} onChange={(e) => set('commune', e.target.value)} />
          <datalist id={`cm-${o.id}`}>{communes.map((c) => <option key={c.id} value={c.name_ar}>{c.name_fr}</option>)}</datalist>
        </label>
        <label className="f"><span>التوصيل</span>
          <select value={o.delivery_type} onChange={(e) => set('delivery_type', e.target.value as 'home' | 'office')}>
            <option value="home">🏠 للدار</option><option value="office">🏢 للمكتب</option>
          </select>
        </label>
        <label className="f"><span>العنوان</span><input value={o.address} onChange={(e) => set('address', e.target.value)} /></label>
      </div>
      <h4>المنتجات</h4>
      <div className="oitems">
        {o.items.map((it, i) => (
          <div key={i} className="oitem">
            {it.image ? <img src={it.image} alt="" /> : <span className="noimg" />}
            <div className="grow">
              <b>{it.title}</b>
              <small>{Object.entries(it.options || {}).map(([k, v]) => `${k}: ${v}`).join(' · ')}{it.sku ? ` · SKU ${it.sku}` : ''}</small>
              {it.offer && <small className="good">🎁 {it.offer}</small>}
            </div>
            <label>الكمية<input type="number" min={1} value={it.qty} onChange={(e) => setItem(i, { qty: Math.max(1, Number(e.target.value)) })} /></label>
            <label>السعر<input type="number" min={0} value={it.price} onChange={(e) => setItem(i, { price: Math.max(0, Number(e.target.value)) })} /></label>
            {o.items.length > 1 && <button className="x" onClick={() => set('items', o.items.filter((_, k) => k !== i))} title="نحّي">✕</button>}
          </div>
        ))}
      </div>
      <div className="totals">
        <div><span>المنتجات</span><b>{da(subtotal)}</b></div>
        <div><span>التوصيل</span><input type="number" min={0} value={o.shipping} onChange={(e) => set('shipping', Number(e.target.value))} /></div>
        <div className="tot"><span>المجموع</span><b>{da(total)}</b></div>
      </div>
      <div className="shipbox">
        <h4>🚚 شركة التوصيل</h4>
        {o.tracking ? (
          <div className="ship-on">
            {carrierOf(o.carrier) && <CarrierLogo c={carrierOf(o.carrier)!} size="sm" />}
            <div className="grow">
              <b>{carrierOf(o.carrier)?.name || o.carrier}</b>
              <div>Tracking: <b dir="ltr" className="copy" onClick={() => { navigator.clipboard.writeText(o.tracking!); toast('تنسخ ✓') }}>{o.tracking}</b></div>
              <small className="muted">الحالة عندهم: {o.carrier_status || '—'}{o.shipped_at ? ` · ${new Date(o.shipped_at).toLocaleString('fr-DZ')}` : ''}</small>
              {o.ship_error && <small className="bad">⚠ {o.ship_error}</small>}
            </div>
            <div className="col">
              <button className="b3" disabled={shipping} onClick={track}>🔄 تحديث الحالة</button>
              {o.label_url && <a className="b3" href={o.label_url} target="_blank" rel="noreferrer">🧾 البوليصة</a>}
            </div>
          </div>
        ) : carriers.list.length ? (
          <div className="ship-send">
            <select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
              {carriers.list.map((a) => <option key={a.carrier} value={a.carrier}>{carrierOf(a.carrier)?.name || a.carrier}</option>)}
            </select>
            <button className="b1 gold" disabled={shipping} onClick={() => sendShip()}>{shipping ? '… راهو يبعث' : 'ابعث الطرد'}</button>
            {o.ship_error && <p className="note bad">⚠ آخر محاولة: {o.ship_error}</p>}
          </div>
        ) : <p className="muted">ما ربطت حتى شركة. روح لـ <a href="#/admin/shipping">شركات التوصيل</a> باش تربط.</p>}
        {o.tracking && <button className="linkish" disabled={shipping} onClick={() => { if (confirm('تعاود تبعثو؟ (يتخلق طرد جديد عندهم)')) sendShip(true) }}>عاود الإرسال</button>}
      </div>
      {o.customer_note && <p className="note">📝 ملاحظة الزبون: {o.customer_note}</p>}
      {o.extra && Object.keys(o.extra).length > 0 && (
        <div className="note">{Object.entries(o.extra).map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}</div>
      )}
      <label className="f"><span>ملاحظة داخلية (ما يشوفهاش الزبون)</span><textarea rows={2} value={o.admin_note} onChange={(e) => set('admin_note', e.target.value)} /></label>
      <details className="meta">
        <summary>معلومات تقنية</summary>
        <div><b>التاريخ:</b> {new Date(o.created_at).toLocaleString('fr-DZ')}</div>
        <div><b>المصدر:</b> {o.source || '—'}</div>
        <div dir="ltr" className="small"><b>event_id:</b> {o.event_id}</div>
        <div dir="ltr" className="small muted">{o.user_agent}</div>
      </details>
      <div className="modal-f">
        <button className="b-danger" onClick={del}>🗑 مسح</button>
        <span className="grow" />
        <button className="b4" onClick={onClose}>إلغاء</button>
        <button className="b1" disabled={busy} onClick={save}>{busy ? '…' : 'حفظ'}</button>
      </div>
    </Modal>
  )
}
