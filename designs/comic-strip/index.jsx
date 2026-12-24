import { useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { Ink, Screens } from './Ink'
import Panel, { Art, Balloons, Figure, Mark, Sign, Tail, Thought, Under, WIDE } from './Panel'
import { drawShot, drawTool, FLOOR } from './scenes.js'
import { hash } from './pen.js'
import { describe, write } from './script.js'
import Title from './Title'
import s from './comic.module.css'

const COLORS = { paper: '#f2ecdc', ink: '#111111', red: '#e0483a', blue: '#2f6fb5', yellow: '#f6c945', balloon: '#fffdf6', scarf: '#e0483a' }
const VARS = { balloon: 'white', scarf: 'own' }
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const HEADINGS = { work: 'Work', projects: 'Projects', side: 'Side project', skills: 'Tools of the trade', education: 'Flashback: school' }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// the scalloped edge of a thought, as a border picture that repeats round any length of text
const cloud = (fill, line) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><path fill="${fill}" stroke="${line}" stroke-width="3.2" d="M30 17A16 16 0 0 1 60 17A13.4 13.4 0 1 1 73 30A16 16 0 0 1 73 60A13.4 13.4 0 1 1 60 73A16 16 0 0 1 30 73A13.4 13.4 0 1 1 17 60A16 16 0 0 1 17 30A13.4 13.4 0 1 1 30 17Z"/></svg>`
  )}")`

// ---------- a wide panel: one background, two or three moments of the figure ----------
function Wide({ strip }) {
  const { wide: w, box } = strip
  const [on, setOn] = useState(false)
  const id = useId()
  const art = useMemo(() => drawShot('empty', { setting: w.setting, wall: w.wall, seed: w.seed, reach: WIDE }), [w])
  return (
    <div className={`${s.cell} ${s.boxed}`} style={{ '--d': 12, '--t': 12 }}>
      <div className={`${s.panel} ${s.wide}`} data-panel="" data-thinking={on || undefined}>
        <div className={s.inside}>
          <Art art={art} reach={WIDE} />
          <div className={`${s.words} ${s.long} ${w.thought ? s.marked : ''}`} style={{ '--x': '0px' }}>
            {w.caption && <p className={s.caption}><bdi>{w.caption}</bdi></p>}
            <Sign text={w.sign} />
            <div className={s.beats} style={{ '--n': w.beats.length }}>
              {w.beats.map((b, i) => (
                <div className={s.beat} key={i} style={{ '--x': i === w.beats.length - 1 && i ? '-4px' : '4px' }}>
                  <div className={s.speech}>
                    <Balloons list={b.balloons} />
                    {i === 0 && w.thought && <Thought id={id} text={w.thought} on={on} />}
                  </div>
                  <Figure seed={w.seed + i * 7} pose={b.pose} flip={i === w.beats.length - 1 && i ? -1 : 1} age={w.age} />
                </div>
              ))}
            </div>
          </div>
          {w.thought && <Mark on={on} toggle={() => setOn(!on)} id={id} about={w.sign} />}
        </div>
      </div>
      <Under texts={box.under} tags={box.tags} url={box.url} />
    </div>
  )
}

// ---------- the older jobs, in small round pictures ----------
function Montage({ strip }) {
  return (
    <div className={s.cell} style={{ '--d': 12, '--t': 12 }}>
      <div className={`${s.panel} ${s.montage}`} data-panel="">
        <div className={s.inside}>
          <p className={s.caption}>{strip.caption}</p>
          <ul>
            {strip.montage.map((w, i) => (
              <li key={i}>
                <Vignette w={w} i={i} />
                <h3 dir="auto">{w.url ? <a href={w.url}>{w.name}</a> : w.name}</h3>
                <p dir="auto">{[w.position, w.when].filter(Boolean).join(', ')}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
function Vignette({ w, i }) {
  const art = useMemo(() => drawShot(['setting', 'door', 'road', 'setting', 'burst'][i % 5], { setting: w.setting, wall: ['blue', 'sun', 'red', 'yellow', 'sea'][i % 5], seed: w.seed, age: w.age, reach: 150 }), [w, i])
  const clip = `cs-round-${i}`
  return (
    <svg className={s.vignette} viewBox={`-112 ${FLOOR - 214} 224 214`} aria-hidden="true">
      <clipPath id={clip}>
        <ellipse cx="0" cy={FLOOR - 107} rx="106" ry="101" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Ink ops={art.back} />
        <g className={s.a}><Ink ops={art.a} /></g>
        <g className={s.b}><Ink ops={art.b} /></g>
        <Ink ops={art.front} />
      </g>
      <ellipse cx="0" cy={FLOOR - 107} rx="106" ry="101" style={{ fill: 'none', stroke: 'var(--ink)', strokeWidth: 4 }} />
    </svg>
  )
}

// ---------- skills on a shelf ----------
const Tool = ({ i, seed }) => {
  const ops = useMemo(() => drawTool(i, seed), [i, seed])
  return (
    <svg width="64" height="62" viewBox="-32 -61 64 62" aria-hidden="true">
      <Ink ops={ops} />
    </svg>
  )
}
function Shelf({ strip }) {
  const art = useMemo(() => drawShot('blank', { wall: strip.wall, seed: strip.seed, reach: WIDE }), [strip])
  let k = strip.seed % 10
  return (
    <div className={s.cell} style={{ '--d': 12, '--t': 12 }}>
      <div className={`${s.panel} ${s.wide} ${s.skills}`} data-panel="">
        <div className={s.inside}>
          <Art art={art} reach={WIDE} />
          <div className={s.words} style={{ '--x': '0px' }}>
            <div className={s.pointing}>
              <div className={s.speech}>{strip.balloons.length > 0 && <Balloons list={strip.balloons} />}</div>
              <Figure seed={strip.seed} pose="point" age={3} scale={1.35} w={230} h={230} />
            </div>
            <div className={s.cabinet}>
              {strip.shelf.map((group, i) => (
                <section key={i}>
                  {group.name && <h3><bdi>{group.name}</bdi></h3>}
                  <ul>
                    {group.items.map((item, j) => {
                      k += 3
                      return (
                        <li key={j}>
                          <Tool i={k} seed={hash(item) + j} />
                          <span dir="auto">{item}</span>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- the last panel: the figure looks at the reader ----------
function Last({ strip }) {
  const [on, setOn] = useState(false)
  const id = useId()
  const art = useMemo(() => drawShot('blank', { wall: 'sun', seed: strip.seed, reach: WIDE }), [strip])
  const { links, thought } = strip
  return (
    <div className={s.cell} style={{ '--d': 12, '--t': 12 }}>
      <div className={`${s.panel} ${s.wide} ${s.last} ${links.length || thought ? '' : s.alone}`} data-panel="" data-thinking={on || undefined}>
        <div className={s.inside}>
          <Art art={art} reach={WIDE} />
          {links.length > 0 && <h2 className={s.caption}>Contact</h2>}
          <div className={`${s.words} ${thought ? s.marked : ''}`}>
            <div className={s.speech}>
              {links.length > 0 && (
                <div className={s.balloons}>
                  <div className={`${s.balloon} ${s.links}`}>
                    <ul>
                      {links.map(([k, text, href], i) => (
                        <li key={i}>
                          <a href={href}>
                            <b>{k}</b> <span>{text}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Tail side />
                </div>
              )}
              {thought && <Thought id={id} text={thought} on={on} />}
            </div>
            <div className={s.portrait}>
              <svg className={s.sun} viewBox="0 0 310 310" aria-hidden="true">
                <circle cx="155" cy="155" r="152" style={{ fill: 'var(--paper)' }} />
                <circle cx="155" cy="155" r="152" style={{ fill: 'url(#cs-dRed)' }} />
              </svg>
              <Figure seed={strip.seed} pose="face" age={strip.age} scale={1.75} w={300} h={284} />
            </div>
          </div>
          {thought && <Mark on={on} toggle={() => setOn(!on)} id={id} about="what comes next" />}
        </div>
      </div>
      <Under texts={[strip.more]} />
    </div>
  )
}

function Strip({ strip, sounds }) {
  const wide = strip.wide || strip.montage || strip.shelf || strip.last
  const about = strip.montage
    ? 'Drawing: small round pictures of the figure at earlier jobs.'
    : strip.shelf
      ? 'Drawing: the figure points at a shelf of tools, each with a label.'
      : strip.last
        ? 'Drawing: the figure looks straight out at you and waves.'
        : describe(strip.panels || [strip.wide])
  return (
    <figure className={`${s.strip} ${strip.opening ? s.opening : ''} ${strip.flashback ? s.flashback : ''}`}>
      <figcaption className={s.sr}>{about}</figcaption>
      {strip.wide && <Wide strip={strip} />}
      {strip.montage && <Montage strip={strip} />}
      {strip.shelf && <Shelf strip={strip} />}
      {strip.last && <Last strip={strip} />}
      {!wide && strip.panels.map((p, i) => <Panel key={i} p={p} sounds={sounds} />)}
      {!wide && strip.under.length > 0 && (
        <div className={s.across}>
          <Under texts={strip.under} />
        </div>
      )}
    </figure>
  )
}

// Panels pop in as they come into view, in reading order, and the figures nearest the middle of the
// window take turns to move. The page is complete without any of this.
function useStage(root) {
  useBrowserLayout(() => {
    const el = root.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = () => {}
    const start = () => {
      stop()
      if (still.matches || !('IntersectionObserver' in window)) return
      const panels = [...el.querySelectorAll('[data-panel]')]
      const order = new Map(panels.map((p, i) => [p, i]))
      const timers = new Set()
      const later = (fn, ms) => {
        const t = setTimeout(() => (timers.delete(t), fn()), ms)
        timers.add(t)
      }
      let free = performance.now() + 1250 // the title first
      const show = (p) => p.setAttribute('data-on', '')
      el.setAttribute('data-live', '')
      const pop = new IntersectionObserver(
        (entries) => {
          const now = performance.now()
          const due = entries.filter((e) => e.isIntersecting || e.boundingClientRect.bottom < 0).sort((a, b) => order.get(a.target) - order.get(b.target))
          for (const e of due) {
            pop.unobserve(e.target)
            if (!e.isIntersecting) {
              show(e.target)
              continue
            }
            free = Math.max(free, now)
            later(() => show(e.target), free - now)
            free += 140
          }
        },
        { rootMargin: '0px 0px -8% 0px' }
      )
      const middle = new Set()
      const centre = new IntersectionObserver((entries) => entries.forEach((e) => middle[e.isIntersecting ? 'add' : 'delete'](e.target)), { rootMargin: '-46% 0px -46% 0px' })
      panels.forEach((p) => (pop.observe(p), centre.observe(p)))
      let acting = null
      const turn = () => {
        const row = [...middle].sort((a, b) => order.get(a) - order.get(b))
        const next = row[(row.indexOf(acting) + 1) % row.length] || null
        if (next !== acting) {
          acting?.removeAttribute('data-act')
          next?.setAttribute('data-act', '')
          acting = next
        }
        later(turn, 1500)
      }
      later(turn, 1500)
      // nobody should tab to a panel they cannot see
      const focus = (e) => e.target.closest?.('[data-panel]')?.setAttribute('data-on', '')
      el.addEventListener('focusin', focus)
      stop = () => {
        timers.forEach(clearTimeout)
        pop.disconnect()
        centre.disconnect()
        el.removeEventListener('focusin', focus)
        el.removeAttribute('data-live')
        panels.forEach((p) => (p.removeAttribute('data-on'), p.removeAttribute('data-act')))
        stop = () => {}
      }
    }
    start()
    still.addEventListener('change', start)
    return () => {
      still.removeEventListener('change', start)
      stop()
    }
  }, [root])
}

export default function ComicStrip({ resume, settings }) {
  const root = useRef(null)
  const [hold, setHold] = useState(false)
  const m = useMemo(() => write(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const set = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [`--${VARS[k] || k}`, HEX.test(set[k]) ? set[k] : v]))
  }, [settings])
  const page = useMemo(() => ({ ...colors, '--cloud': cloud(colors['--white'], colors['--ink']) }), [colors])
  const sounds = settings?.sounds !== false
  useStage(root)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors['--paper']
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // strips in groups, one for each part of the résumé
  const groups = []
  for (const strip of m.strips) {
    const last = groups[groups.length - 1]
    if (last && last.section === strip.section) last.strips.push(strip)
    else groups.push({ section: strip.section, strips: [strip] })
  }
  return (
    <div ref={root} className={`${fontVars} ${s.page}`} style={page} dir={m.rtl ? 'rtl' : undefined} data-hold={hold || undefined}>
      <noscript>
        <style>{`.${s.speech}{display:flex!important;flex-direction:column;align-items:stretch}.${s.thought}{visibility:visible!important;align-self:center}.${s.mark},.${s.hold}{display:none!important}`}</style>
      </noscript>
      <Screens />
      <main className={s.sheet}>
        <Title name={m.name} label={m.label} />
        {groups.map(({ section, strips }) => (
          <section key={section} className={s.group} aria-label={section === 'about' ? 'About' : undefined}>
            {HEADINGS[section] && (
              <h2 className={s.heading}>
                <span dir="ltr" data-l={HEADINGS[section]}>{HEADINGS[section]}</span>
              </h2>
            )}
            {strips.map((strip) => (
              <Strip key={strip.id} strip={strip} sounds={sounds} />
            ))}
          </section>
        ))}
        <footer className={s.foot}>
          <p className={s.continued}>
            <span dir="ltr" data-l="To be continued…">To be continued…</span>
          </p>
          <button type="button" className={s.hold} aria-pressed={hold} onClick={() => setHold(!hold)}>
            Hold the drawings still
          </button>
        </footer>
      </main>
    </div>
  )
}
