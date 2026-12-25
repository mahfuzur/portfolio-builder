// The strip: title, instruments, staves, headings and bars. It is a picture of the music and hidden from
// screen readers, which get the programme notes instead; only the title is real text in both.
import { Fragment, memo, useEffect, useLayoutEffect, useRef } from 'react'
import { BRACE, HEAD, OPEN, outline, place, WHOLE } from './glyphs.js'
import { beamPath, headAt } from './player.js'
import s from './score.module.css'

const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const FORM = { full: HEAD, open: OPEN, whole: WHOLE }

function Stroke({ p }) {
  if (p.k === 'line') return <line x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} strokeWidth={p.w} />
  if (p.k === 'beam') return <path d={beamPath(p)} />
  if (p.k === 'stroke') return <path d={outline(p.pts).d} />
  if (p.k === 'dot') return <circle cx={p.x} cy={p.y} r={p.r} />
  if (p.k === 'head') return <path d={FORM[p.form]} fillRule="evenodd" transform={headAt(p)} />
  if (p.k === 'letter')
    return (
      <g className={s.letter}>
        <rect x={p.x} y={p.y - 4} width={9 + p.text.length * 10} height={19} />
        <text x={p.x + (9 + p.text.length * 10) / 2} y={p.y + 11} textAnchor="middle">
          {p.text}
        </text>
      </g>
    )
  return (
    <text className={s[p.cls]} x={p.x} y={p.y} fontSize={p.size} data-sung={p.sung && `${p.sung.stave}${p.sung.at}`}>
      {p.text}
    </text>
  )
}

// One bar on its own small sheet, so that writing in it repaints nothing else.
const Bar = memo(function Bar({ bar, view, foot, player, lifted }) {
  const ink = useRef(null)
  useEarly(() => player?.mount(bar, ink.current), [bar, player])
  return (
    <svg className={s.bar} data-bar={bar.index} style={{ left: bar.x, width: bar.width, height: view.H }}>
      <rect className={s.hit} x="0" y={view.top - 30} width={bar.width} height={foot - view.top + 74} />
      {!bar.end && <line className={s.guide} x1={bar.width} x2={bar.width} y1={view.top} y2={foot} />}
      <text className={s.number} x={bar.first ? 0 : 1} y={view.top - 11} style={lifted ? { translate: `0 ${bar.lift.toFixed(1)}px` } : undefined}>
        {bar.index + 1}
      </text>
      <g ref={ink} className={s.ink}>
        {bar.ink.map((p, i) => (
          <Stroke key={i} p={p} />
        ))}
      </g>
    </svg>
  )
})

const Crotchet = () => (
  <svg className={s.crotchet} viewBox="0 0 12 22" aria-hidden="true">
    <path d={HEAD} transform="translate(5 18) scale(6.4)" />
    <path d="M8.4 17.6V2" />
  </svg>
)

// An address that breaks after its slashes.
export const Address = ({ text }) =>
  text.split(/(?<=[/@])/).map((bit, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {bit}
    </Fragment>
  ))

export function Tempo({ part }) {
  if (!part.tempo[0]) return null
  return (
    <>
      <b>{part.tempo[0]}</b>
      <span dir="ltr" className={s.metro}>
        <Crotchet />
        <span>= {part.bpm}</span>
      </span>
    </>
  )
}

