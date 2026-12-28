import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { trackPageView, orderSource } from '../lib/pixels'
import { waLink } from '../lib/util'
import { IconFacebook, IconInstagram, IconMoon, IconPhone, IconSun, IconTikTok, IconWhatsapp } from './Icons'

export function Logo({ big = false }: { big?: boolean }) {
  const { settings } = useStore()
  const name = settings?.store_name || 'Aymo Shop'
  return (
    <Link to="/" className={'logo' + (big ? ' big' : '')} aria-label={name}>
      {settings?.logo_url ? <img src={settings.logo_url} alt={name} /> : <span>{name}</span>}
    </Link>
  )
}

export function ModeToggle() {
  const { mode, toggleMode } = useStore()
  return (
    <button className="icon-btn" onClick={toggleMode} aria-label={mode === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'} title={mode === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}>
      {mode === 'dark' ? <IconSun /> : <IconMoon />}
    </button>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { settings, categories } = useStore()
  const loc = useLocation()
  const onProduct = loc.pathname.startsWith('/p/')
  const wa = waLink(settings?.whatsapp)

  useEffect(() => { orderSource() }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    trackPageView()
  }, [loc.pathname])

  return (
    <div className={'shop' + (onProduct ? ' on-product' : '')}>
      {settings?.announcement && <div className="announce">{settings.announcement}</div>}
      <header className="hdr">
        <div className="hdr-in">
          <div className="hdr-side">
            {settings?.phone ? <a className="icon-btn" href={`tel:${settings.phone}`} aria-label="عيّط"><IconPhone /></a> : <span className="icon-btn ghost" />}
          </div>
          <Logo />
          <div className="hdr-side end">
            <ModeToggle />
            {wa && <a className="icon-btn" href={wa} target="_blank" rel="noreferrer" aria-label="واتساب"><IconWhatsapp /></a>}
          </div>
        </div>
        {categories.length > 0 && (
          <nav className="cats-nav">
            <NavLink to="/" end>الكل</NavLink>
            {categories.map((c) => <NavLink key={c.id} to={`/c/${c.slug}`}>{c.name}</NavLink>)}
          </nav>
        )}
      </header>

      <main>{children}</main>

      <footer className="ftr">
        <Logo big />
        {settings?.tagline && <p className="ftr-tag">{settings.tagline}</p>}
        <div className="socials">
          {settings?.facebook_url && <a href={settings.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook"><IconFacebook /></a>}
          {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram"><IconInstagram /></a>}
          {settings?.tiktok_url && <a href={settings.tiktok_url} target="_blank" rel="noreferrer" aria-label="TikTok"><IconTikTok /></a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp"><IconWhatsapp size={20} /></a>}
        </div>
        {settings?.phone && <a className="ftr-phone" href={`tel:${settings.phone}`} dir="ltr">{settings.phone}</a>}
        <p className="ftr-copy">© {new Date().getFullYear()} {settings?.store_name || 'Aymo Shop'} · الدفع عند الاستلام · التوصيل لـ58 ولاية</p>
      </footer>

      {wa && !onProduct && (
        <a className="wa-fab" href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp"><IconWhatsapp size={28} /></a>
      )}
    </div>
  )
}
