// The master section: a lit window, the switch, the large selector, the side rack's button and the output sockets.
import { useEffect, useRef } from 'react'
import { usedIn } from './Bank'
import { count } from './model'
import s from './master.module.css'

const rib = Array.from({ length: 40 }, (_, i) => i * 9)

// the places round the dial: 34 degrees apart, closer when there are many
export const angles = (n) => {
  const step = n > 1 ? Math.min(34, 224 / (n - 1)) : 0
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step)
}

function Selector({ list, at, choose, label }) {
  const el = useRef(null)
  const holding = useRef(false)
  const now = useRef({})
  now.current = { list, at, choose }
  const turn = angles(list.length)

  const toward = (e) => {
    const r = el.current.getBoundingClientRect()
    const x = e.clientX - r.left - r.width / 2
    const y = e.clientY - r.top - r.height / 2
    if (Math.hypot(x, y) < r.width * 0.09) return
    const a = (Math.atan2(x, -y) * 180) / Math.PI
    let near = 0
    turn.forEach((t, i) => Math.abs(t - a) < Math.abs(turn[near] - a) && (near = i))
    if (near !== now.current.at) choose(near)
  }
  const key = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const flip = getComputedStyle(e.currentTarget).direction === 'rtl' ? -1 : 1
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: flip, ArrowLeft: -flip }[e.key]
    const to = step ? at + step : { Home: 0, End: list.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    if (to !== at && list[to]) choose(to)
  }
  useEffect(() => {
    const node = el.current
    let sum = 0
    let last = 0
    let away = 0
    const outside = (e) => {
      if (!node.contains(e.target)) away = e.timeStamp
    }
    const wheel = (e) => {
      if (e.timeStamp - away < 350) return void (away = e.timeStamp)
      e.preventDefault()
      if (e.timeStamp - last > 250) sum = 0
      last = e.timeStamp
      sum += e.deltaY * (e.deltaMode ? 30 : 1)
      if (Math.abs(sum) < 90) return
      const to = now.current.at + Math.sign(sum)
      sum = 0
      if (now.current.list[to]) now.current.choose(to)
    }
    window.addEventListener('wheel', outside, { passive: true })
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.removeEventListener('wheel', outside)
      node.removeEventListener('wheel', wheel)
    }
  }, [])

  return (
    <div className={s.selector}>
      <div
        ref={el}
        className={s.dial}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-activedescendant={at >= 0 ? `md-at-${list[at].id}` : undefined}
        onKeyDown={key}
        onPointerDown={(e) => {
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          holding.current = true
          toward(e)
        }}
        onPointerMove={(e) => holding.current && toward(e)}
        onPointerUp={() => (holding.current = false)}
        onPointerCancel={() => (holding.current = false)}
      >
        {list.map((p, i) => (
          <span key={p.id} id={`md-at-${p.id}`} role="option" aria-selected={i === at} aria-label={[p.title, p.under, p.when].filter(Boolean).join(', ')} className={s.place} style={{ '--a': `${turn[i]}deg` }}>
            <span aria-hidden="true">{p.id === 'intro' ? <i /> : p.no}</span>
          </span>
        ))}
        <svg className={s.face} viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="56" rx="49" ry="46" fill="url(#md-drop)" />
          <g className={s.turns} style={{ '--a': `${turn[Math.max(0, at)]}deg` }}>
            <circle cx="50" cy="50" r="44" className={s.skirt} />
            {rib.map((a) => (
              <path key={a} className={s.rib} d="M50 6.5v6" transform={`rotate(${a} 50 50)`} />
            ))}
          </g>
          <circle cx="50" cy="50" r="44" fill="url(#md-sheen)" />
          <circle cx="50" cy="50" r="35" className={s.collar} />
          <circle cx="50" cy="50" r="32" fill="url(#md-cap)" />
          <circle cx="50" cy="50" r="31.5" className={s.lip} />
          <g className={s.turns} style={{ '--a': `${turn[Math.max(0, at)]}deg` }}>
            <path className={s.index} d="M50 8.5V36" />
          </g>
        </svg>
      </div>
      <button type="button" className={s.step} data-way="back" aria-label="Previous patch" disabled={at <= 0} onClick={() => choose(at - 1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12.5 4.5 7 10l5.5 5.5" />
        </svg>
      </button>
      <button type="button" className={s.step} data-way="on" aria-label="Next patch" disabled={at >= list.length - 1} onClick={() => choose(at + 1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7.5 4.5 13 10l-5.5 5.5" />
        </svg>
      </button>
    </div>
  )
}

export default function Master({ m, desk, side, flip, pick, toStory, openRack }) {
  const { patch, touched, moved, recall } = desk
  const list = m.patches.filter((p) => p.side === side)
  const at = list.findIndex((p) => p.id === patch?.id)
  const works = list.filter((p) => p.id !== 'intro').length
  const one = side === 'jobs' ? 'Job' : patch?.id === 'side' ? 'Side project' : 'Project'
  const kind = patch && (patch.id === 'intro' ? 'Patch' : works > 1 ? `${side === 'jobs' ? 'Job' : 'Project'} ${patch.no} of ${works}` : one)
  const hand = touched !== null ? m.strips[touched] : null
  return (
    <section className={s.master} aria-label="Master">
      {patch && (
        <div className={s.window}>
          <p className={s.kind}>
            {kind}
            {patch.when && <span>{patch.when}</span>}
          </p>
          <p className={s.title} style={{ '--long': patch.title.length }}>
            <span>{patch.title}</span>
          </p>
          <p className={s.line}>{hand ? `${hand.label}: ${usedIn(hand)}` : (patch.id !== 'side' && patch.under) || (patch.on.length ? `${count(patch.on.length, 'skill')} up` : '')}</p>
          <button type="button" className={s.back} hidden={!moved} onClick={() => recall(patch)}>
            Set it back
          </button>
        </div>
      )}
      <a className={s.jump} href="#md-sheet" onClick={toStory} hidden={m.patches.length < 2}>
        Read it on the track sheet
      </a>
      {m.switched && (
        <fieldset className={s.switch} data-at={side}>
          <legend>Patches for</legend>
          <label>
            <input type="radio" name="md-side" checked={side === 'jobs'} onChange={() => flip('jobs')} />
            <span>Jobs</span>
          </label>
          <span className={s.lever} aria-hidden="true" onClick={() => flip(side === 'jobs' ? 'projects' : 'jobs')}>
            <i />
          </span>
          <label>
            <input type="radio" name="md-side" checked={side === 'projects'} onChange={() => flip('projects')} />
            <span>Projects</span>
          </label>
        </fieldset>
      )}
      {list.length > 1 && <Selector list={list} at={at} choose={(i) => pick(list[i])} label={side === 'jobs' ? 'Patch, one for each job' : 'Patch, one for each project'} />}
      {m.schools.length > 0 && (
        <button type="button" className={s.rack} onClick={openRack} aria-haspopup="dialog">
          <i aria-hidden="true" />
          Education rack
        </button>
      )}
      {m.links.length > 0 && (
        <div className={s.out}>
          <h2>Outputs</h2>
          <ul>
            {m.links.map((l, i) => (
              <li key={i}>
                <a href={l.href}>
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <path className={s.nut} d="M20 3.5 34.3 11.7v16.6L20 36.5 5.7 28.3V11.7z" />
                    <circle className={s.ring} cx="20" cy="20" r="11.5" />
                    <circle className={s.hole} cx="20" cy="20" r="7" />
                    <g className={s.plug}>
                      <circle cx="20" cy="20" r="10" />
                      <circle cx="20" cy="20" r="4" />
                    </g>
                  </svg>
                  <span>
                    <b>{l.label}</b>
                    <small>{l.text}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
