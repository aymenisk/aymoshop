import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CARRIERS, carrierLogo, ship, type CarrierMeta, type ShipAccount } from '../lib/carriers'
import type { Wilaya } from '../lib/types'
import { Modal, Toggle, useToast } from './ui'

export function CarrierLogo({ c, size = 'md' }: { c: CarrierMeta; size?: 'sm' | 'md' }) {
  const [bad, setBad] = useState(!c.logo)
  const initials = c.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '🚚'
  return (
    <span className={`clogo ${size}`} style={{ background: bad ? c.color : c.tile || '#fff' }}>
      {bad
        ? <b style={{ color: '#fff' }}>{initials}</b>
        : <img src={carrierLogo(c.key)} alt={c.name} loading="lazy" onError={() => setBad(true)} />}
    </span>
  )
}

export default function Shipping() {
  const toast = useToast()
  const [accts, setAccts] = useState<ShipAccount[]>([])
  const [open, setOpen] = useState<CarrierMeta | null>(null)
  const [def, setDef] = useState<string>('')
  const [q, setQ] = useState('')

  async function load() {
    const { data, error } = await supabase.rpc('admin_shipping_list')
    if (error) return toast(error.message, 'err')
    setAccts((data as ShipAccount[]) || [])
  }
  useEffect(() => {
    load()
    supabase.from('settings').select('default_carrier').eq('id', 1).single().then(({ data }) => setDef((data as { default_carrier: string | null } | null)?.default_carrier || ''))
  }, [])

  async function saveDefault(v: string) {
    setDef(v)
    const { error } = await supabase.from('settings').update({ default_carrier: v || null }).eq('id', 1)
    if (error) return toast(error.message, 'err')
    toast('تحفظت الشركة الافتراضية ✓')
  }

  const acc = (k: string) => accts.find((a) => a.carrier === k)
  const connected = CARRIERS.filter((c) => acc(c.key))
  const match = (c: CarrierMeta) => !q || (c.name + c.site).toLowerCase().includes(q.toLowerCase())
  const card = (c: CarrierMeta) => {
    const a = acc(c.key)
    return (
      <button key={c.key} className={'ccard' + (a ? ' on' : '')} onClick={() => setOpen(c)}>
        <CarrierLogo c={c} />
        <b>{c.name}</b>
        <small className="muted" dir="ltr">{c.site}</small>
        {a
          ? <span className={'cbadge ' + (a.enabled ? (a.last_test?.ok === false ? 'warn' : 'ok') : 'off')}>
              {!a.enabled ? '⏸ موقفة' : a.last_test?.ok === false ? '⚠ المفاتيح فيهم مشكل' : '✔ مربوطة'}
            </span>
          : <span className="cbadge">+ اربط</span>}
      </button>
    )
  }

  return (
    <>
      <div className="ph"><h1>🚚 شركات التوصيل</h1></div>
      <div className="box info">
        <b>كيفاش تخدم؟</b>
        <span>1) اختار الشركة اللي عندك معاها حساب ودخّل المفاتيح (API) تاعك. 2) في صفحة الطلبات، أكد الطلب واضغط <b>«ابعث لشركة التوصيل»</b> — الطرد يتخلق عندهم ويرجعلك رقم التتبع (Tracking) أوتوماتيكياً.</span>
        <small className="muted">🔒 المفاتيح يتحفظو في السيرفر برك، ما يبانوش في الموقع وما يقدر يشوفهم حتى واحد.</small>
      </div>

      {connected.length > 0 && (
        <div className="box">
          <h3>الشركة الافتراضية</h3>
          <select value={def} onChange={(e) => saveDefault(e.target.value)}>
            <option value="">— اختار —</option>
            {connected.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
          <small className="muted">هادي تكون مختارة مباشرة كي تبعث طلب.</small>
        </div>
      )}

      <input className="grow" placeholder="🔎 قلّب على شركة…" value={q} onChange={(e) => setQ(e.target.value)} />
      <h3 className="sec-t">الأشهر في الجزائر</h3>
      <div className="cgrid">{CARRIERS.filter((c) => c.group === 'top' && match(c)).map(card)}</div>
      <h3 className="sec-t">شركات على منصة Ecotrack</h3>
      <div className="cgrid">{CARRIERS.filter((c) => c.group === 'ecotrack' && match(c)).map(card)}</div>

      {open && <ConnectModal c={open} acct={acc(open.key)} onClose={() => setOpen(null)} onDone={() => { load() }} />}
    </>
  )
}

