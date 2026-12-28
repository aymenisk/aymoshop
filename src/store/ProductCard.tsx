import { Link } from 'react-router-dom'
import type { Product } from '../lib/types'
import { da, inStock, isNew, priceRange } from '../lib/util'
import Img from './Img'

export default function ProductCard({ p }: { p: Product }) {
  const [min] = priceRange(p)
  const sale = p.compare_at_price && p.compare_at_price > min ? Math.round((1 - min / p.compare_at_price) * 100) : 0
  const color = p.options.find((o) => o.display === 'swatch')
  const size = p.options.find((o) => o.display !== 'swatch' && o.values.length > 1)
  const out = !inStock(p)
  return (
    <Link to={`/p/${p.slug}`} className={'card' + (out ? ' out' : '')}>
      <div className="card-img">
        <Img src={p.images[0]} alt={p.title} />
        {p.images[1] && <Img src={p.images[1]} alt="" className="alt" />}
        <div className="tags">
          {sale > 0 && <span className="tag sale">-{sale}%</span>}
          {p.offers?.some((o) => o.qty > 1) && <span className="tag deal">عرض</span>}
          {isNew(p.created_at) && <span className="tag new">جديد</span>}
        </div>
        {out && <span className="sold">نفد</span>}
      </div>
      <div className="card-body">
        <h3>{p.title}</h3>
        <div className="card-price">
          <b>{da(min)}</b>
          {p.compare_at_price && p.compare_at_price > min && <s>{da(p.compare_at_price)}</s>}
        </div>
        {(color || size) && (
          <div className="card-meta">
            {color && (
              <span className="dots">
                {color.values.slice(0, 5).map((v) => <i key={v} style={{ background: color.colors?.[v] || '#ccc' }} title={v} />)}
                {color.values.length > 5 && <small>+{color.values.length - 5}</small>}
              </span>
            )}
            {size && <small dir="ltr">{size.values[0]}–{size.values[size.values.length - 1]}</small>}
          </div>
        )}
      </div>
    </Link>
  )
}

export function Grid({ products, loading }: { products?: Product[]; loading?: boolean }) {
  if (loading) return <div className="grid">{Array.from({ length: 4 }, (_, i) => <div key={i} className="card skel"><div className="card-img" /><div className="card-body"><i /><i /></div></div>)}</div>
  if (!products?.length) return <p className="empty">ما كاين حتى منتج هنا دروك.</p>
  return <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
}
