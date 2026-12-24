import { useContext } from 'react'
import css from '../dream.module.css'
import own from './gap.module.css'
import { At, Cloud, Dir, Hole, Plain, Prose, Sky } from '../parts'
import { layName } from '../fit'
import { figure } from '../shapes'

const outline = figure(0, 0, 1)
// where the figure stands: it moves aside when a long name needs the room
const stand = (wide) => ({ x: wide ? 21 : 15.5, y: -23, w: 23.4, h: 46.8, m: { x: -1.6, y: -11.6, w: 22.6, h: 45.2 }, t: { x: 2, y: -10, w: 25.6, h: 51.2 } })

// A teal noon, an empty plain, and somebody cut out of the air.
function View({ m, last }) {
  const dir = useContext(Dir)
  const { rows, sizes } = layName(m.name, [
    { w: 61, h: 26, max: 12.6 },
    { w: 41.5, h: 19, max: 9.6 },
  ], { w: 54, h: m.rtl ? 17 : 23, max: 13.4 })
  const long = rows.length > 2 || sizes[0] < 10
  const at = stand(long)
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="bank-day" x={-6} y={-5} w={74} d={0.5} slow={90} m={{ x: -34, y: -10, w: 70 }} t={{ x: -38, y: -11, w: 80 }} />
        <Cloud kind="cumulus-day" x={24} y={-33} w={38} d={0.9} slow={70} flip m={{ x: -4, y: -47, w: 36 }} t={{ x: 9, y: -36, w: 34 }} />
        <Cloud kind="puff-day" x={-60} y={-9} w={28} d={0.8} slow={80} m={{ x: -40, y: -15, w: 30 }} t={{ x: -44, y: -12, w: 30 }} />
        <Plain y={12.4} m={{ y: 5 }} className={own.plain} />
        <At {...at} className={own.cast}>
          <svg viewBox="0 0 100 200" className={css.fill}>
            <path d={outline} fill="#ffe9bd" fillOpacity="0.4" stroke="url(#dd-cast)" strokeWidth="9" />
          </svg>
        </At>
        {/* with nothing to step into, the gap still holds another sky */}
        {last && (
          <At {...at}>
            <Frame peek="peach" shut />
          </At>
        )}
        {/* one red ball, for scale */}
        <At x={-6} y={16.4} w={2.6} h={2.6} m={{ x: -16, y: 21, w: 2.8, h: 2.8 }} t={{ x: -13, y: 19, w: 3.2, h: 3.2 }}>
          <svg viewBox="-50 -50 100 100" className={css.fill}>
            <path d="M-20 44C40 30 190 58 330 92C250 104 60 92 -20 44Z" fill="#4a2c4f" opacity="0.4" transform={dir < 0 ? 'scale(-1 1)' : undefined} />
            <circle r="50" fill="url(#dd-ball)" />
            <ellipse cx="-17" cy="-20" rx="9" ry="6" fill="#fff3df" opacity="0.9" transform="rotate(-38 -17 -20)" />
          </svg>
        </At>
      </div>
      {!last && <Hole {...at} />}

      <div data-words="" className={css.words}>
        <At x={-46} y={-22.5} w={62} m={{ x: -20.4, y: -38.6, w: 42.4 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide}`}>
          <h1 id="hello-title" tabIndex={-1} dir="auto" className={own.name} style={{ '--ns': sizes[0], '--mns': sizes[1], '--sns': sizes[2] }}>
            {rows.map((r, i) => (
              <span key={i}>{i < rows.length - 1 ? `${r} ` : r}</span>
            ))}
          </h1>
          {m.line && <Prose className={own.line} text={[m.line]} box={{ w: 41, h: 9, max: 1.62, min: 1.3 }} phone={{ w: 41.4, h: 12, max: 2.15, min: 1.8 }} tablet={{ w: 27, h: 18, max: 2.15, min: 1.35 }} />}
        </At>
        <At x={-46} y={17.6} w={38} m={{ x: -20.4, y: 38.9, w: 42 }} t={{ x: -27, y: 30, w: 27 }} className={`${css.block} ${css.wide} ${own.low}`}>
          {m.role && (
            <p dir="auto" className={own.role}>
              {m.role}
            </p>
          )}
          {!last && <p className={own.hint}>Scroll, and step through.</p>}
        </At>
      </div>
    </>
  )
}

function Frame({ peek, shut }) {
  return (
    <svg viewBox="0 0 100 200" className={own.slab}>
      <path className={shut ? undefined : css.peek} d={outline} fill={`url(#dd-peek-${peek})`} />
      <path d={outline} transform="translate(2.400 .7)" fill="none" stroke="url(#dd-slabin)" strokeWidth="4" strokeLinejoin="round" />
      <path d={outline} fill="none" stroke="url(#dd-slab)" strokeWidth="3.400" strokeLinejoin="round" />
      <path d={outline} transform="translate(-1.200 -.9)" fill="none" stroke="#fffdf6" strokeWidth="0.500" opacity="0.8" />
      <path d="M-22 209C-8 198 8 200 24 198.500S66 196 82 199S112 198 126 209C102 218 0 218 -22 209Z" fill="url(#dd-mound)" />
    </svg>
  )
}

export const gap = () => ({ id: 'hello', View, Frame, dwell: 0.35, land: 0, tone: 'ink', shape: 'figure' })
