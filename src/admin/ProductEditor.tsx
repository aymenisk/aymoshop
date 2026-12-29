import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Category, Offer, OptionDisplay, Product, ProductOption, Variant } from '../lib/types'
import { colorHex, combos, da, slugify, variantKey } from '../lib/util'
import { Toggle, Uploader, useToast } from './ui'
import LandingEditor from './LandingEditor'

type Row = Omit<Variant, 'id' | 'product_id'> & { id?: number; key: string }

const EMPTY: Omit<Product, 'id' | 'created_at'> = {
  title: '', slug: '', description: '', price: 0, compare_at_price: null, category_id: null, images: [], options: [], offers: [], landing: [], landing_position: 'below',
  active: true, featured: false, track_stock: false, stock: 0, sort: 0,
}
const PRESETS: ProductOption[] = [
  { name: 'المقاس', values: ['S', 'M', 'L', 'XL', 'XXL'], display: 'buttons' },
  { name: 'المقاس', values: ['38', '40', '42', '44', '46'], display: 'buttons' },
  { name: 'المقاس', values: ['30', '32', '34', '36', '38'], display: 'buttons' },
  { name: 'اللون', values: [], display: 'swatch', colors: {} },
]
const DISPLAYS: [OptionDisplay, string, string][] = [
  ['buttons', 'أزرار', 'S M L'],
  ['swatch', 'دوائر ألوان', 'كل قيمة عندها لون'],
  ['image', 'صور', 'صورة المتغير'],
  ['select', 'قائمة', 'قائمة منسدلة'],
  ['radio', 'خيارات', 'سطر لكل قيمة'],
]

