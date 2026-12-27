import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchCategories, fetchProducts, useAsync } from '../lib/data'
import { useI18n } from '../lib/i18n'
import { ProductCard } from '../components/ProductCard'

export function Shop() {
  const { t, pick } = useI18n()
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState<'new' | 'asc' | 'desc'>('new')
  const cats = useAsync(fetchCategories)
  const catSlug = params.get('cat')
  const cat = cats.data?.find((c) => c.slug === catSlug)
  const products = useAsync(() => (catSlug && !cats.data ? Promise.resolve([]) : fetchProducts({ categoryId: cat?.id })), [cat?.id, !!cats.data])

  const sorted = useMemo(() => {
    const list = [...(products.data ?? [])]
    if (sort === 'asc') list.sort((a, b) => a.price - b.price)
    if (sort === 'desc') list.sort((a, b) => b.price - a.price)
    return list
  }, [products.data, sort])

  return (
    <div className="container section">
      <h1 className="page-title">{cat ? pick(cat.name_fr, cat.name_ar) : t.shop}</h1>
      <div className="toolbar">
        <div className="chips">
          <button className={!catSlug ? 'chip on' : 'chip'} onClick={() => setParams({})}>{t.all}</button>
          {cats.data?.map((c) => (
            <button key={c.id} className={catSlug === c.slug ? 'chip on' : 'chip'} onClick={() => setParams({ cat: c.slug })}>
              {pick(c.name_fr, c.name_ar)}
            </button>
          ))}
        </div>
        <label className="sort">
          {t.sortBy}
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="new">{t.sortNew}</option>
            <option value="asc">{t.sortPriceAsc}</option>
            <option value="desc">{t.sortPriceDesc}</option>
          </select>
        </label>
      </div>
      {products.loading ? (
        <div className="grid-products">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card skeleton" />)}</div>
      ) : sorted.length === 0 ? (
        <p className="muted center">{t.noProducts}</p>
      ) : (
        <div className="grid-products">{sorted.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  )
}
