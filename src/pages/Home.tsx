import { Link } from 'react-router-dom'
import { fetchCategories, fetchProducts, useAsync } from '../lib/data'
import { useI18n } from '../lib/i18n'
import { ProductCard } from '../components/ProductCard'
import type { Product } from '../lib/types'

export function Home() {
  const { t, pick } = useI18n()
  const featured = useAsync(() => fetchProducts({ featured: true, limit: 8 }))
  const latest = useAsync(() => fetchProducts({ limit: 8 }))
  const cats = useAsync(fetchCategories)

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <p className="kicker">{t.heroKicker}</p>
            <h1>{t.heroTitle}</h1>
            <p className="hero__lead">{t.heroText}</p>
            <Link to="/boutique" className="btn btn--gold btn--lg">{t.heroCta}</Link>
          </div>
          <div className="hero__logo">
            <img src={`${import.meta.env.BASE_URL}logo-512.webp`} alt="Aymo Shop — Mode masculine" width="440" height="440" />
          </div>
        </div>
      </section>

      <section className="perks container">
        {[
          ['✓', t.quality, t.qualityText],
          ['🚚', t.delivery, t.deliveryText],
          ['💵', t.cod, t.codText],
          ['↺', t.exchange, t.exchangeText],
        ].map(([icon, title, text]) => (
          <div className="perk" key={title}>
            <span className="perk__icon">{icon}</span>
            <div><strong>{title}</strong><p>{text}</p></div>
          </div>
        ))}
      </section>

      {cats.data && cats.data.length > 0 && (
        <section className="container section">
          <h2 className="section__title">{t.categories}</h2>
          <div className="cats">
            {cats.data.map((c) => (
              <Link key={c.id} to={`/boutique?cat=${c.slug}`} className="cat">
                {c.image_url ? <img src={c.image_url} alt="" loading="lazy" /> : <span className="cat__mono">{pick(c.name_fr, c.name_ar).charAt(0)}</span>}
                <span>{pick(c.name_fr, c.name_ar)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <ProductRow title={t.featured} state={featured} seeAll={t.seeAll} />
      <ProductRow title={t.newArrivals} state={latest} seeAll={t.seeAll} />
    </>
  )
}

function ProductRow({ title, state, seeAll }: { title: string; state: { data: Product[] | null; loading: boolean }; seeAll: string }) {
  if (!state.loading && !state.data?.length) return null
  return (
    <section className="container section">
      <div className="section__head">
        <h2 className="section__title">{title}</h2>
        <Link to="/boutique" className="link-gold">{seeAll} →</Link>
      </div>
      <div className="grid-products">
        {state.loading
          ? Array.from({ length: 4 }, (_, i) => <div key={i} className="card skeleton" />)
          : state.data!.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </section>
  )
}