function OptionEditor({ opt, onChange, onRemove }: { opt: ProductOption; onChange: (o: ProductOption) => void; onRemove: () => void }) {
  const [txt, setTxt] = useState('')
  const display = opt.display || 'buttons'
  function add() {
    const vals = txt.split(/[,،]/).map((v) => v.trim()).filter((v) => v && !opt.values.includes(v))
    if (vals.length) {
      const colors = display === 'swatch' ? { ...(opt.colors || {}), ...Object.fromEntries(vals.map((v) => [v, opt.colors?.[v] || colorHex(v)])) } : opt.colors
      onChange({ ...opt, values: [...opt.values, ...vals], colors })
    }
    setTxt('')
  }
  function setDisplay(d: OptionDisplay) {
    const colors = d === 'swatch' ? Object.fromEntries(opt.values.map((v) => [v, opt.colors?.[v] || colorHex(v)])) : opt.colors
    onChange({ ...opt, display: d, colors })
  }
  return (
    <div className="optbox">
      <div className="row">
        <input className="grow" placeholder="اسم الخيار (مثلاً: المقاس، اللون، القماش)" value={opt.name} onChange={(e) => onChange({ ...opt, name: e.target.value })} />
        <button className="b4" onClick={onRemove}>مسح</button>
      </div>
      <div className="row wrap">
        <span className="small muted">كيفاش يبان للزبون:</span>
        <div className="seg sm">{DISPLAYS.map(([d, l, t]) => <button key={d} type="button" title={t} className={display === d ? 'on' : ''} onClick={() => setDisplay(d)}>{l}</button>)}</div>
      </div>
      <div className="vals">
        {opt.values.map((v, i) => (
          <span key={v} className="val">
            {display === 'swatch' && <input type="color" value={opt.colors?.[v] || colorHex(v)} title="بدّل اللون" onChange={(e) => onChange({ ...opt, colors: { ...(opt.colors || {}), [v]: e.target.value } })} />}
            {v}
            {i > 0 && <button title="قدّم" onClick={() => { const a = [...opt.values];[a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange({ ...opt, values: a }) }}>›</button>}
            <button onClick={() => onChange({ ...opt, values: opt.values.filter((x) => x !== v) })} aria-label="مسح">×</button>
          </span>
        ))}
        <input placeholder={display === 'swatch' ? 'اسم اللون + Enter' : 'قيمة + Enter (ولا بزاف بفاصلة)'} value={txt} onChange={(e) => setTxt(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} onBlur={add} />
      </div>
      {display === 'swatch' && <p className="small muted">اضغط على الدائرة الملوّنة باش تختار اللون بالضبط.</p>}
      {display === 'image' && <p className="small muted">من بعد "توليد المتغيرات"، حط صورة لكل متغير في الجدول (عمود الصورة).</p>}
    </div>
  )
}

function VariantImage({ value, images, onChange, onUploaded }: { value: string | null; images: string[]; onChange: (v: string | null) => void; onUploaded: (u: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="vimg">
      <button type="button" onClick={() => setOpen((o) => !o)} title="صورة المتغير">{value ? <img src={value} alt="" /> : <span>＋</span>}</button>
      {open && (
        <div className="vimg-pop" onMouseLeave={() => setOpen(false)}>
          <div className="vimg-list">
            <button type="button" className={value ? '' : 'on'} onClick={() => { onChange(null); setOpen(false) }}>—</button>
            {images.map((src) => <button key={src} type="button" className={value === src ? 'on' : ''} onClick={() => { onChange(src); setOpen(false) }}><img src={src} alt="" /></button>)}
          </div>
          <Uploader compact multiple={false} folder="products" title="رفع صورة جديدة" onUploaded={([u]) => { onUploaded(u); setOpen(false) }} />
        </div>
      )}
    </div>
  )
}

export default function ProductEditor() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const toast = useToast()
  const [p, setP] = useState<Omit<Product, 'id' | 'created_at'> & { id?: number }>(EMPTY)
  const [slugTouched, setSlugTouched] = useState(false)
  const [cats, setCats] = useState<Category[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [ready, setReady] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [url, setUrl] = useState('')

  useEffect(() => {
    supabase.from('categories').select('*').order('sort').then(({ data }) => setCats((data as Category[]) || []))
    if (isNew) { setP(EMPTY); setRows([]); setReady(true); setSlugTouched(false); return }
    ;(async () => {
      const { data } = await supabase.from('products').select('*').eq('id', id).single()
      const { data: vs } = await supabase.from('variants').select('*').eq('product_id', id).order('sort')
      if (!data) { toast('المنتج ما كاينش', 'err'); nav('/admin/products'); return }
      setP(data as Product); setSlugTouched(true)
      setRows(((vs as Variant[]) || []).map((v) => ({ ...v, key: variantKey(v.options) })))
      setReady(true)
    })()
  }, [id])

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }))
  const opts = p.options || []
  const setOpts = (o: ProductOption[]) => set('options', o)

  const wanted = useMemo(() => combos(opts).map(variantKey).join('|'), [JSON.stringify(opts)])
  const have = rows.map((r) => r.key).join('|')
  const stale = opts.some((o) => o.values.length) && wanted !== have

  function regen() {
    const old = new Map(rows.map((r) => [r.key, r]))
    setRows(combos(opts).map((c, i) => {
      const k = variantKey(c)
      return old.get(k) ? { ...old.get(k)!, sort: i } : { key: k, options: c, price: null, compare_at_price: null, stock: 0, sku: null, image_url: null, active: true, sort: i }
    }))
  }
  const setRow = (i: number, v: Partial<Row>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...v } : x)))
  const moveImg = (i: number, d: number) => {
    const a = [...p.images]; const j = i + d
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]; set('images', a)
  }

  async function save() {
    if (!p.title.trim()) return toast('اكتب اسم المنتج', 'err')
    if (!(Number(p.price) >= 0)) return toast('السعر ماشي صحيح', 'err')
    if (stale) return toast('الخيارات تبدّلو: اضغط "توليد المتغيرات" قبل الحفظ', 'err')
    setSaving(true)
    let desc = p.description || ''
    if (desc && !/<[a-z][\s\S]*>/i.test(desc)) {
      desc = desc.split(/\n{2,}/).map((x) => `<p>${x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`).join('')
    }
    const options = opts.map((o) => {
      const values = o.values.map((v) => v.trim()).filter(Boolean)
      const colors = o.display === 'swatch' ? Object.fromEntries(values.map((v) => [v, o.colors?.[v] || colorHex(v)])) : undefined
      return { name: o.name.trim(), values, display: o.display || 'buttons', ...(colors ? { colors } : {}) }
    }).filter((o) => o.name && o.values.length)
    const offers: Offer[] = (p.offers || []).filter((o) => Number(o.qty) >= 1 && Number(o.price) > 0)
      .map((o) => ({ qty: Number(o.qty), price: Number(o.price), ...(o.label?.trim() ? { label: o.label.trim() } : {}), ...(o.badge?.trim() ? { badge: o.badge.trim() } : {}) }))
      .sort((a, b) => a.qty - b.qty)
    const body = {
      title: p.title.trim(), slug: slugify(p.slug || p.title), description: desc, price: Number(p.price) || 0,
      compare_at_price: p.compare_at_price ? Number(p.compare_at_price) : null, category_id: p.category_id || null, images: p.images || [],
      options, offers, landing_position: p.landing_position === 'above' ? 'above' : 'below', landing: (p.landing || []).filter((b) => b.type === 'button' || b.type === 'text' ? true : !!(b as { url?: string }).url), active: !!p.active, featured: !!p.featured, track_stock: !!p.track_stock, stock: Number(p.stock) || 0, sort: Number(p.sort) || 0,
    }
    const res = isNew ? await supabase.from('products').insert(body).select().single() : await supabase.from('products').update(body).eq('id', id).select().single()
    if (res.error) { setSaving(false); return toast(res.error.message.includes('slug') ? 'الرابط (slug) مستعمل في منتج آخر' : res.error.message, 'err') }
    const pid = res.data.id as number
    const keep = options.length ? rows : []
    const { data: existing } = await supabase.from('variants').select('id').eq('product_id', pid)
    const keepIds = new Set(keep.filter((r) => r.id).map((r) => r.id))
    const gone = (existing || []).map((v) => v.id).filter((x) => !keepIds.has(x))
    if (gone.length) await supabase.from('variants').delete().in('id', gone)
    const out = (r: Row, i: number) => ({
      product_id: pid, options: r.options, price: r.price === null || (r.price as unknown) === '' ? null : Number(r.price),
      compare_at_price: r.compare_at_price === null || (r.compare_at_price as unknown) === '' ? null : Number(r.compare_at_price),
      stock: Number(r.stock) || 0, sku: r.sku || null, image_url: r.image_url || null, active: r.active, sort: i,
    })
    for (const [i, r] of keep.entries()) if (r.id) { const { error } = await supabase.from('variants').update(out(r, i)).eq('id', r.id); if (error) toast(error.message, 'err') }
    const fresh = keep.map((r, i) => ({ r, i })).filter(({ r }) => !r.id).map(({ r, i }) => out(r, i))
    if (fresh.length) { const { error } = await supabase.from('variants').insert(fresh); if (error) toast(error.message, 'err') }
    setSaving(false)
    toast('تحفظ المنتج ✓')
    if (isNew) nav(`/admin/products/${pid}`, { replace: true })
    else {
      const { data: vs } = await supabase.from('variants').select('*').eq('product_id', pid).order('sort')
      setRows(((vs as Variant[]) || []).map((v) => ({ ...v, key: variantKey(v.options) })))
      setP(res.data as Product)
    }
  }

  if (!ready) return <div className="muted">…</div>
  const offers = p.offers || []
  const setOffer = (i: number, v: Partial<Offer>) => set('offers', offers.map((o, k) => (k === i ? { ...o, ...v } : o)))

  return (
    <>
      <div className="ph">
        <h1>{isNew ? 'منتج جديد' : 'تعديل المنتج'}</h1>
        <div className="row">
          {!isNew && <a className="b4" href={`${location.pathname}#/p/${p.slug}`} target="_blank" rel="noreferrer">عرض في المتجر ↗</a>}
          <button className="b1" onClick={save} disabled={saving}>{saving ? '…' : 'حفظ'}</button>
        </div>
      </div>
      <div className="editor">
        <div className="col-main">
          <div className="box">
            <label className="f"><span>اسم المنتج</span>
              <input value={p.title} onChange={(e) => { set('title', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)) }} /></label>
            <label className="f"><span>الرابط (slug)</span>
              <div className="prefix"><span dir="ltr">/p/</span><input dir="ltr" value={p.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value) }} /></div></label>
            <label className="f"><span>الوصف</span>
              <textarea rows={7} value={p.description} onChange={(e) => set('description', e.target.value)} placeholder="اكتب الوصف عادي. كل سطر فارغ = فقرة جديدة. (HTML مقبول)" /></label>
          </div>

          <div className="box">
            <h3>الصور <small className="muted">{p.images.length ? `${p.images.length} صور · الأولى هي الرئيسية` : ''}</small></h3>
            {p.images.length > 0 && (
              <div className="imgs">
                {p.images.map((src, i) => (
                  <div key={src} className="imgc">
                    <img src={src} alt="" />
                    {i === 0 ? <span className="main-tag">الرئيسية</span> : <button className="mk" onClick={() => set('images', [src, ...p.images.filter((x) => x !== src)])}>اجعلها الرئيسية</button>}
                    <div className="imgc-a">
                      <button onClick={() => moveImg(i, -1)} title="قدّم">→</button>
                      <button onClick={() => moveImg(i, 1)} title="أخّر">←</button>
                      <button onClick={() => set('images', p.images.filter((x) => x !== src))} title="مسح">🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Uploader folder="products" onUploaded={(u) => set('images', [...p.images, ...u])} />
            <details className="url-add">
              <summary>عندك رابط صورة؟</summary>
              <div className="row">
                <input className="grow" dir="ltr" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
                <button className="b3" onClick={() => { if (/^https?:\/\//.test(url.trim())) { set('images', [...p.images, url.trim()]); setUrl('') } }}>زيد</button>
              </div>
            </details>
          </div>

          <LandingEditor value={p.landing || []} onChange={(v) => set('landing', v)} position={p.landing_position || 'below'} onPosition={(v) => set('landing_position', v)} />

          <div className="box">
            <h3>المتغيرات (Variants)</h3>
            <p className="small muted">زيد خيارات كيما المقاس واللون، ومن بعد اضغط "توليد المتغيرات". كل متغير عندو السعر والمخزون تاعو.</p>
            {opts.map((o, i) => <OptionEditor key={i} opt={o} onChange={(n) => setOpts(opts.map((x, k) => (k === i ? n : x)))} onRemove={() => setOpts(opts.filter((_, k) => k !== i))} />)}
            <div className="row wrap">
              <button className="b3" onClick={() => setOpts([...opts, { name: '', values: [], display: 'buttons' }])}>+ خيار</button>
              {PRESETS.map((pr, i) => (
                <button key={i} className="b4" onClick={() => setOpts([...opts, { ...pr, values: [...pr.values], colors: pr.colors ? {} : undefined }])}>
                  + {pr.name}{pr.values.length ? ` (${pr.values[0]}…)` : ''}
                </button>
              ))}
            </div>
            {opts.length > 0 && (
              <div className={'regen' + (stale ? ' warn' : '')}>
                {stale && <span>⚠️ الخيارات تبدّلو، لازم تولّد المتغيرات من جديد</span>}
                <button className="b1" onClick={regen}>توليد المتغيرات</button>
              </div>
            )}
            {rows.length > 0 && (
              <>
                <div className="row wrap apply-all">
                  <span className="small">طبّق على الكل:</span>
                  <input type="number" placeholder="السعر" onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value; setRows((r) => r.map((x) => ({ ...x, price: v === '' ? null : Number(v) }))) } }} />
                  <input type="number" placeholder="المخزون" onKeyDown={(e) => { if (e.key === 'Enter') { const v = Number((e.target as HTMLInputElement).value) || 0; setRows((r) => r.map((x) => ({ ...x, stock: v }))) } }} />
                  <small className="muted">(اكتب واضغط Enter)</small>
                </div>
                <div className="tbl-wrap">
                  <table className="tbl vars">
                    <thead><tr><th>المتغير</th><th>السعر</th><th>السعر قبل</th><th>المخزون</th><th>SKU</th><th>الصورة</th><th>ظاهر</th></tr></thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={r.key} className={r.active ? '' : 'off'}>
                          <td><b>{Object.values(r.options).join(' / ')}</b></td>
                          <td><input type="number" placeholder={String(p.price || '')} value={r.price ?? ''} onChange={(e) => setRow(i, { price: e.target.value === '' ? null : Number(e.target.value) })} /></td>
                          <td><input type="number" value={r.compare_at_price ?? ''} onChange={(e) => setRow(i, { compare_at_price: e.target.value === '' ? null : Number(e.target.value) })} /></td>
                          <td><input type="number" value={r.stock} onChange={(e) => setRow(i, { stock: Number(e.target.value) })} /></td>
                          <td><input dir="ltr" value={r.sku || ''} onChange={(e) => setRow(i, { sku: e.target.value })} /></td>
                          <td><VariantImage value={r.image_url} images={p.images} onChange={(v) => setRow(i, { image_url: v })} onUploaded={(u) => { set('images', [...p.images, u]); setRow(i, { image_url: u }) }} /></td>
                          <td><Toggle checked={r.active} onChange={(v) => setRow(i, { active: v })} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="col-side">
          <div className="box">
            <h3>السعر</h3>
            <label className="f"><span>سعر البيع (DA)</span><input type="number" min={0} value={p.price} onChange={(e) => set('price', Number(e.target.value))} /></label>
            <label className="f"><span>السعر قبل التخفيض (اختياري)</span><input type="number" min={0} value={p.compare_at_price ?? ''} onChange={(e) => set('compare_at_price', e.target.value === '' ? null : Number(e.target.value))} /></label>
          </div>
          <div className="box">
            <h3>عروض الكمية</h3>
            <p className="small muted">مثال: قطعة 2900، زوج 5400، ثلاثة 7500. الزبون يختار العرض ويختار اللون والمقاس لكل قطعة.</p>
            {offers.map((o, i) => (
              <div key={i} className="offer-ed">
                <label className="f"><span>عدد القطع</span><input type="number" min={1} value={o.qty} onChange={(e) => setOffer(i, { qty: Number(e.target.value) })} /></label>
                <label className="f"><span>السعر الكامل</span><input type="number" min={0} value={o.price} onChange={(e) => setOffer(i, { price: Number(e.target.value) })} /></label>
                <label className="f"><span>اسم العرض (اختياري)</span><input value={o.label || ''} placeholder={o.qty === 2 ? 'زوج قطع' : ''} onChange={(e) => setOffer(i, { label: e.target.value })} /></label>
                <label className="f"><span>شارة (اختياري)</span><input value={o.badge || ''} placeholder="الأكثر طلباً" onChange={(e) => setOffer(i, { badge: e.target.value })} /></label>
                <button className="x" onClick={() => set('offers', offers.filter((_, k) => k !== i))} aria-label="حذف">✕</button>
                {o.qty > 1 && Number(p.price) > 0 && <small className="good">يوفّر {da(o.qty * Number(p.price) - o.price)} على {o.qty} قطع</small>}
              </div>
            ))}
            <button className="b3" onClick={() => { const n = offers.length ? Math.max(...offers.map((o) => o.qty)) + 1 : 2; set('offers', [...offers, { qty: n, price: n * (Number(p.price) || 0) }]) }}>+ زيد عرض</button>
          </div>
          <div className="box">
            <h3>الحالة</h3>
            <Toggle checked={!!p.active} onChange={(v) => set('active', v)} label="ظاهر في المتجر" />
            <Toggle checked={!!p.featured} onChange={(v) => set('featured', v)} label="مميز (الأكثر طلباً)" />
            <label className="f"><span>التصنيف</span>
              <select value={p.category_id || ''} onChange={(e) => set('category_id', e.target.value ? Number(e.target.value) : null)}>
                <option value="">بلا تصنيف</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="f"><span>الترتيب (رقم صغير = لول)</span><input type="number" value={p.sort ?? 0} onChange={(e) => set('sort', Number(e.target.value))} /></label>
          </div>
          <div className="box">
            <h3>المخزون</h3>
            <Toggle checked={!!p.track_stock} onChange={(v) => set('track_stock', v)} label="تتبع المخزون" />
            <p className="small muted">{p.track_stock ? 'كي يكمل المخزون، الزبون ما يقدرش يطلب.' : 'المخزون غير محدود.'}</p>
            {p.track_stock && !rows.length && <label className="f"><span>الكمية</span><input type="number" value={p.stock ?? 0} onChange={(e) => set('stock', Number(e.target.value))} /></label>}
            {p.track_stock && rows.length > 0 && <p className="small muted">المخزون يتحط لكل متغير في الجدول.</p>}
          </div>
        </div>
      </div>
    </>
  )
}
