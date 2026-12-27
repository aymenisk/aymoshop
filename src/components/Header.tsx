import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useCart } from '../lib/cart'
import { useI18n } from '../lib/i18n'

export function Header() {
  const { t, lang, setLang } = useI18n()
  const { count } = useCart()
  const [open, setOpen] = useState(false)
  return (
    <header className="header">
      <div className="announce">🚚 {t.delivery} · 💵 {t.cod}</div>
      <div className="header__bar container">
        <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <img src={`${import.meta.env.BASE_URL}logo-256.webp`} alt="Aymo Shop" width="52" height="52" />
          <span className="brand__name">Aymo <em>Shop</em></span>
        </Link>
        <nav className={`nav ${open ? 'nav--open' : ''}`} onClick={() => setOpen(false)}>
          <NavLink to="/" end>{t.home}</NavLink>
          <NavLink to="/boutique">{t.shop}</NavLink>
        </nav>
        <div className="header__actions">
          <button className="lang-btn" onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')} aria-label="Langue">
            {lang === 'fr' ? 'عربي' : 'FR'}
          </button>
          <Link to="/panier" className="icon-btn cart-btn" aria-label={t.cart}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7h12l-1 13H7L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>
            {count > 0 && <span className="cart-count">{count}</span>}
          </Link>
        </div>
      </div>
    </header>
  )
}
