import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Category, Product } from '../lib/types'
import { da } from '../lib/util'
import { Toggle, useToast } from './ui'

export default function Products() {
  const toast = useToast()
  const nav = useNavigate()
  const [rows, setRows] = useState<Product[] | null>(null)
  const [cats, setCats] = useState<Category[]>([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const load = () => supabase.from('products').select('*, variants(id, stock, active)').order('sort').order('created_at', { ascending: false }).then(({ data }) => setRows((data as Product[]) || []))
  useEffect(() => { load(); supabase.from('categories').select('*').order('sort').then(({ data }) => setCats((data as Category[]) || [])) }, [])

  async function patch(p: Product, v: Partial<Product>) {
    setRows((r) => r && r.map((x) => (x.id === p.id ? { ...x, ...v } : x)))
    const { error } = await supabase.from('products').update(v).eq('id', p.id)
    if (error) { toast(error.message, 'err'); load() }
  }
  async function dup(p: Product) {
    const { data: full } = await supabase.from('products').select('*, variants(*)').eq('id', p.id).single()
    if (!full) return
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, created_at, variants, ...rest } = full as Product
    const { data, error } = await supabase.from('products').insert({ ...rest, title: rest.title + ' (نسخة)', slug: rest.slug + '-' + Date.now().toString(36), active: false }).select().single()
    if (error) return toast(error.message, 'err')
    if (variants?.length) {
      await supabase.from('variants').insert(variants.map((v) => ({ product_id: data.id, options: v.options, price: v.price, compare_at_price: v.compare_at_price, stock: v.stock, sku: v.sku, image_url: v.image_url, active: v.active, sort: v.sort })))
    }
    toast('تنسخ المنتج ✓ (مخفي حتى تشعّلو)')
    nav(`/admin/products/${data.id}`)
  }
  async function del(p: Product) {
    if (!confirm(`تمسح "${p.title}"؟`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) return toast(error.message, 'err')
    toast('تمسح'); load()
  }
  const list = (rows || []).filter((p) => (!q || p.title.toLowerCase().includes(q.toLowerCase())) && (!cat || String(p.category_id) === cat))
  const stockOf = (p: Product) => {
    if (!p.track_stock) return '∞'
    const vs = (p.variants || []).filter((v) => v.active)
    return vs.length ? vs.reduce((a, v) => a + v.stock, 0) : p.stock
  }
  return (
    <>
      <div className="ph">
        <h1>المنتجات <small className="muted">({rows?.length ?? '…'})</small></h1>
        <Link className="b1" to="/admin/products/new">+ منتج جديد</Link>
      </div>
      <div className="filters">
        <input className="grow" placeholder="🔎 بحث…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">كل التصنيفات</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="box flush">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th /><th>المنتج</th><th>السعر</th><th>المخزون</th><th>ظاهر</th><th>مميز</th><th /></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/admin/products/${p.id}`}>{p.images[0] ? <img className="thumb" src={p.images[0]} alt="" /> : <span className="thumb noimg" />}</Link></td>
                  <td>
                    <Link to={`/admin/products/${p.id}`}><b>{p.title}</b></Link>
                    <br /><small className="muted">{cats.find((c) => c.id === p.category_id)?.name || 'بلا تصنيف'} · {(p.variants || []).length} متغير{p.offers?.length ? ' · 🎁 عروض' : ''}</small>
                  </td>
                  <td>{da(p.price)}{p.compare_at_price ? <><br /><s className="small muted">{da(p.compare_at_price)}</s></> : null}</td>
                  <td>{stockOf(p)}</td>
                  <td><Toggle checked={p.active} onChange={(v) => patch(p, { active: v })} /></td>
                  <td><Toggle checked={p.featured} onChange={(v) => patch(p, { featured: v })} /></td>
                  <td className="acts">
                    <a className="b4" href={`${location.pathname}#/p/${p.slug}`} target="_blank" rel="noreferrer" title="شوف">👁</a>
                    <button className="b4" onClick={() => dup(p)} title="نسخ">⧉</button>
                    <button className="b4" onClick={() => del(p)} title="مسح">🗑</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows && !list.length && <p className="muted center">ما كاين حتى منتج. <Link to="/admin/products/new">زيد الأول</Link></p>}
      </div>
    </>
  )
}
