// Wrapped in LTR isolate marks so "2 900 DA" never gets reordered inside Arabic (RTL) text.
export const formatDA = (n: number) =>
  '\u2066' + new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 }).format(n).replace(/\u202f|\u00a0/g, '\u00a0') + '\u00a0DA\u2069'

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
