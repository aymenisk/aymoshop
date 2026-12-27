import { useState, type FormEvent } from 'react'
import { STORAGE_BUCKET, supabase } from '../../lib/supabase'
import { fetchCategories, useAsync } from '../../lib/data'
import { formatDA, slugify } from '../../lib/format'
import type { Category, Product, Variant } from '../../lib/types'
import { ProductImage } from '../../components/ProductImage'

async function fetchAllProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as Product[]
}

export function AdminProducts() {
  const products = useAsync(fetchAllProducts)
  const cats = useAsync(fetchCategories)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)

  if (editing)
    return (
      <ProductEditor
        product={editing === 'new' ? null : editing}
        categories={cats.data ?? []}
        onDone={() => { setEditing(null); products.reload() }}
      />
    )

  return (
    <div>
      <div className="toolbar">
        <p className="muted small">{products.data?.length ?? 0} produit(s)</p>
        <button className="btn btn--gold" onClick={() => setEditing('new')}>+ Nouveau produit</button>
      </div>
      {products.loading ? <p>Chargement…</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th></th><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>État</th><th></th></tr></thead>
            <tbody>
              {products.data?.map((p) => {
                const stock = (p.product_variants ?? []).reduce((s, v) => s + v.stock, 0)
                return (
                  <tr key={p.id}>
                    <td className="thumb"><ProductImage src={p.images[0]} alt={p.name_fr} /></td>
                    <td><strong>{p.name_fr}</strong><div className="muted small">{p.name_ar}</div></td>
                    <td>{cats.data?.find((c) => c.id === p.category_id)?.name_fr ?? '—'}</td>
                    <td>{formatDA(p.price)}</td>
                    <td className={stock === 0 ? 'danger' : stock < 10 ? 'warn' : ''}>{stock}</td>
                    <td>{p.is_active ? 'En ligne' : <span className="muted">Masqué</span>}{p.is_featured && ' ★'}</td>
                    <td><button className="btn btn--sm" onClick={() => setEditing(p)}>Modifier</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

type VariantRow = { id?: number; size: string; color: string; stock: number }

function ProductEditor({ product, categories, onDone }: { product: Product | null; categories: Category[]; onDone: () => void }) {
  const [f, setF] = useState({
    name_fr: product?.name_fr ?? '',
    name_ar: product?.name_ar ?? '',
    description_fr: product?.description_fr ?? '',
    description_ar: product?.description_ar ?? '',
    price: product?.price ?? 0,
    compare_at_price: product?.compare_at_price ?? null as number | null,
    category_id: (product?.category_id ?? categories[0]?.id ?? null) as number | null,
    is_active: product?.is_active ?? true,
    is_featured: product?.is_featured ?? false,
    images: product?.images ?? [] as string[],
  })
  const [variants, setVariants] = useState<VariantRow[]>(
    (product?.product_variants ?? []).map((v: Variant) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock })),
  )
  const [sizesInput, setSizesInput] = useState('S, M, L, XL, XXL')
  const [colorsInput, setColorsInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${slugify(f.name_fr || 'produit')}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
      const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
      if (error) { setMsg(`Image : ${error.message}`); continue }
      urls.push(supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl)
    }
    setF((s) => ({ ...s, images: [...s.images, ...urls] }))
    setUploading(false)
  }

  const moveImage = (i: number, d: -1 | 1) =>
    setF((s) => {
      const imgs = [...s.images]
      const j = i + d
      if (j < 0 || j >= imgs.length) return s
      ;[imgs[i], imgs[j]] = [imgs[j], imgs[i]]
      return { ...s, images: imgs }
    })

  function generateVariants() {
    const sizes = sizesInput.split(',').map((s) => s.trim()).filter(Boolean)
    const colors = colorsInput.split(',').map((s) => s.trim()).filter(Boolean)
    const combos: VariantRow[] = []
    for (const size of sizes.length ? sizes : ['']) for (const color of colors.length ? colors : ['']) {
      const existing = variants.find((v) => v.size === size && v.color === color)
      combos.push(existing ?? { size, color, stock: 10 })
    }
    setVariants([...combos, ...variants.filter((v) => !combos.includes(v) && v.id)])
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (!f.name_fr.trim()) return setMsg('Le nom (FR) est obligatoire.')
    if (variants.length === 0) return setMsg('Ajoutez au moins une taille / variante avec du stock.')
    const keys = variants.map((v) => `${v.size}|${v.color}`)
    if (new Set(keys).size !== keys.length) return setMsg('Deux variantes ont la même taille et la même couleur.')
    setBusy(true)
    const payload = {
      ...f,
      name_ar: f.name_ar || f.name_fr,
      price: Math.round(f.price),
      compare_at_price: f.compare_at_price ? Math.round(f.compare_at_price) : null,
    }
    let productId = product?.id
    if (product) {
      const { error } = await supabase.from('products').update(payload).eq('id', product.id)
      if (error) return setBusy(false), setMsg(error.message)
    } else {
      const slug = `${slugify(f.name_fr)}-${Math.random().toString(36).slice(2, 6)}`
      const { data, error } = await supabase.from('products').insert({ ...payload, slug }).select('id').single()
      if (error) return setBusy(false), setMsg(error.message)
      productId = data.id
    }

    // Variants: delete removed, upsert the rest.
    const keepIds = variants.filter((v) => v.id).map((v) => v.id!)
    const removed = (product?.product_variants ?? []).filter((v) => !keepIds.includes(v.id)).map((v) => v.id)
    if (removed.length) {
      const { error } = await supabase.from('product_variants').delete().in('id', removed)
      if (error) return setBusy(false), setMsg(error.message)
    }
    for (const v of variants) {
      const row = { product_id: productId!, size: v.size.trim(), color: v.color.trim(), stock: Math.max(0, Math.round(v.stock)) }
      const { error } = v.id
        ? await supabase.from('product_variants').update(row).eq('id', v.id)
        : await supabase.from('product_variants').insert(row)
      if (error) return setBusy(false), setMsg(error.message)
    }
    setBusy(false)
    onDone()
  }

  async function remove() {
    if (!product || !confirm(`Supprimer « ${product.name_fr} » ? Les commandes passées restent enregistrées.`)) return
    setBusy(true)
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    setBusy(false)
    if (error) return setMsg(error.message)
    onDone()
  }

  return (
    <form className="editor" onSubmit={save}>
      <div className="toolbar">
        <h2>{product ? 'Modifier le produit' : 'Nouveau produit'}</h2>
        <div className="row-gap">
          <button type="button" className="btn" onClick={onDone}>Annuler</button>
          <button className="btn btn--gold" disabled={busy || uploading}>{busy ? '…' : 'Enregistrer'}</button>
        </div>
      </div>
      {msg && <p className="alert">{msg}</p>}

      <div className="editor__grid">
        <div className="card-box">
          <h3>Informations</h3>
          <div className="grid-2">
            <label className="field"><span>Nom (français) *</span><input value={f.name_fr} onChange={(e) => set('name_fr', e.target.value)} required /></label>
            <label className="field"><span>الاسم (عربي)</span><input dir="rtl" value={f.name_ar} onChange={(e) => set('name_ar', e.target.value)} /></label>
          </div>
          <label className="field"><span>Description (français)</span><textarea rows={4} value={f.description_fr} onChange={(e) => set('description_fr', e.target.value)} /></label>
          <label className="field"><span>الوصف (عربي)</span><textarea dir="rtl" rows={4} value={f.description_ar} onChange={(e) => set('description_ar', e.target.value)} /></label>
          <div className="grid-2">
            <label className="field"><span>Prix (DA) *</span><input type="number" min={0} value={f.price} onChange={(e) => set('price', Number(e.target.value))} required /></label>
            <label className="field"><span>Ancien prix (barré)</span><input type="number" min={0} value={f.compare_at_price ?? ''} onChange={(e) => set('compare_at_price', e.target.value ? Number(e.target.value) : null)} /></label>
            <label className="field"><span>Catégorie</span>
              <select value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value ? Number(e.target.value) : null)}>
                <option value="">—</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
              </select>
            </label>
            <div className="field checks">
              <label><input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> En ligne</label>
              <label><input type="checkbox" checked={f.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Best-seller (accueil)</label>
            </div>
          </div>
        </div>

        <div className="card-box">
          <h3>Photos</h3>
          <p className="muted small">La 1ʳᵉ photo est l’image principale. JPG, PNG ou WEBP, 5 Mo max.</p>
          <div className="img-grid">
            {f.images.map((src, i) => (
              <div key={src} className="img-item">
                <img src={src} alt="" />
                <div className="img-item__bar">
                  <button type="button" onClick={() => moveImage(i, -1)} aria-label="Gauche">←</button>
                  <button type="button" onClick={() => set('images', f.images.filter((x) => x !== src))} aria-label="Supprimer">✕</button>
                  <button type="button" onClick={() => moveImage(i, 1)} aria-label="Droite">→</button>
                </div>
              </div>
            ))}
            <label className="img-add">
              {uploading ? 'Envoi…' : '+ Ajouter'}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
            </label>
          </div>
        </div>

        <div className="card-box editor__full">
          <h3>Tailles, couleurs et stock</h3>
          <div className="grid-3">
            <label className="field"><span>Tailles (séparées par des virgules)</span><input value={sizesInput} onChange={(e) => setSizesInput(e.target.value)} placeholder="S, M, L, XL / 40, 41, 42" /></label>
            <label className="field"><span>Couleurs (facultatif)</span><input value={colorsInput} onChange={(e) => setColorsInput(e.target.value)} placeholder="Noir, Blanc, Beige" /></label>
            <div className="field"><span>&nbsp;</span><button type="button" className="btn" onClick={generateVariants}>Générer les variantes</button></div>
          </div>
          <table className="table table--compact">
            <thead><tr><th>Taille</th><th>Couleur</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {variants.map((v, i) => (
                <tr key={v.id ?? `n${i}`}>
                  <td><input value={v.size} onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} /></td>
                  <td><input value={v.color} onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)))} /></td>
                  <td><input type="number" min={0} value={v.stock} onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))} /></td>
                  <td><button type="button" className="link-muted" onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn btn--sm" onClick={() => setVariants((vs) => [...vs, { size: '', color: '', stock: 10 }])}>+ Ligne</button>
        </div>
      </div>

      {product && (
        <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>Supprimer ce produit</button>
      )}
    </form>
  )
}
