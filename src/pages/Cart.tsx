import { Link } from 'react-router-dom'
import { useCart } from '../lib/cart'
import { useI18n } from '../lib/i18n'
import { formatDA } from '../lib/format'
import { ProductImage } from '../components/ProductImage'
import { OrderForm } from '../components/OrderForm'

export function Cart() {
  const { t, pick } = useI18n()
  const cart = useCart()

  if (cart.lines.length === 0)
    return (
      <div className="container section center">
        <h1 className="page-title">{t.cart}</h1>
        <p className="muted">{t.emptyCart}</p>
        <Link to="/boutique" className="btn btn--gold">{t.continueShopping}</Link>
      </div>
    )

  return (
    <div className="container section">
      <h1 className="page-title">{t.cart}</h1>
      <div className="cart-layout">
        <ul className="cart-lines">
          {cart.lines.map((l) => (
            <li key={l.variantId} className="cart-line">
              <Link to={`/produit/${l.slug}`} className="cart-line__img"><ProductImage src={l.image} alt={pick(l.name_fr, l.name_ar)} /></Link>
              <div className="cart-line__info">
                <Link to={`/produit/${l.slug}`} className="cart-line__name">{pick(l.name_fr, l.name_ar)}</Link>
                <div className="muted small">{[l.size && `${t.size}: ${l.size}`, l.color && `${t.color}: ${l.color}`].filter(Boolean).join(' · ')}</div>
                <div className="qty">
                  <button onClick={() => cart.setQty(l.variantId, l.quantity - 1)} aria-label="-">−</button>
                  <span>{l.quantity}</span>
                  <button onClick={() => cart.setQty(l.variantId, l.quantity + 1)} aria-label="+">+</button>
                </div>
              </div>
              <div className="cart-line__end">
                <strong>{formatDA(l.price * l.quantity)}</strong>
                <button className="link-muted" onClick={() => cart.remove(l.variantId)}>{t.remove}</button>
              </div>
            </li>
          ))}
        </ul>
        <OrderForm
          items={cart.lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity }))}
          subtotal={cart.subtotal}
          onPlaced={cart.clear}
        />
      </div>
    </div>
  )
}