function ConnectModal({ c, acct, onClose, onDone }: { c: CarrierMeta; acct?: ShipAccount; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const [creds, setCreds] = useState<Record<string, string>>({})
  const [opts, setOpts] = useState<Record<string, unknown>>(() => {
    const o: Record<string, unknown> = { ...(acct?.options || {}) }
    for (const x of c.opts || []) if (o[x.key] === undefined && x.def !== undefined) o[x.key] = x.def
    return o
  })
  const [enabled, setEnabled] = useState(acct?.enabled ?? true)
  const [busy, setBusy] = useState(false)
  const [test, setTest] = useState(acct?.last_test || null)
  const [wilayas, setWilayas] = useState<Wilaya[]>([])
  useEffect(() => { if (c.opts?.some((o) => o.type === 'wilaya')) supabase.from('wilayas').select('*').order('code').then(({ data }) => setWilayas((data as Wilaya[]) || [])) }, [c])

  async function save(andTest = true) {
    if (!acct) for (const f of c.fields) if (!creds[f.key]?.trim()) return toast(`دخّل ${f.label}`, 'err')
    if (c.key === 'ecotrack_custom' && !/^https:\/\/[a-z0-9-]+\.ecotrack\.dz\/?$/i.test(String(opts.base_url || ''))) return toast('الرابط لازم يكون بحال https://xxxx.ecotrack.dz', 'err')
    setBusy(true)
    const { error } = await supabase.rpc('admin_shipping_save', { p_carrier: c.key, p_credentials: creds, p_options: opts, p_enabled: enabled })
    if (error) { setBusy(false); return toast(error.message, 'err') }
    setCreds({})
    if (andTest) {
      const r = await ship<{ msg: string }>({ action: 'test', carrier: c.key })
      setTest({ ok: !!r.ok, msg: r.msg || r.error || '', at: new Date().toISOString() })
      toast(r.ok ? `${c.name}: ${r.msg}` : `${c.name}: ${r.msg || r.error}`, r.ok ? undefined : 'err')
    } else toast('تحفظ ✓')
    setBusy(false); onDone()
  }
  async function remove() {
    if (!confirm(`تنحّي الربط مع ${c.name}؟ المفاتيح يتمسحو.`)) return
    const { error } = await supabase.rpc('admin_shipping_delete', { p_carrier: c.key })
    if (error) return toast(error.message, 'err')
    toast('تنحّى الربط'); onDone(); onClose()
  }

  return (
    <Modal title={<span className="row"><CarrierLogo c={c} size="sm" /> {c.name}</span>} onClose={onClose}>
      <p className="note">💡 {c.help}</p>
      {c.fields.map((f) => (
        <label key={f.key} className="f">
          <span>{f.label} {acct?.fields?.[f.key] && <small className="muted" dir="ltr">(محفوظ {acct.fields[f.key]})</small>}</span>
          <input type="password" dir="ltr" autoComplete="off" placeholder={acct?.fields?.[f.key] ? 'خليه فارغ باش يبقى كيما راهو' : f.ph || ''}
            value={creds[f.key] || ''} onChange={(e) => setCreds({ ...creds, [f.key]: e.target.value })} />
        </label>
      ))}
      {(c.opts || []).map((o) => (
        <div key={o.key} className="f">
          {o.type === 'bool' && <Toggle checked={!!opts[o.key]} onChange={(v) => setOpts({ ...opts, [o.key]: v })} label={o.label} />}
          {o.type === 'wilaya' && (
            <label className="f"><span>{o.label}</span>
              <select value={String(opts[o.key] || 16)} onChange={(e) => setOpts({ ...opts, [o.key]: Number(e.target.value) })}>
                {wilayas.map((w) => <option key={w.code} value={w.code}>{String(w.code).padStart(2, '0')} - {w.name_ar}</option>)}
              </select>
            </label>
          )}
          {o.type === 'url' && (
            <label className="f"><span>{o.label}</span>
              <input dir="ltr" placeholder="https://xxxx.ecotrack.dz" value={String(opts[o.key] || '')} onChange={(e) => setOpts({ ...opts, [o.key]: e.target.value.trim() })} />
            </label>
          )}
          {o.hint && <small className="muted">{o.hint}</small>}
        </div>
      ))}
      {acct && <Toggle checked={enabled} onChange={setEnabled} label="الربط مفعّل" />}
      {test && <p className={'note ' + (test.ok ? 'good' : 'bad')}>{test.ok ? '✔' : '✖'} {test.msg} <small className="muted">({new Date(test.at).toLocaleString('fr-DZ')})</small></p>}
      <div className="modal-f">
        {acct && <button className="b-danger" onClick={remove}>نحّي الربط</button>}
        <span className="grow" />
        {acct && <button className="b4" disabled={busy} onClick={() => save(true)}>🔌 جرّب الاتصال</button>}
        <button className="b1" disabled={busy} onClick={() => save(true)}>{busy ? '…' : acct ? 'حفظ' : 'اربط وجرّب'}</button>
      </div>
    </Modal>
  )
}
