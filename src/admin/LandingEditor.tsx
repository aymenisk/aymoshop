import { useState } from 'react'
import { youtubeId, type LandingBlock } from '../lib/landing'
import { Toggle, Uploader } from './ui'

const LABEL: Record<LandingBlock['type'], string> = { image: '🖼 صورة', text: '✍️ نص', video: '🎬 فيديو', button: '🛒 زر الطلب' }

export default function LandingEditor({ value, onChange, position, onPosition }: {
  value: LandingBlock[]; onChange: (v: LandingBlock[]) => void; position: 'above' | 'below'; onPosition: (v: 'above' | 'below') => void
}) {
  const [vid, setVid] = useState('')
  const blocks = value || []
  const set = (i: number, p: Partial<LandingBlock>) => onChange(blocks.map((b, k) => (k === i ? ({ ...b, ...p } as LandingBlock) : b)))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= blocks.length) return
    const n = [...blocks]; [n[i], n[j]] = [n[j], n[i]]; onChange(n)
  }
  const add = (...b: LandingBlock[]) => onChange([...blocks, ...b].slice(0, 60))

  return (
    <div className="box">
      <h3>📄 صفحة الهبوط (Landing page) <small className="muted">{blocks.length ? `${blocks.length} بلوك` : ''}</small></h3>
      <p className="small muted">
        هادي تبان في صفحة المنتج، كيما الصفحات تاع الإعلانات: صور طويلة (ولا GIF)، نصوص، فيديو، وأزرار «اطلب الآن» يطلعو الزبون للفورم.
        تقدر ترتبهم بالأسهم.
      </p>

      <div className="row wrap lp-pos">
        <b className="small">وين تبان؟</b>
        <div className="seg">
          <button type="button" className={position === 'above' ? 'on' : ''} onClick={() => onPosition('above')}>⬆ فوق الفورم</button>
          <button type="button" className={position !== 'above' ? 'on' : ''} onClick={() => onPosition('below')}>⬇ تحت الفورم</button>
        </div>
        <small className="muted">{position === 'above'
          ? 'الزبون يشوف صفحة الهبوط هي اللولة، ومن بعد الصور والفورم.'
          : 'الزبون يشوف الصور والفورم هوما اللولين، وصفحة الهبوط تحتهم.'}</small>
      </div>

      {blocks.map((b, i) => (
        <div key={i} className="lp-blk">
          <div className="lp-blk-h">
            <b>{LABEL[b.type]}</b>
            <span className="grow" />
            <button className="b4 sm" onClick={() => move(i, -1)} disabled={i === 0} title="طلّع">↑</button>
            <button className="b4 sm" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} title="هبّط">↓</button>
            <button className="b4 sm" onClick={() => onChange(blocks.filter((_, k) => k !== i))} title="مسح">🗑</button>
          </div>
          {b.type === 'image' && (
            <div className="lp-blk-img">
              <img src={b.url} alt="" />
              <Toggle checked={!!b.order} onChange={(v) => set(i, { order: v })} label="كي يضغط عليها الزبون يروح للفورم" />
            </div>
          )}
          {b.type === 'text' && (
            <>
              <input placeholder="العنوان (اختياري)" value={b.title || ''} onChange={(e) => set(i, { title: e.target.value })} />
              <textarea rows={4} placeholder="النص… (سطر فارغ = فقرة جديدة)" value={b.body || ''} onChange={(e) => set(i, { body: e.target.value })} />
              <div className="row wrap">
                <label className="row small"><input type="checkbox" checked={b.align !== 'start'} onChange={(e) => set(i, { align: e.target.checked ? 'center' : 'start' })} /> في الوسط</label>
                <label className="row small">لون الخلفية
                  <input type="color" value={b.bg || '#ffffff'} onChange={(e) => set(i, { bg: e.target.value })} />
                  {b.bg && <button className="linkish" onClick={() => set(i, { bg: null })}>بلا لون</button>}
                </label>
              </div>
            </>
          )}
          {b.type === 'video' && (
            <input dir="ltr" placeholder="https://youtube.com/… ولا رابط mp4" value={b.url} onChange={(e) => set(i, { url: e.target.value.trim() })} />
          )}
          {b.type === 'button' && (
            <input placeholder="نص الزر (فارغ = نفس الزر تاع الفورم)" value={b.text || ''} onChange={(e) => set(i, { text: e.target.value })} />
          )}
        </div>
      ))}

      <div className="lp-add">
        <Uploader folder="landing" label="🖼 زيد صور / GIF" title="تقدر تختار بزاف صور في خطرة — يتزادو بنفس الترتيب" onUploaded={(urls) => add(...urls.map((url) => ({ type: 'image' as const, url })))} />
        <button className="b3" onClick={() => add({ type: 'text', title: '', body: '', align: 'center' })}>✍️ زيد نص</button>
        <button className="b3" onClick={() => add({ type: 'button' })}>🛒 زيد زر «اطلب الآن»</button>
      </div>
      <div className="row">
        <input className="grow" dir="ltr" placeholder="رابط فيديو YouTube ولا mp4" value={vid} onChange={(e) => setVid(e.target.value)} />
        <button className="b3" disabled={!/^https?:\/\//.test(vid.trim())} onClick={() => { add({ type: 'video', url: vid.trim() }); setVid('') }}>🎬 زيد فيديو</button>
      </div>
      {vid && /^https?:\/\//.test(vid) && !youtubeId(vid) && !/\.(mp4|webm|mov)(\?|$)/i.test(vid) && <small className="bad">⚠ هاد الرابط ماشي YouTube ولا mp4، يمكن ما يخدمش.</small>}
    </div>
  )
}
