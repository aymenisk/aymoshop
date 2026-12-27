import { Fragment, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAsync } from '../../lib/data'
import { formatDA } from '../../lib/format'
import type { Order, OrderStatus } from '../../lib/types'

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  returned: 'Retournée',
}
const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[]

async function fetchOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), wilayas(name_fr)')
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) throw error
  return data as Order[]
}

export function AdminOrders() {
  const { data, loading, error, reload } = useAsync(fetchOrders)
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [saving, setSaving] = useState<number | null>(null)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data ?? []).filter(
      (o) =>
        (filter === 'all' || o.status === filter) &&
        (!s || o.customer_name.toLowerCase().includes(s) || o.phone.includes(s) || o.order_number.toLowerCase().includes(s)),
    )
  }, [data, filter, q])

  const stats = useMemo(() => {
    const all = data ?? []
    const today = new Date().toDateString()
    return {
      pending: all.filter((o) => o.status === 'pending').length,
      today: all.filter((o) => new Date(o.created_at).toDateString() === today).length,
      delivered: all.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0),
    }
  }, [data])

  async function setStatus(o: Order, status: OrderStatus) {
    setSaving(o.id)
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    setSaving(null)
    if (error) alert(error.message)
    else reload()
  }

  if (loading && !data) return <p>Chargement…</p>
  if (error) return <p className="alert">{error}</p>

  return (
    <div>
      <div className="stats">
        <div className="stat"><span>En attente</span><strong>{stats.pending}</strong></div>
        <div className="stat"><span>Aujourd’hui</span><strong>{stats.today}</strong></div>
        <div className="stat"><span>CA livré</span><strong>{formatDA(stats.delivered)}</strong></div>
      </div>
      <div className="toolbar">
        <div className="chips">
          <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>Toutes ({data?.length ?? 0})</button>
          {STATUSES.map((s) => (
            <button key={s} className={filter === s ? 'chip on' : 'chip'} onClick={() => setFilter(s)}>
              {STATUS_LABEL[s]} ({data?.filter((o) => o.status === s).length ?? 0})
            </button>
          ))}
        </div>
        <input className="search" placeholder="Nom, téléphone, n°…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn--sm" onClick={reload}>↻ Actualiser</button>
      </div>

      {list.length === 0 ? (
        <p className="muted">Aucune commande.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>N°</th><th>Date</th><th>Client</th><th>Téléphone</th><th>Wilaya</th><th>Total</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <Fragment key={o.id}>
                  <tr className="row-click" onClick={() => setOpen(open === o.id ? null : o.id)}>
                    <td><strong>{o.order_number}</strong></td>
                    <td>{new Date(o.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td>{o.customer_name}</td>
                    <td><a href={`tel:${o.phone}`} onClick={(e) => e.stopPropagation()}>{o.phone}</a></td>
                    <td>{String(o.wilaya_id).padStart(2, '0')} {o.wilayas?.name_fr}</td>
                    <td>{formatDA(o.total)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select className={`status status--${o.status}`} value={o.status} disabled={saving === o.id} onChange={(e) => setStatus(o, e.target.value as OrderStatus)}>
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                  </tr>
                  {open === o.id && (
                    <tr className="row-detail">
                      <td colSpan={7}>
                        <div className="order-detail">
                          <div>
                            <p><strong>Livraison :</strong> {o.delivery_type === 'home' ? 'À domicile' : 'Bureau de livraison'} — {o.commune}{o.address && `, ${o.address}`}</p>
                            {o.note && <p><strong>Remarque :</strong> {o.note}</p>}
                            <p>
                              <a className="btn btn--sm" href={`tel:${o.phone}`}>📞 Appeler</a>{' '}
                              <a className="btn btn--sm" href={`https://wa.me/213${o.phone.slice(1)}`} target="_blank" rel="noreferrer">WhatsApp</a>
                            </p>
                          </div>
                          <ul>
                            {o.order_items?.map((it) => (
                              <li key={it.id}>
                                {it.quantity} × {it.product_name} {[it.size, it.color].filter(Boolean).join(' / ')} — {formatDA(it.unit_price * it.quantity)}
                              </li>
                            ))}
                            <li className="muted">Livraison : {formatDA(o.shipping)}</li>
                          </ul>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
