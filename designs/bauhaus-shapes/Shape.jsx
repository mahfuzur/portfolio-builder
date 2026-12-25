// One shape as it is drawn: its ink, its ticks, the words printed on it, and the button that stands for it.
import { memo } from 'react'
import { dirOf } from './content'
import { fitText, levelAngle, linkY, outline, rad, ring } from './geometry'
import s from './bauhaus.module.css'

const INK = { circle: 'blue', poly: 'red', tri: 'yellow', half: 'grey', bar: 'black', ring: 'red' }
const k = (n) => ({ '--k': n.toFixed(4) }) // a text size as a part of the shape's box

// The words along one side, or on the straight edge. Sizes are parts of the shape's box.
function Edge({ shape, o, face, turn, rtl }) {
  const { kind, sides } = shape
  const under = (sides > 5 && face.brief) || face.under // short sides carry less
  let box
  if (kind === 'poly') {
    const edge = o.edge / 1000
    const square = sides === 4
    const width = square ? edge - 0.25 : edge - 0.2 / Math.tan(rad(90 - 180 / sides))
    box = { width, top: o.base / 1000 + (square ? 0.04 : 0.035), left: square ? (rtl ? edge / 2 - 0.045 - width : 0.045 - edge / 2) : -width / 2, most: 0.052, least: 0.033, one: 0.04, under: square ? 0.034 : 0.031 }
  } else if (kind === 'tri') box = { width: 0.49, bottom: o.base / 1000 - 0.03, left: -0.245, most: 0.05, least: 0.036, under: 0.036 }
  else box = { width: 0.66, bottom: o.base / 1000 - 0.03, left: -0.33, most: 0.066, least: 0.04, under: 0.045 }
  box.lines = fitText(face.print, box.width, 1, 0.01, box.most) >= (box.one || box.least) ? 1 : 2
  const size = fitText(face.print, box.width, box.lines, box.least, box.most)
  const place = box.top === undefined ? { bottom: `calc(var(--s) * ${-box.bottom})` } : { top: `calc(var(--s) * ${box.top})` }
  return (
    <div className={s.side} style={{ transform: `rotate(${turn}deg)` }}>
      <div className={s.words} data-flush={kind === 'poly' && sides === 4 ? '' : undefined} style={{ width: `calc(var(--s) * ${box.width})`, left: `calc(var(--s) * ${box.left})`, ...place }}>
        <b dir={dirOf(face.print)} style={{ ...k(size), WebkitLineClamp: box.lines }}>
          {face.print}
        </b>
        {under && (
          <i dir={dirOf(under)} style={k(fitText(under, box.width, 1, box.under * 0.8, Math.min(box.under, size)))}>
            {under}
          </i>
        )}
      </div>
    </div>
  )
}

// A short line that carries on from a baseline, one for every way the shape can be read.
function Ticks({ shape, o, sign }) {
  const x = shape.kind === 'circle' ? 500 : shape.kind === 'half' ? o.left : o.edge / 2
  return shape.faces.map((_, i) => <path key={i} className={s.tick} d={`M${x * sign} ${o.base}h${64 * sign}`} transform={`rotate(${-levelAngle(shape, i) * sign})`} />)
}

function Ink({ shape, sign }) {
  if (shape.kind === 'bar') return <div className={s.bar} data-hit={shape.id} />
  if (shape.kind === 'ring')
    return (
      <svg className={s.art} viewBox="-500 -500 1000 1000" aria-hidden="true">
        <circle r="500" className={s.hit} data-hit={shape.id} />
        <circle r="390" className={s.dial} data-ink="under" />
        <circle r="390" className={s.dial} />
        <path className={s.pointer} d="M-95-150L0-470L95-150Z" />
        <circle r="62" className={s.pointer} />
      </svg>
    )
  const o = outline(shape)
  return (
    <svg className={s.art} viewBox="-500 -500 1000 1000" aria-hidden="true">
      <Ticks shape={shape} o={o} sign={sign} />
      <path d={o.d} data-ink="under" />
      <path d={o.d} className={s.hit} data-ink="plate" data-hit={shape.id} />
      {shape.kind === 'circle' && <path className={s.wedge} d="M-34-492L34-492L0-556Z" />}
      <path d={o.d} className={s.focus} />
    </svg>
  )
}

