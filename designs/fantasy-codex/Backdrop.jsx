import { memo, useMemo } from 'react'
import { H, W } from './brush'
import { SCENES } from './scenes'
import s from './codex.module.css'

// The strokes are written out as text once: thousands of them as separate elements would cost React for nothing.
export const strokes = (marks, land) =>
  marks
    .map((m) =>
      m.stroke
        ? `<path d="${m.d}" fill="none" stroke="${m.stroke}" stroke-width="${m.w}" stroke-linecap="round" stroke-linejoin="round"${m.o ? ` opacity="${m.o}"` : ''}/>`
        : `<path d="${m.d}" fill="${m.fill === 'land' ? `url(#${land})` : m.fill}"${m.o ? ` opacity="${m.o}"` : ''}/>`
    )
    .join('')

const Sheet = ({ html }) => <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" dangerouslySetInnerHTML={{ __html: html }} />

// One painted scene: a sky and five layers. All scenes share one stack, so layers of the scene that leaves and the
// scene that arrives pass each other at the same depth.
function Backdrop({ name, on, opening }) {
  const scene = useMemo(() => {
    const c = SCENES[name]()
    const id = `fc-${name}`
    const sky =
      `<defs><radialGradient id="${id}-w" gradientUnits="userSpaceOnUse" cx="${c.glow[0]}" cy="${c.glow[1]}" r="${c.glow[2]}"><stop offset="0" stop-color="${c.glow[3]}" stop-opacity=".9"/><stop offset="1" stop-color="${c.glow[3]}" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="${c.glow[0]}" cy="${c.glow[1]}" r="${c.glow[2]}" fill="url(#${id}-w)"/>${strokes(c.paint)}`
    const layers = c.layers.map(({ land: [top, low, y0, y1], marks }, i) => {
      const g = `${id}-${i}`
      return `<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>${strokes(marks, g)}`
    })
    const [a, b, d, e] = c.sky
    return { sky, layers, wash: `linear-gradient(${a}, ${b} 30%, ${d} 62%, ${e} 82%)`, floor: c.layers[4].land[1], focus: c.focus / W }
  }, [name])

  const look = { '--focus': scene.focus }
  return (
    <>
      <div className={s.sky} data-scene={name} data-on={on || undefined} data-opening={opening || undefined} style={{ ...look, background: `${scene.wash}` }}>
        <div className={s.depth} data-depth="0">
          <Sheet html={scene.sky} />
        </div>
      </div>
      {scene.layers.map((html, i) => (
        <div key={i} className={s.layer} data-scene={name} data-layer={i} data-on={on || undefined} data-opening={opening || undefined} style={{ ...look, zIndex: i + 2, '--i': i }}>
          <div className={s.depth} data-depth={i + 1} style={i === 4 ? { '--floor': scene.floor } : undefined}>
            <Sheet html={html} />
          </div>
        </div>
      ))}
    </>
  )
}

export default memo(Backdrop)
