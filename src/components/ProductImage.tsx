type Props = { src?: string | null; alt: string; className?: string }

/** Product photo, or a branded black & gold placeholder when no photo was uploaded yet. */
export function ProductImage({ src, alt, className = '' }: Props) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`pimg ${className}`} />
  return (
    <div className={`pimg pimg--ph ${className}`} role="img" aria-label={alt}>
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path
          d="M60 14a7 7 0 1 1 7 7c-3 0-7 2-7 6v3l50 30c4 3 2 9-3 9H13c-5 0-7-6-3-9l50-30"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{alt}</span>
    </div>
  )
}
