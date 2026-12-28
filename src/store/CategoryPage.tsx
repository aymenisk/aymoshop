import { useParams, Link } from 'react-router-dom'
import { loadProducts, useAsync, useStore } from '../lib/store'
import { Grid } from './ProductCard'

export default function CategoryPage() {
  const { slug } = useParams()
  const { categories } = useStore()
  const cat = categories.find((c) => c.slug === slug)
  const res = useAsync(() => (cat ? loadProducts({ category_id: cat.id }) : Promise.resolve(undefined)), [cat?.id])
  if (!cat) return <div className="wrap sec"><p className="empty">{categories.length ? <>هاد التصنيف ما كاينش. <Link to="/">ارجع للمتجر</Link></> : '…'}</p></div>
  return (
    <section className="wrap sec">
      <nav className="crumbs"><Link to="/">الرئيسية</Link><span>/</span><b>{cat.name}</b></nav>
      <h1 className="sec-t">{cat.name}</h1>
      <Grid products={res.data} loading={res.loading} />
    </section>
  )
}
