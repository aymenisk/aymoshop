import { useState } from 'react'
import { Hanger } from './Icons'

/** product image with a clean placeholder when there is none / it fails */
export default function Img({ src, alt = '', className = '', eager = false }: { src?: string | null; alt?: string; className?: string; eager?: boolean }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <div className={'img-ph ' + className} aria-label={alt}><Hanger /></div>
  return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} />
}
