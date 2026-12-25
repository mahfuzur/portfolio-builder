// Trees, and the hills behind the town. They stand for nothing.
import { seed } from './model'
import s from './night-skyline.module.css'

export function Trees({ of, n = 3, wide = 90 }) {
  const k = seed(of)
  const d = Array.from({ length: n }, (_, i) => {
    const r = ((k >> (i * 3)) & 7) / 7
    const x = ((i + 0.5) * wide) / n
    const h = 34 + r * 34
    // two kinds: a tall poplar and a round-headed tree
    return (k >> i) & 1
      ? `M${x} 2V${-h}M${x} ${-h - 26}C${x + 13} ${-h} ${x + 12} ${-14} ${x} ${-12}C${x - 12} ${-14} ${x - 13} ${-h} ${x} ${-h - 26}z`
      : `M${x} 2V${-h * 0.5}M${x - 17} ${-h * 0.62}a15 15 0 0 1 9 -17a13 13 0 0 1 18 2a14 14 0 0 1 6 18a12 12 0 0 1 -14 8a13 13 0 0 1 -19 -11z`
  }).join('')
  return (
    <span className={s.trees} aria-hidden="true">
      <svg viewBox={`0 -110 ${wide} 112`} focusable="false" style={{ width: `calc(var(--u) * ${wide})`, height: 'calc(var(--u) * 112)' }}>
        <path d={d} />
      </svg>
    </span>
  )
}

export const Hills = () => (
  <svg className={s.hills} viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path className={s.far} d="M0 200V118C120 92 190 60 330 72C470 84 520 124 660 112C820 98 900 40 1060 52C1220 64 1290 116 1420 104C1500 96 1560 84 1600 78V200z" />
    <path className={s.near} d="M0 200V160C160 140 240 128 380 138C520 148 640 176 800 168C960 160 1060 126 1200 132C1340 138 1460 166 1600 150V200z" />
  </svg>
)
