import { Link } from 'react-router-dom'
import { homeOf } from '../lib/defaults'
import { loadProducts, useAsync, useStore } from '../lib/store'
import { Grid } from './ProductCard'
import Img from './Img'

export default function Home() {
  const { settings, categories } = useStore()
  const h = homeOf(settings)
  const all = useAsync(() => loadProducts(), [])
  const featured = (all.data || []).filter((p) => p.featured)

  return (
    <>
      <section className={'hero' + (h.hero_image ? ' has-img' : '')} style={h.hero_image ? { backgroundImage: `url(${h.hero_image})` } : undefined}>
        {h.hero_image && <i className="hero-shade" style={{ opacity: h.hero_overlay / 100 }} />}
        <div className="hero-in">
          {!h.hero_image && settings?.logo_url && <img className="hero-logo" src={settings.logo_url} alt="" />}
          {h.hero_kicker && <small className="kicker">{h.hero_kicker}</small>}
          <h1>{h.hero_title}</h1>
          {h.hero_subtitle && <p>{h.hero_subtitle}</p>}
          {h.hero_button && <a href="#all" className="btn accent" onClick={(e) => { e.preventDefault(); document.getElementById('all')?.scrollIntoView({ behavior: 'smooth' }) }}>{h.hero_button}</a>}
          {h.perks.length > 0 && <ul className="perks">{h.perks.map((p, i) => <li key={i}><span>{p.icon}</span>{p.text}</li>)}</ul>}
        </div>
      </section>

      {h.show_categories && categories.length > 0 && (
        <section className="wrap sec">
          <div className="cat-row">
            {categories.map((c) => (
              <Link key={c.id} to={`/c/${c.slug}`} className="cat-tile">
                <Img src={c.image_url} alt={c.name} />
                <span>{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {h.show_featured && (all.loading || featured.length > 0) && (
        <section className="wrap sec">
          <h2 className="sec-t">{h.featured_title}</h2>
          <Grid products={featured} loading={all.loading} />
        </section>
      )}

      <section className="wrap sec" id="all">
        <h2 className="sec-t">{h.all_title}</h2>
        <Grid products={all.data} loading={all.loading} />
      </section>

      {h.show_trust && h.trust.length > 0 && (
        <section className="trust">
          {h.trust.map((t, i) => <div key={i}><span>{t.icon}</span><b>{t.text}</b></div>)}
        </section>
      )}
    </>
  )
}
