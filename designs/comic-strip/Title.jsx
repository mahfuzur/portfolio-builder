// The title panel: the person's name, one stamped letter after another, over a starburst.
import { useMemo } from 'react'
import { hash, Pen } from './pen.js'
import { Ink } from './Ink'
import s from './comic.module.css'

// Bangers, width of each capital in hundredths of the type size
const W = { 0: 47, 1: 32, 2: 47, 3: 46, 4: 46, 5: 45, 6: 48, 7: 34, 8: 52, 9: 49, A: 43, B: 43, C: 41, D: 44, E: 34, F: 34, G: 50, H: 44, I: 20, J: 28, K: 46, L: 30, M: 62, N: 45, O: 49, P: 38, Q: 53, R: 44, S: 43, T: 36, U: 42, V: 38, W: 60, X: 41, Y: 38, Z: 43, '-': 36, "'": 20, '.': 21, '&': 54, ' ': 26 }
const GAP = 0.035
const wide = (text) =>
  [...text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase()].reduce((n, c) => n + (W[c] ? W[c] / 100 : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(c) ? 1 : 0.68) + GAP, 0)

// Three title panels, one for each width of page. All lengths are in units of the panel's own width.
const SHAPES = {
  desk: { w: 1240, h: 372, avail: 1050, tall: 214, max: 2 },
  tablet: { w: 780, h: 430, avail: 690, tall: 290, max: 3 },
  phone: { w: 366, h: 366, avail: 322, tall: 214, max: 5 },
}

// every way to break the name into so many lines, keeping the one whose longest line is shortest
function broken(words, lines) {
  if (lines === 1) return [words.join('')]
  let best = null
  for (let i = 1; i <= words.length - lines + 1; i++) {
    const rest = broken(words.slice(i), lines - 1)
    const all = [words.slice(0, i).join(''), ...rest]
    const w = Math.max(...all.map((l) => wide(l.trim())))
    if (!best || w < best.w - 0.01) best = { all, w }
  }
  return best.all
}
// A long name is first condensed, then takes another line.
function fit(name, { avail, tall, max }) {
  const words = name.match(/[^\s-]+(-|\s+)?/g) || [name]
  let best = null
  for (let k = 1; k <= Math.min(max, words.length); k++) {
    const lines = broken(words, k).map((l) => l.trim())
    const w = Math.max(...lines.map(wide))
    const cap = tall / (k * 0.94)
    const squeeze = Math.max(0.78, Math.min(1, avail / (w * cap)))
    const size = Math.min(cap, avail / (w * squeeze))
    if (!best || size > best.size * 1.12) best = { lines, size, squeeze }
  }
  return best
}

// joined scripts are stamped a word at a time, everything else a letter at a time
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Thai}]/u

function Lettering({ name, shape, className }) {
  const { lines, size, squeeze } = fit(name, SHAPES[shape])
  const total = [...name].length
  const step = Math.min(90, 1100 / total)
  let i = 0
  return (
    <span className={`${s.lettering} ${className}`} style={{ '--size': `${((size / SHAPES[shape].w) * 100).toFixed(2)}cqw`, '--squeeze': squeeze.toFixed(3) }}>
      {lines.map((line, n) => (
        <span className={s.line} key={n}>
          {(JOINED.test(line) ? line.split(/(\s+)/) : [...line.normalize('NFC')]).map((c, k) => {
            if (!c.trim()) return <span key={k} className={s.space} />
            const h = hash(c + k + n)
            const at = i++
            return (
              <span key={k} className={`${s.letter} ${JOINED.test(c) ? s.joined : ''}`} data-l={c} style={{ '--turn': `${(h % 9) - 4}deg`, '--drop': `${((h >> 5) % 7) / 100 - 0.03}em`, '--wait': `${Math.round(200 + at * step)}ms` }}>
                {c}
              </span>
            )
          })}
        </span>
      ))}
    </span>
  )
}

function burst(shape, seed) {
  const { w, h } = SHAPES[shape]
  const p = new Pen(seed)
  const cy = h * 0.46
  const star = (n, rx, ry, dip) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * Math.PI * 2
      const k = (i % 2 ? dip : 1) * (0.9 + p.r() * 0.16)
      return [w / 2 + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
    })
  p.fill([[-9, -9], [w + 9, -9], [w + 9, h + 9], [-9, h + 9]], 'blue', { off: false })
  p.dotRect(-9, h * 0.62, w + 18, h * 0.5, 'dInk')
  const N = shape === 'phone' ? 17 : 27
  p.poly(star(N, w * 0.56, h * 0.62, 0.76), 'red', { w: 3 })
  p.poly(star(N, w * (shape === 'phone' ? 0.52 : 0.5), h * 0.52, 0.76), 'yellow', { w: 4 })
  return { ops: p.ops.map(({ f, d }) => [f, d]), w, h }
}

export default function Title({ name, label }) {
  const stars = useMemo(() => Object.keys(SHAPES).map((k) => [k, burst(k, hash(name))]), [name])
  return (
    <header className={s.title}>
      <div className={s.titleIn}>
        {stars.map(([k, b]) => (
          <svg key={k} className={`${s.star} ${s[k]}`} viewBox={`0 0 ${b.w} ${b.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <Ink ops={b.ops} />
          </svg>
        ))}
        <h1>
          <span className={s.sr}>{name}</span>
          <span aria-hidden="true">
            {Object.keys(SHAPES).map((k) => (
              <Lettering key={k} name={name} shape={k} className={s[k]} />
            ))}
          </span>
        </h1>
        {label && (
          <p className={`${s.caption} ${s.label}`}>
            <bdi>{label}</bdi>
          </p>
        )}
      </div>
    </header>
  )
}
