import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchWilayas, placeOrder, useAsync } from '../lib/data'
import { errorMessage, useI18n } from '../lib/i18n'
import { formatDA } from '../lib/format'

type Props = {
  items: { variant_id: number; quantity: number }[]
  subtotal: number
  /** Called before sending; return false to block (e.g. size not chosen). */
  beforeSubmit?: () => boolean
  onPlaced?: () => void
}

export function OrderForm({ items, subtotal, beforeSubmit, onPlaced }: Props) {
  const { t, pick } = useI18n()
  const navigate = useNavigate()
  const { data: wilayas } = useAsync(fetchWilayas)
  const [form, setForm] = useState({ name: '', phone: '', wilaya: '', commune: '', address: '', note: '' })
  const [delivery, setDelivery] = useState<'home' | 'desk'>('home')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const wilaya = useMemo(() => wilayas?.find((w) => String(w.id) === form.wilaya), [wilayas, form.wilaya])
  const deskAvailable = wilaya ? wilaya.desk_price != null : true
  const effectiveDelivery = deskAvailable ? delivery : 'home'
  const shipping = wilaya ? (effectiveDelivery === 'desk' ? wilaya.desk_price ?? 0 : wilaya.home_price) : null

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (beforeSubmit && !beforeSubmit()) return
    if (items.length === 0) return
    if (!form.wilaya) return setError(t.errors.invalid_wilaya)
    setSending(true)
    try {
      const res = await placeOrder({
        customer_name: form.name,
        phone: form.phone,
        wilaya_id: Number(form.wilaya),
        commune: form.commune,
        address: form.address,
        delivery_type: effectiveDelivery,
        note: form.note,
        items,
      })
      onPlaced?.()
      navigate('/merci', { state: res })
    } catch (err) {
      setError(errorMessage(t, (err as Error).message))
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="order-form" onSubmit={submit} noValidate>
      <h3 className="order-form__title">{t.orderFormTitle}</h3>
      <div className="grid-2">
        <label className="field">
          <span>{t.fullName} *</span>
          <input value={form.name} onChange={set('name')} autoComplete="name" required minLength={2} />
        </label>
        <label className="field">
          <span>{t.phone} *</span>
          <input value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="05 / 06 / 07 …" required dir="ltr" />
        </label>
        <label className="field">
          <span>{t.wilaya} *</span>
          <select value={form.wilaya} onChange={set('wilaya')} required>
            <option value="">{t.chooseWilaya}</option>
            {wilayas?.filter((w) => w.is_active).map((w) => (
              <option key={w.id} value={w.id}>
                {String(w.id).padStart(2, '0')} - {pick(w.name_fr, w.name_ar)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t.commune} *</span>
          <input value={form.commune} onChange={set('commune')} required />
        </label>
      </div>

      <div className="field">
        <span>{t.deliveryType}</span>
        <div className="seg">
          <button type="button" className={effectiveDelivery === 'home' ? 'on' : ''} onClick={() => setDelivery('home')}>
            🏠 {t.home_delivery}
            {wilaya && <small>{formatDA(wilaya.home_price)}</small>}
          </button>
          <button type="button" disabled={!deskAvailable} className={effectiveDelivery === 'desk' ? 'on' : ''} onClick={() => setDelivery('desk')}>
            🏢 {t.desk_delivery}
            {wilaya && <small>{wilaya.desk_price != null ? formatDA(wilaya.desk_price) : t.unavailable}</small>}
          </button>
        </div>
      </div>

      {effectiveDelivery === 'home' && (
        <label className="field">
          <span>{t.address} *</span>
          <input value={form.address} onChange={set('address')} autoComplete="street-address" />
        </label>
      )}
      <label className="field">
        <span>{t.note}</span>
        <input value={form.note} onChange={set('note')} maxLength={500} />
      </label>

      <dl className="totals">
        <div><dt>{t.subtotal}</dt><dd>{formatDA(subtotal)}</dd></div>
        <div><dt>{t.shipping}</dt><dd>{shipping == null ? '—' : formatDA(shipping)}</dd></div>
        <div className="totals__grand"><dt>{t.total}</dt><dd>{formatDA(subtotal + (shipping ?? 0))}</dd></div>
      </dl>

      {error && <p className="alert" role="alert">{error}</p>}

      <button className="btn btn--gold btn--block btn--lg" disabled={sending}>
        {sending ? t.sending : t.confirmOrder}
      </button>
      <p className="muted center small">🔒 {t.secureOrder}</p>
    </form>
  )
}
