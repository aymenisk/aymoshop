import { Link, useLocation } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { formatDA } from '../lib/format'

export function ThankYou() {
  const { t } = useI18n()
  const state = useLocation().state as { order_number: string; total: number } | null
  return (
    <div className="container section thanks">
      <div className="thanks__icon">✓</div>
      <h1>{t.thanksTitle}</h1>
      <p>{t.thanksText}</p>
      {state && (
        <div className="thanks__box">
          <div>{t.orderNumber}: <strong dir="ltr">{state.order_number}</strong></div>
          <div>{t.total}: <strong>{formatDA(state.total)}</strong></div>
        </div>
      )}
      <Link to="/" className="btn btn--gold">{t.backHome}</Link>
    </div>
  )
}
