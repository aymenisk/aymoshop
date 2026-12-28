import type { Theme } from './types'
import { contrast } from './util'

const loaded = new Set<string>()
export function loadFonts(fonts: string[]) {
  const need = fonts.filter((f) => f && !loaded.has(f))
  if (!need.length) return
  need.forEach((f) => loaded.add(f))
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?' + need.map((f) => 'family=' + f.replace(/ /g, '+') + ':wght@400;500;600;700;800').join('&') + '&display=swap'
  document.head.appendChild(link)
}

export type Mode = 'light' | 'dark'

/** writes the theme as CSS variables on `el` (the page, or a preview box) */
export function applyTheme(t: Theme, mode: Mode, el: HTMLElement = document.documentElement) {
  const dark = mode === 'dark'
  const bg = dark ? t.dark_bg || '#0b0b0c' : t.bg
  const text = dark ? t.dark_text || '#f2ede3' : t.text
  let primary = t.primary
  // a dark primary disappears on a dark page: use the accent (gold) instead
  if (dark && contrast(primary) === '#ffffff') primary = contrast(t.accent) === '#111111' ? t.accent : `color-mix(in srgb, ${t.primary} 35%, #ffffff)`
  const onPrimary = primary.startsWith('#') ? contrast(primary) : '#111111'
  const vars: Record<string, string> = {
    '--bg': bg,
    '--text': text,
    '--primary': primary,
    '--on-primary': onPrimary,
    '--accent': t.accent,
    '--on-accent': contrast(t.accent),
    '--announce-bg': t.announce_bg,
    '--announce-text': t.announce_text,
    '--font': `'${t.font}', system-ui, sans-serif`,
    '--heading-font': `'${t.heading_font}', '${t.font}', system-ui, sans-serif`,
    '--r': t.radius === 'sharp' ? '2px' : t.radius === 'round' ? '20px' : '10px',
    '--btn-r': t.radius === 'sharp' ? '2px' : t.radius === 'round' ? '999px' : '10px',
    '--card-ratio': t.card_ratio.replace('/', ' / '),
  }
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v)
  el.dataset.mode = mode
  el.dataset.btn = t.button_style
  if (el === document.documentElement) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  }
  loadFonts([t.font, t.heading_font])
}
