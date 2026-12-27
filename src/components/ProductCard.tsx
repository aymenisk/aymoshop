import { Link } from 'react-router-dom'
import type { Product } from '../lib/types'
import { useI18n } from '../lib/i18n'
import { formatDA } from '../lib/format'
import { ProductImage } from './ProductImage'

export function ProductCard({ p }: { p: Product }) {
  const { t, pick } = useI18n()
  const name = pick(p.name_fr, p.name_ar)
  const stock = (p.product_variants ?? []).reduce((s, v) => s + v.stock, 0)
  const discount = p.compare_at_price && p.compare_at_price > p.price
    ? Math.round((1 - p.price / p.compare_at_price) * 100)
    : 0
  return (
    <Link to={`/produit/${p.slug}`} className="card">
      <div className="card__media">
        <ProductImage src={p.images[0]} alt={name} />
        {p.images[1] && <img className="card__alt" src={p.images[1]} alt="" loading="lazy" />}
        {discount > 0 && <span className="badge">-{discount}%</span>}
        {stock === 0 && <span className="badge badge--muted">{t.outOfStock}</span>}
      </div>
      <div className="card__body">
        <h3 className="card__title">{name}</h3>
        <div className="price">
          <span className="price__now">{formatDA(p.price)}</span>
          {discount > 0 && <s className="price__old">{formatDA(p.compare_at_price!)}</s>}
        </div>
      </div>
    </Link>
  )
}