export function Score({ score, geo, view, player, range, inked, now, nodes }) {
  const { bars, staves, foot, width, left } = geo
  const shown = bars.slice(range[0], range[1])
  const start = (p) => bars[p.start]
  const wide = (p) => bars[p.start + p.bars.length - 1].x + bars[p.start + p.bars.length - 1].width - start(p).x
  const tail = score.end ? (view.pocket ? 330 : 400) : 90
  const tall = foot - staves[0]
  // a bar number makes room when the slur over it is written
  const lifted = (b) => b.lift < 0 && (!player || inked > b.slur)

  return (
    <div className={s.scale} style={{ width: (width + tail) * view.k, height: view.H * view.k, '--first': `${Math.ceil((bars[range[1]] || bars[bars.length - 1]).x * view.k)}px` }}>
      <div className={s.paper} data-paper data-pocket={view.pocket || undefined} style={{ width: width + tail, height: view.H, transform: `scale(${view.k})` }}>
        <header className={s.title} style={{ left: view.margin, width: view.room, bottom: view.H - view.top + 62 }}>
          <h1 dir="auto" style={{ fontSize: view.size }}>
            {score.name}
          </h1>
          {score.dedication && (
            <p dir="auto" className={s.dedication} style={{ WebkitLineClamp: view.said }}>
              {score.dedication}
            </p>
          )}
        </header>

        <div aria-hidden="true">
          {staves.map((y, i) => (
            <svg key={i} className={s.stave} style={{ left: left, top: y - 1, width, height: 42 }}>
              {[0, 1, 2, 3, 4].map((n) => (
                <line key={n} x1="0" x2={width - left} y1={1 + n * 10} y2={1 + n * 10} />
              ))}
            </svg>
          ))}

          {view.iw > 0 && (
            <ul className={s.players} data-full={view.full || undefined} style={{ left: left - view.iw - 26, width: view.iw, top: view.top - 24, height: tall + 48 }}>
              {score.skills.slice(0, view.full ? 99 : 9).map((g, i) => (
                <li key={i} dir="auto">
                  <b>{g.name}</b>
                  {view.full && g.keywords.length > 0 && <span>{g.keywords.join(', ')}</span>}
                </li>
              ))}
            </ul>
          )}
          {(view.iw > 0 || score.two) && (
            <svg className={s.brace} style={{ left: left - 18, top: staves[0], height: tall }}>
              <path d={outline(place(BRACE, 0, 0, 1).map((p) => [14 + p[0] * 13, (p[1] + 0.5) * tall, p[2] * 10])).d} />
            </svg>
          )}

          {score.parts.map((p, i) =>
            p.kind === 'pause' ? null : (
              <div key={i} className={s.heading} data-inked={!player || inked > p.start || undefined} data-loud={p.dynamic || undefined} style={{ left: start(p).x, width: Math.max(150, wide(p) - 26), bottom: view.H - view.top + 26 }}>
                {i > 0 && (
                  <div className={s.name} dir="auto" data-stick>
                    {p.numeral && <span className={s.numeral}>{p.numeral}</span>}
                    <div>
                      <p className={s.role}>{p.title}</p>
                      {(p.sub || p.at) && <p className={s.at}>{[p.sub, p.at].filter(Boolean).join(', ')}</p>}
                    </div>
                  </div>
                )}
                <p className={s.tempo}>
                  <Tempo part={p} />
                  {p.dynamic && <i className={s.level}>{p.dynamic}</i>}
                </p>
              </div>
            )
          )}

          <div ref={nodes.cursor} className={s.cursor} data-cursor data-now={now || undefined} style={{ top: view.top - 21, height: foot - view.top + 73, translate: `${left + bars[0].anchors[0][1]}px 0` }} />
          <div className={s.bars}>
            {shown.map((b) => (
              <Bar key={b.index} bar={b} view={view} foot={foot} player={player} lifted={lifted(b)} />
            ))}
          </div>

          <svg ref={nodes.nib} className={s.nib} viewBox="0 0 60 60" data-on="no">
            <path className={s.holder} d="M27 23L52 -8L60 -2L35 29Z" />
            <path className={s.steel} d="M0 60C4 46 12 32 24 21C28 20 36 26 37 31C28 44 15 55 0 60Z" />
            <path className={s.slit} d="M2 58L20 39" />
            <circle className={s.slit} cx="21.5" cy="37.5" r="2" />
          </svg>

          {score.end && (
            <div className={s.end} data-inked={!player || inked >= bars.length || undefined} style={{ left: width + 34, width: tail - 64, top: staves[0] - 14 }}>
              <p className={s.sign} dir="auto">
                {[score.end.where, score.end.date].filter(Boolean).join(', ')}
              </p>
              {score.end.links.map((l, i) => (
                <a key={i} href={l.href} tabIndex={-1} dir="ltr">
                  <Address text={l.text} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
