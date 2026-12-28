import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Settings, Wilaya } from '../lib/types'
import { Toggle, useToast } from './ui'

export default function Delivery() {
  const toast = useToast()
  const [rows, setRows] = useState<Wilaya[]>([])
  const [orig, setOrig] = useState('')
  const [s, setS] = useState<Settings | null>(null)
  const [q, setQ] = useState('')
  const [home, setHome] = useState('')
  const [office, setOffice] = useState('')
  const [busy, setBusy] = useState(false)
  const [add, setAdd] = useState({ code: '', name_ar: '', name_fr: '' })

  async function load() {
    const [w, st] = await Promise.all([supabase.from('wilayas').select('*').order('code'), supabase.from('settings').select('*').eq('id', 1).single()])
    setRows((w.data as Wilaya[]) || []); setOrig(JSON.stringify(w.data)); setS(st.data as Settings)
  }
  useEffect(() => { load() }, [])
  const dirty = JSON.stringify(rows) !== orig
  const upd = (code: number, v: Partial<Wilaya>) => setRows((r) => r.map((x) => (x.code === code ? { ...x, ...v } : x)))
  const num = (v: string) => (v === '' ? null : Math.max(0, Math.round(Number(v))))

  async function saveSetting(v: Partial<Settings>) {
    const { error } = await supabase.from('settings').update(v).eq('id', 1)
    if (error) return toast(error.message, 'err')
    setS((x) => x && { ...x, ...v }); toast('تحفظ ✓')
  }
  async function save() {
    setBusy(true)
    const { error } = await supabase.from('wilayas').upsert(rows)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    setOrig(JSON.stringify(rows)); toast('تحفظو الأسعار ✓')
  }
  async function addW() {
    const code = Number(add.code)
    if (!code || !add.name_ar.trim()) return toast('اكتب الرقم والاسم', 'err')
    const { error } = await supabase.from('wilayas').insert({ code, name_ar: add.name_ar.trim(), name_fr: add.name_fr.trim() || add.name_ar.trim(), home_price: null, office_price: null })
    if (error) return toast(error.message.includes('duplicate') ? 'هاد الرقم كاين' : error.message, 'err')
    setAdd({ code: '', name_ar: '', name_fr: '' }); load()
  }
  const officeOn = !!s?.office_delivery_enabled
  const list = rows.filter((w) => !q || w.name_ar.includes(q) || w.name_fr.toLowerCase().includes(q.toLowerCase()) || String(w.code) === q)

  return (
    <>
      <div className="ph"><h1>التوصيل</h1><button className="b1" disabled={!dirty || busy} onClick={save}>{busy ? '…' : dirty ? 'حفظ التغييرات' : 'محفوظ ✓'}</button></div>
      <div className="two">
        <div className="box">
          <h3>نوع التوصيل</h3>
          <div className="seg">
            <button className={officeOn ? '' : 'on'} onClick={() => saveSetting({ office_delivery_enabled: false })}>🏠 للدار برك</button>
            <button className={officeOn ? 'on' : ''} onClick={() => saveSetting({ office_delivery_enabled: true })}>🏠 للدار + 🏢 للمكتب</button>
          </div>
          <label className="f"><span>التوصيل مجاني ابتداءً من (DA) — خليه فارغ باش تحبسو</span>
            <input type="number" key={String(s?.free_shipping_threshold)} defaultValue={s?.free_shipping_threshold ?? ''} onBlur={(e) => saveSetting({ free_shipping_threshold: e.target.value === '' ? null : Number(e.target.value) })} />
          </label>
        </div>
        <div className="box">
          <h3>تبديل جماعي</h3>
          <div className="row wrap">
            <input type="number" placeholder="سعر الدار" value={home} onChange={(e) => setHome(e.target.value)} />
            {officeOn && <input type="number" placeholder="سعر المكتب" value={office} onChange={(e) => setOffice(e.target.value)} />}
            <button className="b3" onClick={() => setRows((r) => r.map((w) => ({ ...w, ...(home !== '' ? { home_price: num(home) } : {}), ...(office !== '' ? { office_price: num(office) } : {}) })))}>طبّق على كل الولايات</button>
            <button className="b4" onClick={() => setRows((r) => r.map((w) => ({ ...w, active: true })))}>شعّل الكل</button>
          </div>
          <p className="small muted">من بعد اضغط "حفظ التغييرات" الفوق.</p>
        </div>
      </div>
      <div className="filters"><input className="grow" placeholder="🔎 بحث ولاية…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="box flush">
        <div className="tbl-wrap"><table className="tbl wil">
          <thead><tr><th>#</th><th>الولاية</th><th>مفعّلة</th><th>🏠 للدار</th><th>سعر الدار</th>{officeOn && <><th>🏢 للمكتب</th><th>سعر المكتب</th></>}</tr></thead>
          <tbody>
            {list.map((w) => (
              <tr key={w.code} className={w.active ? '' : 'off'}>
                <td>{String(w.code).padStart(2, '0')}</td>
                <td><b>{w.name_ar}</b> <small className="muted">{w.name_fr}</small></td>
                <td><Toggle checked={w.active} onChange={(v) => upd(w.code, { active: v })} /></td>
                <td><Toggle checked={w.home_enabled} onChange={(v) => upd(w.code, { home_enabled: v })} /></td>
                <td><input type="number" min={0} value={w.home_price ?? ''} onChange={(e) => upd(w.code, { home_price: num(e.target.value) })} /></td>
                {officeOn && <>
                  <td><Toggle checked={w.office_enabled} onChange={(v) => upd(w.code, { office_enabled: v })} /></td>
                  <td><input type="number" min={0} value={w.office_price ?? ''} onChange={(e) => upd(w.code, { office_price: num(e.target.value) })} /></td>
                </>}
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
      <div className="box">
        <h3>زيد ولاية</h3>
        <div className="row wrap">
          <input type="number" placeholder="الرقم" value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} />
          <input placeholder="الاسم بالعربية" value={add.name_ar} onChange={(e) => setAdd({ ...add, name_ar: e.target.value })} />
          <input placeholder="Nom (FR)" dir="ltr" value={add.name_fr} onChange={(e) => setAdd({ ...add, name_fr: e.target.value })} />
          <button className="b3" onClick={addW}>زيد</button>
        </div>
      </div>
      <p className="small muted">ولاية مطفية ولا سعر فارغ = الزبون ما يقدرش يطلب بهاد الطريقة.</p>
    </>
  )
}
