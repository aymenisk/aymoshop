import type { Product, ProductOption } from '../lib/types'
import { activeVariants, variantAvailable } from '../lib/util'

/** is `value` of option `name` possible with the other choices already made? */
export function valuePossible(p: Product, sel: Record<string, string>, name: string, value: string) {
  const vs = activeVariants(p)
  if (!vs.length) return true
  return vs.some((v) => v.options[name] === value && variantAvailable(p, v) &&
    Object.entries(sel).every(([k, x]) => k === name || !x || v.options[k] === x))
}

export function OptionPicker({ p, opt, sel, onPick, compact = false, error = false }: {
  p: Product; opt: ProductOption; sel: Record<string, string>; onPick: (v: string) => void; compact?: boolean; error?: boolean
}) {
  const cur = sel[opt.name]
  const display = opt.display || 'buttons'
  const imgOf = (v: string) => activeVariants(p).find((x) => x.options[opt.name] === v && x.image_url)?.image_url
  return (
    <div className={'opt' + (compact ? ' compact' : '') + (error ? ' err' : '')}>
      <div className="opt-h">{opt.name}{cur && <b>: {cur}</b>}</div>
      {display === 'select' ? (
        <select value={cur || ''} onChange={(e) => onPick(e.target.value)}>
          <option value="" disabled>اختار {opt.name}</option>
          {opt.values.map((v) => <option key={v} value={v} disabled={!valuePossible(p, sel, opt.name, v)}>{v}{!valuePossible(p, sel, opt.name, v) ? ' — نفد' : ''}</option>)}
        </select>
      ) : (
        <div className={'opt-vals ' + display}>
          {opt.values.map((v) => {
            const ok = valuePossible(p, sel, opt.name, v)
            const on = cur === v
            if (display === 'swatch') return (
              <button key={v} type="button" className={'sw' + (on ? ' on' : '')} disabled={!ok} onClick={() => onPick(v)} title={v} aria-label={v}>
                <i style={{ background: opt.colors?.[v] || '#ccc' }} />
                {!compact && <small>{v}</small>}
              </button>
            )
            if (display === 'image') {
              const src = imgOf(v)
              return (
                <button key={v} type="button" className={'imgv' + (on ? ' on' : '')} disabled={!ok} onClick={() => onPick(v)} title={v}>
                  {src ? <img src={src} alt={v} /> : <span>{v}</span>}
                </button>
              )
            }
            if (display === 'radio') return (
              <label key={v} className={'rad' + (on ? ' on' : '') + (ok ? '' : ' off')}>
                <input type="radio" checked={on} disabled={!ok} onChange={() => onPick(v)} /> {v}
              </label>
            )
            return <button key={v} type="button" className={'chip' + (on ? ' on' : '')} disabled={!ok} onClick={() => onPick(v)}>{v}</button>
          })}
        </div>
      )}
    </div>
  )
}
