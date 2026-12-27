import { Link } from 'react-router-dom'
import { STORE } from '../config'
import { useI18n } from '../lib/i18n'

export function Footer() {
  const { t } = useI18n()
  const socials = [
    ['Instagram', STORE.instagram],
    ['Facebook', STORE.facebook],
    ['TikTok', STORE.tiktok],
  ].filter(([, url]) => url)
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <img src={`${import.meta.env.BASE_URL}logo-256.webp`} alt="Aymo Shop" width="90" height="90" />
          <p>{t.footerText}</p>
        </div>
        <div>
          <h4>{t.shop}</h4>
          <Link to="/boutique">{t.all}</Link>
          <Link to="/panier">{t.cart}</Link>
        </div>
        {(STORE.phone || STORE.whatsapp) && (
          <div>
            <h4>{t.contact}</h4>
            {STORE.phone && <a href={`tel:${STORE.phone.replace(/\s/g, '')}`}>{STORE.phone}</a>}
            {STORE.whatsapp && <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          </div>
        )}
        {socials.length > 0 && (
          <div>
            <h4>{t.followUs}</h4>
            {socials.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>
            ))}
          </div>
        )}
      </div>
      <div className="footer__bottom">© {new Date().getFullYear()} Aymo Shop — {t.rights}</div>
    </footer>
  )
}
