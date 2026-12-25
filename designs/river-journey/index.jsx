import { useEffect, useMemo, useRef } from 'react'
import { hash, survey } from './course'
import { drawLand, drawOver, drawSmall, drawWater } from './draw'
import { fonts } from './fonts'
import { build } from './model'
import { Band, Entry, Fan, Label, Link, Paragraphs, Quay, Stream } from './parts'
import { startWater } from './water'
import s from './river.module.css'

export default function RiverJourney({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const root = useRef(null)
  const land = useRef(null)
  const water = useRef(null)
  const over = useRef(null)
  const canvas = useRef(null)
  const leaf = useRef(null)
  const inset = useRef(null)
  const { spring, runs, skills, contact, words: w, colors: c, stops } = m
  const delta = skills.length > 1

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = c.land
    return () => {
      document.body.style.background = before
    }
  }, [c.land])

  // The river is drawn round the words, so it is drawn again whenever they come to stand somewhere else.
  useEffect(() => {
    const el = root.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const seed = hash(m.seed)
    let stop = null
    let frame = 0
    let was = ''
    const lay = () => {
      frame = 0
      // where every block of words stands: a font that arrives late can move them without changing the page's height
      const top = el.getBoundingClientRect().top
      const now = [el.clientWidth, el.offsetHeight, calm.matches, ...[...el.querySelectorAll('[data-keep]')].map((n) => n.getBoundingClientRect()).map((r) => `${Math.round(r.top - top)}+${Math.round(r.height)}`)].join()
      if (now === was || !el.clientWidth) return
      was = now
      stop?.()
      stop = null
      const g = survey(el, seed)
      for (const svg of [land.current, water.current, over.current]) {
        svg.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`)
        svg.setAttribute('width', g.W)
        svg.setAttribute('height', g.H)
      }
      const { over: built, eddies } = drawOver(g, c, (wide) => (g.narrow ? (wide >= 30 ? 13 : 0) : wide >= 46 ? Math.min(34, 13 + wide * 0.09) : 0))
      land.current.innerHTML = drawLand(g, c)
      water.current.innerHTML = drawWater(g, c)
      over.current.innerHTML = built
      if (inset.current) {
        const small = inset.current.querySelector('svg')
        small.setAttribute('viewBox', `${g.col.x - 90} 0 ${g.col.w + 180} ${g.H}`)
        small.firstChild.setAttribute('d', drawSmall(g))
        for (const { id, y } of g.stops) inset.current.querySelector(`[data-to="${CSS.escape(id)}"]`)?.style.setProperty('--y', `${((y + 30) / g.H) * 100}%`)
      }
      el.dataset.live = ''
      stop = startWater({ root: el, canvas: canvas.current, leaf: leaf.current, g, colors: c, eddies, still: calm.matches, wantLeaf: m.leaf && !calm.matches })
    }
    const later = () => (frame ||= requestAnimationFrame(lay))
    lay()
    const watch = new ResizeObserver(later)
    watch.observe(el)
    el.querySelectorAll('[data-keep]').forEach((n) => watch.observe(n))
    calm.addEventListener('change', later)
    document.fonts?.addEventListener('loadingdone', later)
    return () => {
      document.fonts?.removeEventListener('loadingdone', later)
      cancelAnimationFrame(frame)
      watch.disconnect()
      calm.removeEventListener('change', later)
      stop?.()
      delete el.dataset.live
    }
  }, [m, c])

  // which reach is on the screen: the frame on the small river, and the stop that is marked in it
  useEffect(() => {
    const el = root.current
    let frame = 0
    const look = () => {
      frame = 0
      const b = el.getBoundingClientRect()
      const high = window.innerHeight
      inset.current?.style.setProperty('--at', `${(Math.max(0, -b.top) / b.height) * 100}%`)
      inset.current?.style.setProperty('--part', `${Math.min(100, (high / b.height) * 100)}%`)
      const marks = [...el.querySelectorAll('[data-stop]')]
      const end = -b.top + high >= b.height - 4
      const here = end ? marks[marks.length - 1] : marks.filter((n) => (n.querySelector('[data-text]') || n).getBoundingClientRect().top < high * 0.5).pop() || marks[0]
      inset.current?.querySelectorAll('a').forEach((a) => (a.dataset.to === here?.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')))
    }
    const later = () => (frame ||= requestAnimationFrame(look))
    look()
    window.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', later)
      window.removeEventListener('resize', later)
    }
  }, [m])

  const go = (e, id) => {
    const to = document.getElementById(id)
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    to.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
    to.focus({ preventScroll: true })
  }

  // the words change sides at every bend; the first ones stand at the start of the line
  const side = (i) => (i % 2 ? 'end' : 'start')
  const vars = { '--land': c.land, '--river': c.river, '--deep': c.deep, '--bank': c.bank, '--sand': c.sand, '--ink': c.ink }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={vars} dir={m.dir} data-f={m.f}>
      <nav ref={inset} className={s.inset} aria-label={w.stages}>
        <div className={s.map} aria-hidden="true">
          <svg preserveAspectRatio="none">
            <path />
          </svg>
          <i />
        </div>
        <ol>
          {stops.map((x, i) => (
            <li key={x.id}>
              <a href={`#${x.id}`} data-to={x.id} style={{ '--y': `${((i + 0.5) / stops.length) * 100}%` }} onClick={(e) => go(e, x.id)}>
                <span>{x.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <svg ref={land} className={s.sheet} aria-hidden="true" />
      <svg ref={water} className={s.sheet} aria-hidden="true" />
      <canvas ref={canvas} className={s.water} aria-hidden="true" />
      <svg ref={over} className={`${s.sheet} ${s.over}`} aria-hidden="true" />
      <svg ref={leaf} className={s.leaf} viewBox="-16 -16 32 32" aria-hidden="true">
        <path d="M0 -13C8 -7 8 4 0 11C-8 4 -8 -7 0 -13Z" />
        <path d="M0 -10V15M0 -4L4 -7M0 1L5 -2M0 -4L-4 -7M0 1L-5 -2M0 6L4 3M0 6L-4 3" />
      </svg>

      <main className={s.column} data-column="">
        <header id="spring" className={`${s.run} ${s.spring}`} data-run="" data-stop="" data-side={side(0)} data-f0="0" data-f1="0" tabIndex={-1}>
          <Band f0={0} f1={0} side={side(0)} first />
          <div className={s.text} data-text="">
            <h1 className={s.name} style={{ '--n': spring.size }} data-long={spring.long || undefined} data-keep="">
              {spring.name}
            </h1>
            {(spring.label || spring.where) && (
              <p className={s.role} data-keep="">
                {spring.label && <Label>{spring.label}</Label>}
                {spring.where && <Label>{spring.where}</Label>}
              </p>
            )}
            {spring.line && (
              <p className={s.line} data-keep="" data-line="">
                {spring.line}
              </p>
            )}
          </div>
        </header>

        {runs.map((r, i) => (
          <section
            key={r.id}
            id={r.id}
            className={s.run}
            data-run=""
            data-stop=""
            data-side={side(i + 1)}
            data-f0={r.f0}
            data-f1={r.f1}
            data-years={r.years || undefined}
            style={{ '--f0': i ? runs[i - 1].f1 : 0, '--f1': r.f0 }}
            tabIndex={-1}
            aria-label={r.title ? undefined : r.stop}
            aria-labelledby={r.title ? `${r.id}-title` : undefined}
          >
            <Band f0={r.f0} f1={r.f1} side={side(i + 1)} />
            <div className={s.text} data-text="">
              {r.title && (
                <h2 id={`${r.id}-title`} className={s.title} data-keep="">
                  <Label>{r.title}</Label>
                </h2>
              )}
              {r.type === 'about' && (
                <div className={s.prose} data-keep="">
                  <Paragraphs of={r.text} />
                  {r.why.length > 0 && (
                    <>
                      <h3 className={s.small}>
                        <Label>{w.why}</Label>
                      </h3>
                      <Paragraphs of={r.why} />
                    </>
                  )}
                </div>
              )}
              {r.type === 'items' && r.items.map((x, n) => <Entry key={n} of={x} words={w} n={n} />)}
              {r.type === 'streams' && (
                <>
                  {r.note && (
                    <p className={s.note} data-keep="">
                      <bdi>{r.note}</bdi>
                    </p>
                  )}
                  {r.streams.map((x, n) => (
                    <Stream key={n} of={x} words={w} n={n} level={3} />
                  ))}
                </>
              )}
              {r.type === 'notes' && (
                <>
                  {r.list.map((x, n) => (
                    <div key={n} className={s.quiet} data-keep="">
                      <h3 className={s.small}>
                        <Label>{x.title}</Label>
                      </h3>
                      <Paragraphs of={x.text} />
                    </div>
                  ))}
                  {r.pond && (
                    <>
                      <div className={s.pond} data-pond="" aria-hidden="true" />
                      <div className={s.quiet} data-keep="">
                        <h3 className={s.small}>
                          <Label>{w.side}</Label>
                        </h3>
                        <p className={s.sideName}>{r.pond.url ? <Link href={r.pond.url}>{r.pond.title}</Link> : r.pond.title}</p>
                        <Paragraphs of={r.pond.text} />
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        ))}

        {skills.length > 0 && (
          <section
            id="skills"
            className={delta ? s.delta : `${s.run} ${s.single}`}
            data-stop=""
            data-run={delta ? undefined : ''}
            data-f0={delta ? undefined : m.f}
            data-f1={delta ? undefined : m.f}
            data-side={delta ? undefined : side(runs.length + 1)}
            data-mouth={delta ? '' : undefined}
            style={{ '--f0': m.f, '--f1': m.f, '--n': skills.length > 4 ? 3 : skills.length }}
            tabIndex={-1}
            aria-labelledby="skills-title"
          >
            {delta && <Fan f={m.f} side={side(runs.length)} n={skills.length > 4 ? 3 : skills.length} />}
            {!delta && <Band f0={m.f} f1={m.f} side={side(runs.length + 1)} />}
            <div className={delta ? s.fan : s.text} data-text={delta ? undefined : ''}>
              <h2 id="skills-title" className={s.title} data-keep="">
                <Label>{w.skills}</Label>
              </h2>
              {!delta && <Group of={skills[0]} />}
            </div>
            {delta && (
              <div className={s.groups}>
                {skills.map((x, i) => (
                  <div key={i} className={s.group} data-channel={i < (skills.length > 4 ? 3 : skills.length) ? '' : undefined}>
                    <div className={s.branch} data-branch={x.name} aria-hidden="true" />
                    <Group of={x} />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* without a delta the river needs one last reach to come to the coast */}
        {!delta && <div className={s.reach} style={{ '--f1': m.f }} aria-hidden="true" />}

        <section id="contact" className={s.sea} data-sea="" data-open={contact.length ? undefined : ''} data-stop="" tabIndex={-1} aria-labelledby={contact.length ? 'contact-title' : undefined} aria-label={!contact.length && m.next.length ? w.next : undefined}>
          {contact.length > 0 && <Quay list={contact} title={w.contact} />}
          {m.next.length > 0 && (
            <div className={s.next} data-calm="">
              <h2 className={s.small}>
                <Label>{w.next}</Label>
              </h2>
              <Paragraphs of={m.next} />
            </div>
          )}
          <p className={s.key} data-calm="">
            <bdi>
              {w.key} <span className={s.touch}>{w.touch}</span>
            </bdi>
          </p>
        </section>
      </main>
    </div>
  )
}

function Group({ of }) {
  return (
    <div className={s.kind} data-keep="">
      <h3>
        <Label>{of.name}</Label>
      </h3>
      {of.keywords.length > 0 && (
        <ul>
          {of.keywords.map((k, n) => (
            <li key={n}>{k}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
