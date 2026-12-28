import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { DEFAULT_CHECKOUT, checkoutOf, themeOf } from '../lib/defaults'
import { applyTheme } from '../lib/theme'
import type { CheckoutConfig, CustomField, FieldMode, Settings } from '../lib/types'
import { contrast } from '../lib/util'
import { ColorField, Seg, Toggle, useToast } from './ui'

const MODES: [FieldMode, string][] = [['required', 'لازم'], ['optional', 'اختياري'], ['hidden', 'مخفي']]

function PF({ l, p, req, sel }: { l: string; p?: string; req: boolean; sel?: boolean }) {
  return (
    <label className="field">
      <span>{l} {req ? <i>*</i> : <small>(اختياري)</small>}</span>
      <div className="mf-in">{p}{sel && ' ▾'}</div>
    </label>
  )
}

export default function CheckoutPage() {
  const toast = useToast()
  const [c, setC] = useState<CheckoutConfig | null>(null)
  const [s, setS] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  const prev = useRef<HTMLDivElement>(null)
  useEffect(() => { supabase.from('settings').select('*').eq('id', 1).single().then(({ data }) => { setS(data as Settings); setC(checkoutOf(data as Settings)) }) }, [])
  useEffect(() => { if (s && prev.current) applyTheme(themeOf(s), 'light', prev.current) }, [s, c === null])
  if (!c) return <div className="muted">…</div>
  const set = <K extends keyof CheckoutConfig>(k: K, v: CheckoutConfig[K]) => setC({ ...c, [k]: v })
  const lab = (k: keyof CheckoutConfig['labels'], v: string) => setC({ ...c, labels: { ...c.labels, [k]: v } })
  const ph = (k: keyof CheckoutConfig['placeholders'], v: string) => setC({ ...c, placeholders: { ...c.placeholders, [k]: v } })
  const mode = (k: 'commune' | 'address' | 'note', v: FieldMode) => setC({ ...c, fields: { ...c.fields, [k]: { mode: v } } })
  const cf = (i: number, v: Partial<CustomField>) => set('custom', c.custom.map((x, k) => (k === i ? { ...x, ...v } : x)))

  async function save() {
    const custom = c!.custom.filter((x) => x.label.trim()).map((x) => ({ ...x, label: x.label.trim(), options: x.options.map((o) => o.trim()).filter(Boolean) }))
    if (custom.some((x) => x.type === 'select' && !x.options.length)) return toast('القائمة المنسدلة لازم يكون فيها خيارات', 'err')
    setBusy(true)
    const { error } = await supabase.from('settings').update({ checkout: { ...c, custom } }).eq('id', 1)
    setBusy(false)
    error ? toast(error.message, 'err') : toast('تحفظ الفورم ✓')
  }
  const btn = c.button_color ? { background: c.button_color, borderColor: c.button_color, color: c.button_text_color || contrast(c.button_color) } : c.button_text_color ? { color: c.button_text_color } : undefined
  const row = (name: string, k: 'name' | 'phone' | 'commune' | 'address' | 'note', m?: 'commune' | 'address' | 'note') => (
    <tr>
      <td>{name}</td>
      <td><input value={c.labels[k]} onChange={(e) => lab(k, e.target.value)} /></td>
      <td><input dir={k === 'phone' ? 'ltr' : undefined} value={c.placeholders[k]} onChange={(e) => ph(k, e.target.value)} /></td>
      <td>{m ? <Seg value={c.fields[m].mode} onChange={(v) => mode(m, v)} options={MODES} /> : <span className="pill on">لازم</span>}</td>
    </tr>
  )

  return (
    <>
      <div className="ph"><h1>فورم الطلب</h1><button className="b1" onClick={save} disabled={busy}>{busy ? '…' : 'حفظ'}</button></div>
      <div className="editor">
        <div className="col-main">
          <div className="box">
            <h3>النصوص</h3>
            <div className="grid2">
              <label className="f"><span>عنوان الفورم</span><input value={c.title} onChange={(e) => set('title', e.target.value)} /></label>
              <label className="f"><span>كتابة زر الطلب</span><input value={c.button} onChange={(e) => set('button', e.target.value)} /></label>
              <label className="f"><span>كتابة الزر اللاصق تحت (في الهاتف)</span><input value={c.sticky_text} onChange={(e) => set('sticky_text', e.target.value)} /></label>
              <label className="f"><span>جملة الثقة تحت الزر (خليها فارغة باش تنحّيها)</span><input value={c.trust_line} onChange={(e) => set('trust_line', e.target.value)} /></label>
            </div>
          </div>
          <div className="box">
            <h3>الخانات</h3>
            <p className="small muted">الاسم، الهاتف والولاية لازمين دايماً (باش التوصيل يخدم). العنوان يبان غير في التوصيل للدار.</p>
            <div className="tbl-wrap"><table className="tbl fields">
              <thead><tr><th>الخانة</th><th>الاسم اللي يبان</th><th>مثال داخل الخانة</th><th>الحالة</th></tr></thead>
              <tbody>
                {row('الاسم', 'name')}
                {row('الهاتف', 'phone')}
                <tr><td>الولاية</td><td><input value={c.labels.wilaya} onChange={(e) => lab('wilaya', e.target.value)} /></td><td /><td><span className="pill on">لازم</span></td></tr>
                {row('البلدية', 'commune', 'commune')}
                {row('العنوان', 'address', 'address')}
                {row('ملاحظة', 'note', 'note')}
                <tr><td>الكمية</td><td><input value={c.labels.qty} onChange={(e) => lab('qty', e.target.value)} /></td><td /><td /></tr>
              </tbody>
            </table></div>
            <Toggle checked={c.show_qty} onChange={(v) => set('show_qty', v)} label="بيّن اختيار الكمية (للمنتجات اللي ما عندهمش عروض)" />
            <Toggle checked={c.show_summary} onChange={(v) => set('show_summary', v)} label="بيّن ملخص السعر (المنتج + التوصيل + المجموع)" />
          </div>
          <div className="box">
            <h3>خانات جديدة تزيدها انت</h3>
            <p className="small muted">مثلاً: "الطول"، "الوزن"، "وقت الاتصال المناسب"… تبان في الطلبية في لوحة التحكم وفي Google Sheets.</p>
            {c.custom.map((x, i) => (
              <div key={x.id} className="cf-row">
                <div className="row wrap">
                  <input className="grow" placeholder="اسم الخانة" value={x.label} onChange={(e) => cf(i, { label: e.target.value })} />
                  <select value={x.type} onChange={(e) => cf(i, { type: e.target.value as CustomField['type'] })}>
                    <option value="text">كتابة قصيرة</option><option value="textarea">كتابة طويلة</option><option value="select">قائمة منسدلة</option>
                  </select>
                  <Toggle checked={x.required} onChange={(v) => cf(i, { required: v })} label="لازمة" />
                  <button className="b4" onClick={() => set('custom', c.custom.filter((_, k) => k !== i))}>مسح</button>
                </div>
                {x.type === 'select'
                  ? <input placeholder="الخيارات، فرّق بينهم بفاصلة: صباح، عشية، ليل" value={x.options.join('، ')} onChange={(e) => cf(i, { options: e.target.value.split(/[,،]/).map((o) => o.trimStart()) })} />
                  : <input placeholder="مثال داخل الخانة (اختياري)" value={x.placeholder || ''} onChange={(e) => cf(i, { placeholder: e.target.value })} />}
              </div>
            ))}
            <button className="b3" onClick={() => set('custom', [...c.custom, { id: 'f' + Date.now().toString(36), label: '', type: 'text', options: [], required: false }])}>+ زيد خانة</button>
          </div>
          <div className="box">
            <h3>ألوان الفورم</h3>
            <p className="small muted">خليهم "تلقائي" باش ياخذو ألوان التصميم.</p>
            <div className="grid2">
              <ColorField allowEmpty label="لون الزر" value={c.button_color} onChange={(v) => set('button_color', v)} />
              <ColorField allowEmpty label="كتابة الزر" value={c.button_text_color} onChange={(v) => set('button_text_color', v)} />
              <ColorField allowEmpty label="إطار الفورم" value={c.form_border} onChange={(v) => set('form_border', v)} />
              <ColorField allowEmpty label="خلفية الفورم" value={c.form_bg} onChange={(v) => set('form_bg', v)} />
            </div>
          </div>
          <div className="box">
            <h3>صفحة الشكر (من بعد الطلب)</h3>
            <label className="f"><span>العنوان</span><input value={c.thanks_title} onChange={(e) => set('thanks_title', e.target.value)} /></label>
            <label className="f"><span>الجملة</span><textarea rows={2} value={c.thanks_text} onChange={(e) => set('thanks_text', e.target.value)} /></label>
            <button className="b4" onClick={() => setC(DEFAULT_CHECKOUT)}>رجّع الفورم الأصلي</button>
          </div>
        </div>
        <div className="col-side">
          <div className="box sticky">
            <h3>معاينة</h3>
            <div className="mini shop" ref={prev}>
              <div className="oform" style={{ ...(c.form_border ? { borderColor: c.form_border } : {}), ...(c.form_bg ? { background: c.form_bg } : {}) }}>
                {c.title && <b className="oform-t">{c.title}</b>}
                <PF l={c.labels.name} p={c.placeholders.name} req />
                <PF l={c.labels.phone} p={c.placeholders.phone} req />
                <PF l={c.labels.wilaya} p="اختار الولاية" req sel />
                {c.fields.commune.mode !== 'hidden' && <PF l={c.labels.commune} p={c.placeholders.commune} req={c.fields.commune.mode === 'required'} />}
                <div className="dtype"><button type="button" className="on"><span>🏠 للدار</span></button><button type="button"><span>🏢 للمكتب</span></button></div>
                {c.fields.address.mode !== 'hidden' && <PF l={c.labels.address} p={c.placeholders.address} req={c.fields.address.mode === 'required'} />}
                {c.custom.filter((x) => x.label).map((x) => <PF key={x.id} l={x.label} p={x.type === 'select' ? 'اختار…' : x.placeholder || ''} req={x.required} sel={x.type === 'select'} />)}
                {c.fields.note.mode !== 'hidden' && <PF l={c.labels.note} p={c.placeholders.note} req={c.fields.note.mode === 'required'} />}
                {c.show_qty && <div className="qty-row"><span>{c.labels.qty}</span><div className="qty"><button>+</button><b>1</b><button>−</button></div></div>}
                {c.show_summary && <div className="summary"><div className="tot"><span>المجموع</span><b>3 300 دج</b></div></div>}
                <span className="btn primary block big" style={btn}>{c.button}</span>
                {c.trust_line && <p className="trust-line">{c.trust_line}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
