import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Pixel } from '../lib/types'
import { Toggle, useToast } from './ui'

type Platform = Pixel['platform']
const PLATFORMS: Record<Platform, { name: string; icon: string; hint: string; where: string; helper: string }> = {
  meta: { name: 'Meta (Facebook / Instagram)', icon: '🔵', hint: 'رقم من 15 ولا 16 رقم. مثال: 1234567890123456', where: 'Events Manager ← Data sources ← اختار البيكسل ← Settings ← Pixel ID', helper: 'Meta Pixel Helper (Chrome)' },
  tiktok: { name: 'TikTok', icon: '⚫', hint: 'كود من حروف وأرقام. مثال: C4ABCDEFGH1234567890', where: 'TikTok Ads Manager ← Tools ← Events ← Web events ← اختار البيكسل ← Pixel ID', helper: 'TikTok Pixel Helper (Chrome)' },
  snap: { name: 'Snapchat', icon: '🟡', hint: 'شكل UUID. مثال: 1a2b3c4d-1234-5678-9abc-1234567890ab', where: 'Snap Ads Manager ← Events Manager ← اختار البيكسل ← Pixel ID', helper: 'Snap Pixel Helper (Chrome)' },
  google: { name: 'Google Ads', icon: '🟢', hint: 'Conversion ID: AW-123456789 + Conversion label', where: 'Google Ads ← Goals ← Conversions ← اختار الـconversion ← Tag setup ← Use Google tag (send_to: AW-ID/LABEL)', helper: 'Google Tag Assistant' },
}

