import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Order } from '../lib/types'
import { da } from '../lib/util'
import { STATUSES, StatusPill, ago } from './ui'

interface Stats {
  today: number; period_orders: number; by_status: Record<string, number>
  daily: { day: string; orders: number }[]; delivered_revenue: number; pending_revenue: number
}

export default function Dashboard() {
  const [days, setDays] = useState(30)
  const [s, setS] = useState<Stats | null>(null)
  const [recent, setRecent] = useState<Order[]>([])
  useEffect(() => { setS(null); supabase.rpc('admin_stats', { p_days: days }).then(({ data }) => setS(data as Stats)) }, [days])
  useEffect(() => { supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(6).then(({ data }) => setRecent((data as Order[]) || [])) }, [])

  const by = s?.by_status || {}
  const n = (k: string) => by[k] || 0
  const total = s?.period_orders || 0
  const decided = total - n('new') - n('no_answer')
  const confirmRate = decided > 0 ? Math.round(((n('confirmed') + n('shipped') + n('delivered') + n('returned')) / Math.max(1, total - n('new'))) * 100) : 0
  const delRate = n('delivered') + n('returned') > 0 ? Math.round((n('delivered') / (n('delivered') + n('returned'))) * 100) : 0

  // fill missing days so the chart has one bar per day
  const series: { day: string; orders: number }[] = []
  if (s) {
    const map = new Map(s.daily.map((d) => [d.day, d.orders]))
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5)
      const key = d.toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' })
      series.push({ day: key, orders: map.get(key) || 0 })
    }
  }
  const max = Math.max(1, ...series.map((d) => d.orders))

  return (
    <>
      <div className="ph">
        <h1>الرئيسية</h1>
        <div className="seg">
          {[7, 30, 90].map((d) => <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d} يوم</button>)}
        </div>
      </div>
      <div className="kpis">
        <div className="kpi"><small>طلبات اليوم</small><b>{s ? s.today : '…'}</b></div>
        <div className="kpi"><small>طلبات {days} يوم</small><b>{s ? total : '…'}</b></div>
        <div className="kpi"><small>نسبة التأكيد</small><b>{s ? confirmRate + '%' : '…'}</b><i>المؤكدة من الطلبات اللي عالجتهم</i></div>
        <div className="kpi"><small>نسبة التسليم</small><b>{s ? delRate + '%' : '…'}</b><i>مسلّم ÷ (مسلّم + راجع)</i></div>
        <div className="kpi good"><small>مدخول مسلّم</small><b>{s ? da(s.delivered_revenue) : '…'}</b></div>
        <div className="kpi"><small>مدخول في الطريق</small><b>{s ? da(s.pending_revenue) : '…'}</b><i>جديد + مؤكد + عند التوصيل</i></div>
      </div>
      <div className="two">
        <div className="box">
          <h3>الطلبات كل يوم</h3>
          <div className="bars">
            {series.map((d) => (
              <div key={d.day} className="bar" title={`${d.day}: ${d.orders}`}>
                <i style={{ height: (d.orders / max) * 100 + '%' }} />
              </div>
            ))}
          </div>
          <div className="bars-x"><span>{series[0]?.day.slice(5)}</span><span>{series[series.length - 1]?.day.slice(5)}</span></div>
        </div>
        <div className="box">
          <h3>حسب الحالة</h3>
          {STATUSES.map((st) => {
            const v = n(st.key)
            return (
              <div key={st.key} className="srow">
                <span className="dot" style={{ background: st.color }} />
                <span>{st.label}</span>
                <div className="sbar"><i style={{ width: total ? (v / total) * 100 + '%' : 0, background: st.color }} /></div>
                <b>{v}</b>
              </div>
            )
          })}
        </div>
      </div>
      <div className="box">
        <h3>آخر الطلبات <Link to="/admin/orders" className="small">شوف الكل ←</Link></h3>
        {recent.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td><b dir="ltr">#{o.id}</b></td>
                  <td>{o.customer_name}<br /><small dir="ltr">{o.phone}</small></td>
                  <td>{o.wilaya_name}</td>
                  <td>{da(o.total)}</td>
                  <td><StatusPill s={o.status} /></td>
                  <td className="muted small">{ago(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <p className="muted">مازال ما جات حتى طلبية. شارك رابط المتجر 🚀</p>}
      </div>
    </>
  )
}
