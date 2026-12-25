// The small drawings that the sheet, the key and the cards share. All of them are this design's own.
import s from './transit.module.css'

// one symbol for each skill group, by number
const SYMBOLS = [
  'M2 2h8v8H2z',
  'M6 1l5.4 9.6H.6z',
  'M6 .4L11.6 6 6 11.6.4 6z',
  'M.8 9a5.2 5.2 0 0 1 10.4 0z',
  'M4.4 1h3.2v3.4H11v3.2H7.6V11H4.4V7.6H1V4.4h3.4z',
  'M1.4 1h9.2L7.4 6l3.2 5H1.4l3.2-5z',
  'M1.6 1h3.2v10H1.6zM7.2 1h3.2v10H7.2z',
  'M.6 3.4L6 .4l5.4 3v2.8L6 3.4.6 6.2zM.6 8.6L6 5.6l5.4 3v2.8L6 8.6.6 11.4z',
]

export const Symbol = ({ n, title }) => (
  <svg className={s.symbol} viewBox="0 0 12 12" width="12" height="12" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
    <path d={SYMBOLS[n]} />
  </svg>
)

// what the marks on the sheet look like, for the key
const HINTS = {
  tick: (
    <>
      <path d="M2 10h40" stroke="var(--a)" strokeWidth="6" />
      <path d="M22 10V0" stroke="var(--a)" strokeWidth="6" />
    </>
  ),
  ring: (
    <>
      <path d="M2 6h40" stroke="var(--a)" strokeWidth="6" />
      <path d="M2 15h40" stroke="var(--b)" strokeWidth="6" />
      <path d="M22 6v9" stroke="var(--ink)" strokeWidth="14" strokeLinecap="round" />
      <path d="M22 6v9" stroke="var(--paper)" strokeWidth="9" strokeLinecap="round" />
      <path d="M20 4h4v4h-4z" fill="var(--a)" />
      <path d="M20 13h4v4h-4z" fill="var(--b)" />
    </>
  ),
  pass: (
    <>
      <path d="M2 10h40" stroke="var(--b)" strokeWidth="6" />
      <path d="M22 0v20" stroke="var(--paper)" strokeWidth="12" />
      <path d="M22 0v20" stroke="var(--a)" strokeWidth="6" />
    </>
  ),
  plan: <path d="M2 10h40" stroke="var(--ink)" strokeWidth="3.5" strokeDasharray="6 5" />,
  pale: (
    <>
      <path d="M2 10h40" stroke="var(--a)" strokeWidth="6" opacity=".36" />
      <path d="M2 10h20" stroke="var(--a)" strokeWidth="6" />
    </>
  ),
}
export const Hint = ({ kind, a, b }) => (
  <svg className={s.hint} viewBox="0 0 44 20" width="44" height="20" fill="none" aria-hidden="true" style={{ '--a': a, '--b': b }}>
    {HINTS[kind]}
  </svg>
)

// Is dark or light lettering easier to read on this colour?
const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const luminance = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(h.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const onColor = (hex) => {
  if (!hex) return 'var(--paper)'
  const l = luminance(hex)
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.066 ? '#fff' : 'var(--ink)'
}
// the colours of one line, as custom properties
export const lineStyle = (line) => ({ '--c': line?.color || 'var(--ink)', '--on': onColor(line?.color) })

export const Tab = ({ line, children }) => (
  <span className={s.tab} style={lineStyle(line)} dir="auto">
    {children || line.name}
  </span>
)
