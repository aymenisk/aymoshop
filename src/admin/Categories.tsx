import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Category } from '../lib/types'
import { slugify } from '../lib/util'
import { Modal, Toggle, Uploader, useToast } from './ui'

type Edit = Partial<Category> & { name: string }

export default function Categories() {
  const toast = useToast()
  const [rows, setRows] = useState<(Category & { n?: number })[]>([])
  const [edit, setEdit] = useState<Edit | null>(null)
  const load = async () => {
    const [{ data }, { data: ps }] = await Promise.all([
      supabase.from('categories').select('*').order('sort'),
      supabase.from('products').select('category_id'),
    ])
    const n = new Map<number, number>()
    ;(ps || []).forEach((p) => p.category_id && n.set(p.category_id, (n.get(p.category_id) || 0) + 1))
    setRows(((data as Category[]) || []).map((c) => ({ ...c, n: n.get(c.id) || 0 })))
  }
  useEffect(() => { load() }, [])

  async function save() {
    if (!edit?.name.trim()) return toast('اكتب الاسم', 'err')
    const body = { name: edit.name.trim(), slug: slugify(edit.slug || edit.name), image_url: edit.image_url || null, active: edit.active ?? true, sort: Number(edit.sort) || 0 }
    const { error } = edit.id ? await supabase.from('categories').update(body).eq('id', edit.id) : await supabase.from('categories').insert(body)
    if (error) return toast(error.message.includes('slug') ? 'الرابط مستعمل' : error.message, 'err')
    toast('تحفظ ✓'); setEdit(null); load()
  }
  async function del(c: Category & { n?: number }) {
    if (!confirm(`تمسح "${c.name}"؟${c.n ? ` (${c.n} منتجات يوليو بلا تصنيف)` : ''}`)) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) return toast(error.message, 'err')
    load()
  }
  async function move(i: number, d: number) {
    const a = [...rows]; const j = i + d
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]
    setRows(a)
    await Promise.all(a.map((c, k) => supabase.from('categories').update({ sort: k }).eq('id', c.id)))
  }
  return (
    <>
      <div className="ph"><h1>التصنيفات</h1><button className="b1" onClick={() => setEdit({ name: '', active: true, sort: rows.length })}>+ تصنيف جديد</button></div>
      <div className="box flush">
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th /><th>الاسم</th><th>المنتجات</th><th>ظاهر</th><th /></tr></thead>
          <tbody>
            {rows.map((c, i) => (
              <tr key={c.id}>
                <td>{c.image_url ? <img className="thumb" src={c.image_url} alt="" /> : <span className="thumb noimg" />}</td>
                <td><b>{c.name}</b><br /><small className="muted" dir="ltr">/c/{c.slug}</small></td>
                <td>{c.n}</td>
                <td><Toggle checked={c.active} onChange={async (v) => { await supabase.from('categories').update({ active: v }).eq('id', c.id); load() }} /></td>
                <td className="acts">
                  <button className="b4" onClick={() => move(i, -1)} title="فوق">↑</button>
                  <button className="b4" onClick={() => move(i, 1)} title="تحت">↓</button>
                  <button className="b4" onClick={() => setEdit(c)}>تعديل</button>
                  <button className="b4" onClick={() => del(c)}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!rows.length && <p className="muted center">مازال ما كاين حتى تصنيف.</p>}
      </div>
      {edit && (
        <Modal title={edit.id ? 'تعديل التصنيف' : 'تصنيف جديد'} onClose={() => setEdit(null)}>
          <label className="f"><span>الاسم</span><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : slugify(e.target.value) })} /></label>
          <label className="f"><span>الرابط</span><input dir="ltr" value={edit.slug || ''} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></label>
          <div className="f"><span>الصورة</span>
            {edit.image_url ? <div className="row"><img className="thumb lg" src={edit.image_url} alt="" /><button className="b4" onClick={() => setEdit({ ...edit, image_url: null })}>مسح</button></div>
              : <Uploader multiple={false} folder="categories" onUploaded={([u]) => setEdit({ ...edit, image_url: u })} />}
          </div>
          <Toggle checked={edit.active ?? true} onChange={(v) => setEdit({ ...edit, active: v })} label="ظاهر في المتجر" />
          <div className="modal-f"><span className="grow" /><button className="b4" onClick={() => setEdit(null)}>إلغاء</button><button className="b1" onClick={save}>حفظ</button></div>
        </Modal>
      )}
    </>
  )
}