function Print({ shape, sign }) {
  if (shape.kind === 'bar') {
    const text = shape.faces[0].print
    return <b dir={dirOf(text)}>{text}</b>
  }
  const o = outline(shape)
  const at = (i) => -levelAngle(shape, i) * sign
  const arc = `bh-arc-${shape.id}`
  if (shape.kind === 'circle') {
    const { print } = shape.faces[0]
    return (
      <>
        <svg className={s.art} viewBox="-500 -500 1000 1000">
          <path id={arc} fill="none" d="M-425 0A425 425 0 0 1 425 0" />
          {shape.faces.slice(1).map((f, i) => (
            <text key={i} className={s.rim} transform={`rotate(${at(i + 1)})`}>
              <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
                {f.print}
              </textPath>
            </text>
          ))}
        </svg>
        <div className={s.middle}>
          <b style={k(print.length > 5 ? 0.14 : 0.18)}>{print}</b>
          {shape.small && (
            <i dir={dirOf(shape.small)} style={k(fitText(shape.small, 0.6, 2, 0.034, 0.05))}>
              {shape.small}
            </i>
          )}
        </div>
      </>
    )
  }
  return (
    <>
      {shape.kind === 'poly' && (
        <div className={s.middle}>
          <b style={k(shape.sides > 5 ? 0.11 : 0.15)}>{shape.name}</b>
        </div>
      )}
      {shape.id === 'projects' && (
        <div className={s.middle} data-word="tri">
          <b style={k(0.062)}>projects</b>
        </div>
      )}
      {shape.faces.map((f, i) => (
        <Edge key={i} shape={shape} o={o} face={f} turn={at(i)} rtl={sign < 0} />
      ))}
    </>
  )
}

function Shape({ shape, place, open, level, rtl, on }) {
  const { w, t, p } = place
  const vars = { '--ink': `var(--${INK[shape.kind]})` }
  if (w) Object.assign(vars, { '--wx': w[0], '--wy': w[1], '--wd': w[2].toFixed(4), '--tx': t[0], '--ty': t[1], '--td': t[2].toFixed(4) })
  Object.assign(vars, { '--px': p[0], '--py': p[1].toFixed(4), '--pd': p[2].toFixed(4) })
  const n = shape.faces.length
  const lies = { transform: `translate(-50%, -50%) rotate(${place.a}deg)` }
  return (
    <div ref={(el) => on.mount(shape.id, el)} className={s.shape} data-kind={shape.kind} style={vars}>
      {shape.kind === 'ring' && (
        <div className={s.fixed} data-carry="">
          <svg className={s.leads} viewBox="-120 -160 240 320" aria-hidden="true">
            {shape.faces.map((_, i) => {
              const x = -(ring.r + ring.gap)
              const y = linkY(i, n)
              const f = (ring.r + 7) / Math.hypot(x, y)
              return <path key={i} transform={rtl ? 'scale(-1 1)' : undefined} d={`M${x * f} ${y * f}L${x} ${y}`} />
            })}
          </svg>
          <ul className={s.links} style={{ '--n': n }}>
            {shape.faces.map((f, i) => (
              <li key={i} data-on={level === i ? '' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && on.point(shape.id, i)}>
                {f.link ? (
                  <a href={f.link} dir={dirOf(f.print)} onFocus={(e) => e.target.matches(':focus-visible') && on.point(shape.id, i)}>
                    {f.print}
                  </a>
                ) : (
                  <button type="button" onClick={() => on.point(shape.id, i)}>
                    {f.print}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        className={s.button}
        id={`bh-${shape.id}`}
        aria-label={shape.name}
        aria-expanded={open}
        aria-controls={`bh-panel-${shape.id}`}
        onClick={() => on.step(shape.id)}
        onKeyDown={(e) => on.key(e, shape.id)}
      />
      <div data-ink-of={shape.id} className={s.ink} style={lies}>
        <Ink shape={shape} sign={rtl ? -1 : 1} />
      </div>
      {shape.kind !== 'ring' && (
        <div data-print-of={shape.id} className={s.print} style={lies} aria-hidden="true">
          <Print shape={shape} sign={rtl ? -1 : 1} />
        </div>
      )}
    </div>
  )
}

export default memo(Shape)
