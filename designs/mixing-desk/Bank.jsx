// The channels: one skill each, with a meter, a lamp, a knob in a ring of lamps, and its name on the tape.
import { useEffect, useRef } from 'react'
import { LOW, TOP, count, list, pen } from './model'
import s from './bank.module.css'

const SWEEP = 270 // degrees from one end of a knob to the other
const lamps = Array.from({ length: TOP }, (_, i) => {
  const a = ((-SWEEP / 2 + (SWEEP * (i + 0.5)) / TOP) * Math.PI) / 180
  return [50 + 42 * Math.sin(a), 50 - 42 * Math.cos(a)].map((n) => +n.toFixed(2))
})
const ribs = Array.from({ length: 28 }, (_, i) => i * (360 / 28))

const say = (v) => (v === 0 ? 'off' : v <= 3 ? 'low' : v < 9 ? 'half up' : 'high')
export const usedIn = (c) => list([c.jobs && count(c.jobs, 'job'), c.projects && count(c.projects, 'project')].filter(Boolean)) || 'no job or project here'

function Knob({ c, level, turn, live }) {
  const el = useRef(null)
  const drag = useRef(null)
  const last = useRef(0)

  // the wheel turns the knob, but not when the page was already being scrolled as the knob came under the pointer
  useEffect(() => {
    const node = el.current
    let sum = 0
    let away = 0
    const outside = (e) => {
      if (!node.contains(e.target)) away = e.timeStamp
    }
    const wheel = (e) => {
      if (e.timeStamp - away < 350) return void (away = e.timeStamp)
      e.preventDefault()
      if (e.timeStamp - last.current > 250) sum = 0
      last.current = e.timeStamp
      sum += e.deltaY * (e.deltaMode ? 30 : 1)
      const steps = Math.trunc(sum / 30)
      if (!steps) return
      sum -= steps * 30
      turn(c.i, live.current.levels[c.i] - steps)
    }
    window.addEventListener('wheel', outside, { passive: true })
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.removeEventListener('wheel', outside)
      node.removeEventListener('wheel', wheel)
    }
  }, [c.i, turn, live])

  const down = (e) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, x: e.clientX, from: live.current.pos[c.i] * TOP, far: false }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const by = d.y - e.clientY + (e.pointerType === 'mouse' ? (e.clientX - d.x) * 0.5 : 0)
    if (!d.far && Math.abs(by) < 5) return
    d.far = true
    turn(c.i, d.from + by / 9, true)
  }
  const up = (e) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.far) turn(c.i, live.current.levels[c.i])
    // a press without a drag sends it to the other end
    else if (e.type === 'pointerup') turn(c.i, level >= TOP / 2 ? LOW : TOP)
  }
  const key = (e) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[e.key]
    const to = step ? level + step : { Home: 0, End: TOP, ' ': level >= TOP / 2 ? LOW : TOP, Enter: level >= TOP / 2 ? LOW : TOP }[e.key]
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    turn(c.i, to)
  }

  return (
    <div
      ref={el}
      className={s.knob}
      role="slider"
      tabIndex={0}
      aria-label={c.label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={TOP}
      aria-valuenow={level}
      aria-valuetext={`${say(level)}. Used in ${usedIn(c)}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className={s.pool} cx="50" cy="50" r="50" fill="url(#md-pool)" />
        {lamps.map(([x, y], i) => (
          <g key={i}>
            <circle className={s.off} cx={x} cy={y} r="2.7" />
            <g className={s.lamp} style={{ '--i': i }}>
              <circle cx={x} cy={y} r="8.5" fill="url(#md-halo)" />
              <circle className={s.hot} cx={x} cy={y} r="2.9" />
            </g>
          </g>
        ))}
        <ellipse cx="50" cy="56" rx="32" ry="31" fill="url(#md-drop)" />
        <g className={s.turns}>
          <circle cx="50" cy="50" r="30" className={s.skirt} />
          {ribs.map((a) => (
            <path key={a} className={s.rib} d="M50 20.4v5" transform={`rotate(${a} 50 50)`} />
          ))}
        </g>
        <circle cx="50" cy="50" r="30" fill="url(#md-sheen)" />
        <circle cx="50" cy="50" r="23.5" className={s.collar} />
        <circle cx="50" cy="50" r="21" fill="url(#md-cap)" />
        <circle cx="50" cy="50" r="20.5" className={s.lip} />
        <g className={s.turns}>
          <path className={s.index} d="M50 21.5V41" />
        </g>
      </svg>
    </div>
  )
}

// one lamp to a job or project that used the skill, jobs first from the bottom
function Meter({ c, m }) {
  const green = Math.round(c.jobs / m.per)
  const all = Math.ceil((c.jobs + c.projects) / m.per)
  return (
    <div className={s.meter} aria-hidden="true">
      {Array.from({ length: m.ladder }, (_, i) => (
        <span key={i} className={s.cell} data-on={i < all ? (i < green ? 'job' : 'project') : undefined} data-top={i === all - 1 ? '' : undefined} style={{ '--breath': `${4.2 + ((c.i * 7) % 5) * 0.55}s`, '--late': `${-((c.i * 13) % 9) * 0.6}s` }} />
      ))}
    </div>
  )
}

function Legend({ m }) {
  const each = m.per > 1 ? `Up to ${m.per} ` : 'One '
  return (
    <>
      <p className={s.how}>
        <b>Turn a skill up</b> and the work that used it brightens on the track sheet. <span className={s.mouse}>Drag up or down, scroll, press, or use the arrow keys.</span>
        <span className={s.finger}>Drag a knob up or down, or tap it.</span> A knob is not a rating.
      </p>
      <ul className={s.keys}>
        {m.has.jobs > 0 && (
          <li>
            <i data-lamp="job" /> {each}job{m.per > 1 ? 's' : ''} that used it
          </li>
        )}
        {m.has.projects > 0 && (
          <li>
            <i data-lamp="project" /> {each}project{m.per > 1 ? 's' : ''} that used it
          </li>
        )}
        <li>
          <i data-lamp="patch" /> Used in the patch that is set
        </li>
      </ul>
    </>
  )
}

export default function Bank({ m, desk, page, setPage }) {
  const { patch, levels, turn, live } = desk
  const pages = Math.ceil(m.rows.length / 2)
  const inline = pages === 1 && m.free >= 3
  const start = m.patches[0] ? levels : [] // what the page is built with; the loop takes over from there
  const first = useRef(start)
  const shown = m.rows.length - page * 2 >= 2 ? 2 : m.rows.length - page * 2
  return (
    <section className={s.bank} aria-label="Skills" data-rows={m.rows.length} data-inline={inline ? '' : undefined}>
      {pages > 1 && (
        <div className={s.pages} role="group" aria-label="Banks">
          {Array.from({ length: pages }, (_, p) => (
            <button key={p} type="button" aria-pressed={p === page} onClick={() => setPage(p)}>
              <i data-lit={m.strips.some((c) => Math.floor(c.row / 2) === p && levels[c.i] >= TOP / 2) ? '' : undefined} />
              {p * 2 + 2 <= m.rows.length ? `Banks ${p * 2 + 1} and ${p * 2 + 2}` : `Bank ${p * 2 + 1}`}
            </button>
          ))}
        </div>
      )}
      <div className={s.strips} style={{ '--across': m.across }} data-shown={shown} tabIndex={-1}>
        {m.strips.map((c) => (
          <div
            key={c.i}
            className={s.strip}
            data-strip
            data-away={Math.floor(c.row / 2) !== page ? '' : undefined}
            data-starts={c.starts ? '' : undefined}
            data-first={c.col === 0 ? '' : undefined}
            data-last={c.ends ? '' : undefined}
            style={{ '--v': (first.current[c.i] || 0) / TOP, '--col': c.col + 1, '--row': (c.row % 2) + 1, '--all': c.row + 1, '--n': c.i }}
          >
            <div className={s.group}>{c.span > 0 && c.group && <span style={{ '--span': c.span }} data-one={c.span === 1 ? '' : undefined}>{c.group}</span>}</div>
            <span className={s.peak} data-on={patch && patch.id !== 'intro' && patch.on.includes(c.i) ? '' : undefined} aria-hidden="true" />
            <Meter c={c} m={m} />
            <Knob c={c} level={levels[c.i]} turn={turn} live={live} />
            <span className={s.no} aria-hidden="true">
              {c.no}
            </span>
            <p className={s.tape} style={{ '--pen': pen(c.label, 2).toFixed(4) }}>
              <span>{c.label}</span>
            </p>
          </div>
        ))}
        {m.rows.map((n, r) => {
          const last = r === m.rows.length - 1
          if (n === m.across || (last && inline)) return null
          return <div key={r} className={s.blank} aria-hidden="true" data-away={Math.floor(r / 2) !== page ? '' : undefined} style={{ '--from': n + 1, '--row': (r % 2) + 1, '--all': r + 1 }} />
        })}
        {inline && (
          <div className={s.legend} dir="ltr" style={{ '--from': m.across - m.free + 1, '--row': m.rows.length, '--all': m.rows.length }}>
            <Legend m={m} />
          </div>
        )}
      </div>
      <div className={s.strap} dir="ltr" data-spare={inline ? '' : undefined}>
        <Legend m={m} />
      </div>
      {m.shared.length > 0 && (
        <div className={s.shared}>
          {m.shared.map((c) => (
            <p key={c.i}>
              <b>Channel {c.no}</b> {c.carries.join(', ')}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

// the gradients every knob and lamp is filled with
export function Paints() {
  return (
    <svg className={s.paints} width="0" height="0" aria-hidden="true">
      <defs>
        <radialGradient id="md-halo">
          <stop offset="0" stopColor="var(--amber)" stopOpacity=".95" />
          <stop offset=".35" stopColor="var(--amber)" stopOpacity=".42" />
          <stop offset="1" stopColor="var(--amber)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="md-pool">
          <stop offset=".45" stopColor="var(--amber)" stopOpacity=".34" />
          <stop offset=".8" stopColor="var(--amber)" stopOpacity=".13" />
          <stop offset="1" stopColor="var(--amber)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="md-drop">
          <stop offset=".72" stopColor="#000" stopOpacity=".62" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="md-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
        <linearGradient id="md-cap" x1=".2" y1="0" x2=".75" y2="1">
          <stop offset="0" stopColor="#6b7078" />
          <stop offset=".4" stopColor="#3d4148" />
          <stop offset="1" stopColor="#1d1f23" />
        </linearGradient>
      </defs>
    </svg>
  )
}
