// Small helpers every design can use. No Node APIs here: this runs in the browser too.

export const year = (date) => (date ? String(date).slice(0, 4) : '')

// "2016–2021", "2021–now", "2019". Empty when there is no start date.
export function period(start, end) {
  const a = year(start)
  if (!a) return year(end)
  const b = end ? year(end) : 'now'
  return a === b ? a : `${a}–${b}`
}

// "https://www.example.com/in/someone/" -> "example.com/in/someone"
export const plainUrl = (url) => String(url || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

// "https://www.example.com/in/someone" -> "example.com"
export const host = (url) => plainUrl(url).split('/')[0]

// "Port Halden, Westmark"
export const place = (location) => [location?.city, location?.region || location?.countryCode].filter(Boolean).join(', ')

// "Kiln Yard Pocket Park" -> "kiln-yard-pocket-park". Keeps letters of any script.
export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

// Paragraphs of a longer text: split on blank lines.
export const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
