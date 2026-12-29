import type { CSSProperties } from 'react'

export type LandingBlock =
  | { type: 'image'; url: string; order?: boolean }
  | { type: 'text'; title?: string; body?: string; align?: 'center' | 'start'; bg?: string | null }
  | { type: 'video'; url: string }
  | { type: 'button'; text?: string }

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/)
  return m ? m[1] : null
}

/** Rendu côté boutique : les blocs l'un sous l'autre, comme une landing page COD. */
export function LandingView({ blocks, onOrder, buttonText, buttonStyle, className = '' }: {
  blocks: LandingBlock[]; onOrder: () => void; buttonText: string; buttonStyle?: CSSProperties; className?: string
}) {
  if (!blocks?.length) return null
  return (
    <section className={'landing ' + className}>
      {blocks.map((b, i) => {
        if (b.type === 'image' && b.url) {
          const img = <img src={b.url} alt="" loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
          return b.order
            ? <button key={i} type="button" className="lp-img click" onClick={onOrder} aria-label={buttonText}>{img}</button>
            : <div key={i} className="lp-img">{img}</div>
        }
        if (b.type === 'text' && (b.title || b.body)) {
          return (
            <div key={i} className={'lp-text' + (b.align === 'start' ? ' start' : '')} style={b.bg ? { background: b.bg } : undefined}>
              {b.title && <h2>{b.title}</h2>}
              {b.body && b.body.split(/\n{2,}/).map((p, k) => <p key={k}>{p.split('\n').map((l, j) => <span key={j}>{j > 0 && <br />}{l}</span>)}</p>)}
            </div>
          )
        }
        if (b.type === 'video' && b.url) {
          const yt = youtubeId(b.url)
          return (
            <div key={i} className={'lp-video' + (/shorts\//.test(b.url) ? ' tall' : '')}>
              {yt
                ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`} title="video" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                : <video src={b.url} controls playsInline preload="metadata" />}
            </div>
          )
        }
        if (b.type === 'button') {
          return <div key={i} className="lp-cta"><button type="button" className="btn primary" style={buttonStyle} onClick={onOrder}>{b.text || buttonText}</button></div>
        }
        return null
      })}
    </section>
  )
}
