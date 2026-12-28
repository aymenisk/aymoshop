import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { OrderStatus } from '../lib/types'

/* ---------- toasts ---------- */
type Toast = { id: number; msg: string; kind: 'ok' | 'err' }
const ToastCtx = createContext<(msg: string, kind?: 'ok' | 'err') => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const push = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random()
    setList((l) => [...l, { id, msg, kind }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === 'err' ? 5000 : 2600)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts">{list.map((t) => <div key={t.id} className={'toast ' + t.kind}>{t.msg}</div>)}</div>
    </ToastCtx.Provider>
  )
}

/* ---------- small controls ---------- */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="tgl">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i />
      {label && <span>{label}</span>}
    </label>
  )
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][] }) {
  return (
    <div className="seg">
      {options.map(([v, l]) => <button key={v} type="button" className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  )
}

export function ColorField({ label, value, onChange, allowEmpty = false }: { label: string; value: string | null; onChange: (v: string | null) => void; allowEmpty?: boolean }) {
  return (
    <label className="colorf">
      <span>{label}</span>
      <div>
        <input type="color" value={value || '#888888'} onChange={(e) => onChange(e.target.value)} />
        <input dir="ltr" value={value || ''} placeholder={allowEmpty ? 'تلقائي' : ''} onChange={(e) => onChange(e.target.value || (allowEmpty ? null : '#000000'))} />
        {allowEmpty && value && <button type="button" className="b4" onClick={() => onChange(null)}>تلقائي</button>}
      </div>
    </label>
  )
}

export function Modal({ title, onClose, children, wide = false }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')}>
        <div className="modal-h"><h3>{title}</h3><button className="x" onClick={onClose} aria-label="سكّر">✕</button></div>
        <div className="modal-b">{children}</div>
      </div>
    </div>
  )
}

/* ---------- image upload (compress → webp → Supabase storage "media") ---------- */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 250 * 1024) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.85))
    return out && out.size < file.size ? out : file
  } catch { return file }
}
export async function uploadImages(files: File[], folder: string) {
  const urls: string[] = []
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue
    const blob = await compress(f)
    const ext = blob.type === 'image/webp' ? 'webp' : (f.name.split('.').pop() || 'jpg').toLowerCase()
    const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: blob.type || f.type, cacheControl: '31536000' })
    if (error) throw error
    urls.push(supabase.storage.from('media').getPublicUrl(path).data.publicUrl)
  }
  return urls
}

export function Uploader({ folder, onUploaded, multiple = true, compact = false, title, label }: {
  folder: string; onUploaded: (urls: string[]) => void; multiple?: boolean; compact?: boolean; title?: string; label?: string
}) {
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const toast = useToast()
  async function handle(list: FileList | File[] | null) {
    const files = [...(list || [])].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    setBusy(true)
    try { onUploaded(await uploadImages(multiple ? files : files.slice(0, 1), folder)) }
    catch (e) { toast((e as Error).message, 'err') }
    setBusy(false)
  }
  return (
    <div
      className={'upl' + (compact ? ' compact' : '') + (over ? ' over' : '')}
      tabIndex={0}
      onClick={() => !busy && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files) }}
      onPaste={(e) => handle([...e.clipboardData.files])}
      title={title}
    >
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => { handle(e.target.files); e.target.value = '' }} />
      {busy ? <span>… راهو يترفع</span> : compact ? <span>⬆</span> : (
        <>
          <b>{label || (multiple ? '📷 زيد صور' : '📷 اختار صورة')}</b>
          <small>{title || 'اضغط، ولا اسحب الصور لهنا، ولا الصق (Ctrl+V)'}</small>
        </>
      )}
    </div>
  )
}

/* ---------- order statuses ---------- */
export const STATUSES: { key: OrderStatus; label: string; color: string }[] = [
  { key: 'new', label: 'جديد', color: '#2563eb' },
  { key: 'confirmed', label: 'مؤكد', color: '#7c3aed' },
  { key: 'no_answer', label: 'ما ردّش', color: '#d97706' },
  { key: 'shipped', label: 'عند التوصيل', color: '#0891b2' },
  { key: 'delivered', label: 'مسلّم', color: '#16a34a' },
  { key: 'returned', label: 'راجع', color: '#dc2626' },
  { key: 'cancelled', label: 'ملغى', color: '#6b7280' },
]
export const statusOf = (k: string) => STATUSES.find((s) => s.key === k) || STATUSES[0]
export function StatusPill({ s }: { s: string }) {
  const st = statusOf(s)
  return <span className="pill st" style={{ color: st.color, background: st.color + '1f' }}>{st.label}</span>
}

export const fmtDate = (d: string) => new Date(d).toLocaleString('fr-DZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const ago = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000)
  if (m < 1) return 'دروك'
  if (m < 60) return `قبل ${m} دقيقة`
  const h = Math.round(m / 60)
  if (h < 24) return `قبل ${h} ساعة`
  return fmtDate(d)
}