/** accepts the bare ID or the whole pasted code snippet */
function extract(p: Platform, raw: string): { id: string; label?: string } {
  const s = raw.trim()
  if (p === 'meta') { const m = s.match(/fbq\(\s*['"]init['"]\s*,\s*['"](\d+)['"]/) || s.match(/[?&]id=(\d{10,20})/) || s.match(/\b(\d{14,17})\b/); return { id: m ? m[1] : s.replace(/\s/g, '') } }
  if (p === 'tiktok') { const m = s.match(/ttq\.load\(\s*['"]([A-Za-z0-9]+)['"]/) || s.match(/sdkid=([A-Za-z0-9]+)/); return { id: (m ? m[1] : s).replace(/\s/g, '').toUpperCase() } }
  if (p === 'snap') { const m = s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); return { id: m ? m[0].toLowerCase() : s.replace(/\s/g, '') } }
  const full = s.match(/(AW-\d+)\s*\/\s*([A-Za-z0-9_-]+)/i)
  if (full) return { id: full[1].toUpperCase(), label: full[2] }
  const m = s.match(/AW-\d+/i)
  return { id: m ? m[0].toUpperCase() : s.replace(/\s/g, '').toUpperCase() }
}
function check(p: Platform, id: string, label?: string | null) {
  if (!id) return 'حط الـID'
  if (p === 'meta' && !/^\d{14,17}$/.test(id)) return 'Meta Pixel ID لازم يكون أرقام برك (15–16 رقم)'
  if (p === 'tiktok' && !/^[A-Z0-9]{15,30}$/.test(id)) return 'TikTok Pixel ID لازم يكون حروف كبار وأرقام (حوالي 20)'
  if (p === 'snap' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return 'Snap Pixel ID لازم يكون بشكل UUID'
  if (p === 'google') {
    if (!/^AW-\d{6,14}$/.test(id)) return 'Google Ads ID لازم يبدا بـ AW- ومن بعد أرقام'
    if (!label || !/^[A-Za-z0-9_-]{4,40}$/.test(label)) return 'حط الـConversion label (من send_to: AW-ID/LABEL)'
  }
  return null
}

function PlatformBox({ platform, rows, reload }: { platform: Platform; rows: Pixel[]; reload: () => void }) {
  const info = PLATFORMS[platform]
  const toast = useToast()
  const [raw, setRaw] = useState('')
  const [label, setLabel] = useState('')
  const [cur, setCur] = useState<'DZD' | 'USD'>(platform === 'meta' || platform === 'google' ? 'DZD' : 'USD')
  const [ev, setEv] = useState('CompletePayment')
  const [err, setErr] = useState('')
  const ex = raw ? extract(platform, raw) : { id: '' }

  async function add() {
    const lbl = platform === 'google' ? label.trim() || ex.label || '' : null
    const e = check(platform, ex.id, lbl)
    if (e) return setErr(e)
    if (rows.some((r) => r.pixel_id === ex.id)) return setErr('هاد البيكسل راهو مزيود')
    const { error } = await supabase.from('pixels').insert({ platform, pixel_id: ex.id, conversion_label: lbl, currency: cur, enabled: true, purchase_event: platform === 'tiktok' ? ev : null })
    if (error) return toast(error.message, 'err')
    setRaw(''); setLabel(''); setErr(''); toast('تزاد البيكسل ✓'); reload()
  }
  async function upd(r: Pixel, v: Partial<Pixel>) {
    const { error } = await supabase.from('pixels').update(v).eq('id', r.id)
    if (error) toast(error.message, 'err'); else reload()
  }
  async function del(r: Pixel) {
    if (!confirm('تمسح هاد البيكسل؟')) return
    await supabase.from('pixels').delete().eq('id', r.id); reload()
  }
  return (
    <div className="box">
      <h3>{info.icon} {info.name}</h3>
      {rows.map((r) => (
        <div key={r.id} className="px-row">
          <Toggle checked={r.enabled} onChange={(v) => upd(r, { enabled: v })} />
          <code dir="ltr">{r.pixel_id}{r.conversion_label ? ` / ${r.conversion_label}` : ''}</code>
          <select value={r.currency} onChange={(e) => upd(r, { currency: e.target.value as 'DZD' | 'USD' })}><option>DZD</option><option>USD</option></select>
          {platform === 'tiktok' && (
            <select value={r.purchase_event || 'CompletePayment'} onChange={(e) => upd(r, { purchase_event: e.target.value })}>
              <option value="CompletePayment">Purchase = CompletePayment</option>
              <option value="PlaceAnOrder">Purchase = PlaceAnOrder</option>
            </select>
          )}
          <span className={'pill ' + (r.enabled ? 'on' : '')}>{r.enabled ? 'خدام' : 'مطفي'}</span>
          <button className="b4" onClick={() => del(r)}>مسح</button>
        </div>
      ))}
      <div className="row wrap">
        <input className="grow" dir="ltr" placeholder={info.hint} value={raw} onChange={(e) => { setRaw(e.target.value); setErr('') }} />
        {platform === 'google' && <input dir="ltr" placeholder="Conversion label" value={label || ex.label || ''} onChange={(e) => setLabel(e.target.value)} />}
        <select value={cur} onChange={(e) => setCur(e.target.value as 'DZD' | 'USD')}><option>DZD</option><option>USD</option></select>
        {platform === 'tiktok' && <select value={ev} onChange={(e) => setEv(e.target.value)}><option>CompletePayment</option><option>PlaceAnOrder</option></select>}
        <button className="b1" onClick={add}>+ زيد</button>
      </div>
      {raw && ex.id !== raw.trim() && !err && <p className="small">الـID اللي لقيناه: <code dir="ltr">{ex.id}{ex.label ? ' / ' + ex.label : ''}</code></p>}
      {err && <p className="small bad">{err}</p>}
      <p className="small muted">📍 وين تلقاه: {info.where}</p>
    </div>
  )
}

export default function Pixels() {
  const toast = useToast()
  const [rows, setRows] = useState<Pixel[]>([])
  const [rate, setRate] = useState(265)
  const [dbg, setDbg] = useState(localStorage.getItem('aymo_pixel_debug') === '1')
  const load = () => supabase.from('pixels').select('*').order('created_at').then(({ data }) => setRows((data as Pixel[]) || []))
  useEffect(() => { load(); supabase.from('settings').select('usd_rate').eq('id', 1).single().then(({ data }) => data && setRate(Number(data.usd_rate))) }, [])
  async function saveRate() {
    if (!(rate > 0)) return toast('سعر الدولار ماشي صحيح', 'err')
    const { error } = await supabase.from('settings').update({ usd_rate: rate }).eq('id', 1)
    if (error) toast(error.message, 'err'); else toast('تحفظ ✓')
  }
  return (
    <>
      <div className="ph"><h1>البيكسل</h1></div>
      <div className="box info">
        <b>كيفاش يخدم:</b> حط الـID وفعّلو، والمتجر يبعث وحدو هاد الأحداث:
        <div className="evs">
          <span>PageView</span><span>كل صفحة</span>
          <span>ViewContent</span><span>صفحة المنتج</span>
          <span>InitiateCheckout</span><span>كي يبدا يعمّر الفورم</span>
          <span>Purchase</span><span>كي يتبعث الطلب (مرة وحدة برك، حتى لو عاود حلّ الصفحة)</span>
        </div>
        <p className="small">ما تحطش الكود كامل في بلاصة أخرى، وإلا الأحداث يتعاودو. إذا لصقت الكود كامل هنا، نجبدو الـID وحدنا. تقدر تحط بزاف بيكسلات في نفس المنصة.</p>
      </div>
      {(Object.keys(PLATFORMS) as Platform[]).map((p) => <PlatformBox key={p} platform={p} rows={rows.filter((r) => r.platform === p)} reload={load} />)}
      <div className="box">
        <h3>💱 العملة</h3>
        <p className="small muted">كل بيكسل يقدر يبعث القيمة بالدينار (DZD) ولا بالدولار (USD). إذا اخترت USD، نقسمو المبلغ على هاد السعر:</p>
        <div className="row"><span>1 USD =</span><input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} /><span>DA</span><button className="b3" onClick={saveRate}>حفظ</button></div>
      </div>
      <div className="box">
        <h3>🧪 كيفاش تتأكد بلي يخدم</h3>
        <ol className="small">
          <li>ركّب الإضافة في Chrome: {Object.values(PLATFORMS).map((p) => p.helper).join(' · ')}</li>
          <li>حلّ المتجر، ادخل لمنتج، وابعث طلب تجريبي.</li>
          <li>الإضافة لازم تبيّن: PageView ← ViewContent ← InitiateCheckout ← Purchase.</li>
          <li>ولا في Meta: Events Manager ← Test events ← حط رابط المتجر.</li>
          <li>من بعد امسح الطلب التجريبي من صفحة الطلبات.</li>
        </ol>
        <Toggle checked={dbg} onChange={(v) => { setDbg(v); v ? localStorage.setItem('aymo_pixel_debug', '1') : localStorage.removeItem('aymo_pixel_debug') }} label="وضع التشخيص: يكتب كل حدث في الـConsole (في هاد المتصفح برك)" />
      </div>
    </>
  )
}
