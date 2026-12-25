// The strokes everything on the street is painted with. Colours are the CSS variables of the root element.
import { box, shape, strokes } from './brush'

export const v = (name) => `var(--${name})`

// a flat of colour with its dry strokes and, where asked, an ink line that never quite sits on the edge
export function Flat({ x, y, w, h, c, seed = 'f', n = 4, up = false, line = false, wob = 1 }) {
  const wide = Math.min(up ? w : h, 60) / Math.max(n, 1)
  return (
    <>
      <path d={box(x, y, w, h, seed, wob)} fill={v(c)} />
      {n > 0 && (
        <>
          <path d={strokes(x, y, w, h, seed + 'l', n, up)} stroke="#fff" strokeOpacity=".1" strokeWidth={wide * 0.7} strokeLinecap="round" fill="none" />
          <path d={strokes(x, y, w, h, seed + 'd', n, up)} stroke={v('ink')} strokeOpacity=".09" strokeWidth={wide * 0.45} strokeLinecap="round" fill="none" />
        </>
      )}
      {line && <path d={box(x + 0.6, y - 0.4, w, h, seed + 'o', wob * 0.9)} fill="none" stroke={v('ink')} strokeWidth="1.7" strokeLinejoin="round" />}
    </>
  )
}

export const Poly = ({ p, c, seed = 'p', line = true, wob = 0.9 }) => (
  <>
    <path d={shape(p, seed, wob)} fill={v(c)} />
    {line && <path d={shape(p, seed + 'o', wob)} fill="none" stroke={v('ink')} strokeWidth="1.7" strokeLinejoin="round" />}
  </>
)

export const Ink = ({ d, w = 1.7, c = 'ink', o = 1, fill = 'none' }) => <path d={d} fill={fill} stroke={v(c)} strokeWidth={w} strokeOpacity={o} strokeLinecap="round" strokeLinejoin="round" />
