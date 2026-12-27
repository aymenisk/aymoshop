import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fetchWilayas, useAsync } from '../../lib/data'
import type { Wilaya } from '../../lib/types'

export function AdminShipping() {
  const { data, loading } = useAsync(fetchWilayas)
  const [rows, setRows] = useState<Wilaya[]>([])
  const [dirty, setDirty] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => { if (data) setRows(data) }, [data])

  const edit = (id: number, patch: Partial<Wilaya>) => {
    setRows((r) => r.map((w) => (w.id === id ? { ...w, ...patch } : w)))
    setDirty((d) => new Set(d).add(id))
    setMsg(null)
  }

  async function save() {
    setSaving(true)
    const changed = rows.filter((w) => dirty.has(w.id))
    const { error } = await supabase.from('wilayas').upsert(changed)
    setSaving(false)
    if (error) return setMsg(error.message)
    setDirty(new Set())
    setMsg(`${changed.length} wilaya(s) enregistrée(s) ✓`)
  }

  if (loading) return <p>Chargement…</p>

  return (
    <div>
      <div className="toolbar">
        <p className="muted small">Prix en DA. Laissez « Bureau » vide si le stop-desk n’existe pas dans la wilaya.</p>
        <button className="btn btn--gold" disabled={!dirty.size || saving} onClick={save}>
          {saving ? '…' : `Enregistrer${dirty.size ? ` (${dirty.size})` : ''}`}
        </button>
      </div>
      {msg && <p className="note">{msg}</p>}
      <div className="table-wrap">
        <table className="table table--compact">
          <thead><tr><th>Code</th><th>Wilaya</th><th>Domicile</th><th>Bureau</th><th>Active</th></tr></thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.id} className={dirty.has(w.id) ? 'row-dirty' : ''}>
                <td>{String(w.id).padStart(2, '0')}</td>
                <td>{w.name_fr} <span className="muted">{w.name_ar}</span></td>
                <td><input type="number" min={0} value={w.home_price} onChange={(e) => edit(w.id, { home_price: Number(e.target.value) })} /></td>
                <td><input type="number" min={0} value={w.desk_price ?? ''} onChange={(e) => edit(w.id, { desk_price: e.target.value === '' ? null : Number(e.target.value) })} /></td>
                <td><input type="checkbox" checked={w.is_active} onChange={(e) => edit(w.id, { is_active: e.target.checked })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
