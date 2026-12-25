// Flat stickers with a thick outline: a starburst, a wonky circle and an arrow. All drawn here.
// The drawing inside is turned; the shadow is cast by the span around it, so it falls the same way as every other.
import s from './neo-brutalist.module.css'

const burst = (spikes, outer, inner) =>
  Array.from({ length: spikes * 2 }, (_, i) => {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 ? inner : outer
    return `${(68 + Math.cos(a) * r).toFixed(1)},${(68 + Math.sin(a) * r).toFixed(1)}`
  }).join(' ')
const BURST = burst(13, 62, 47)

export const Starburst = ({ text }) => (
  <span className={`${s.sticker} ${s.starburst}`}>
    <svg viewBox="0 0 136 136" aria-hidden="true">
      <polygon points={BURST} />
    </svg>
    <span style={{ '--fit': Math.min(27, 116 / Math.max(3, [...text].length)) }}>{text}</span>
  </span>
)

export const Wonky = () => (
  <span className={`${s.sticker} ${s.wonky}`} aria-hidden="true">
    <svg viewBox="0 0 110 107">
      <path d="M57 9c25-2 43 16 43 41 1 27-16 47-44 48C28 99 9 82 10 55 11 29 30 11 57 9Z" />
      <path d="M41 38v11M68 36v11M33 62c9 17 35 16 43-2" className={s.stickerLine} />
    </svg>
  </span>
)

export const Arrow = () => (
  <span className={`${s.sticker} ${s.arrow}`} aria-hidden="true">
    <svg viewBox="0 0 118 84">
      <path d="M8 27h56V8l46 34-46 34V57H8Z" />
    </svg>
  </span>
)
