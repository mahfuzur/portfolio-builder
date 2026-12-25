import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Cross, Panel, Preview, Sheet } from './Case'
import { fonts } from './fonts'
import { createLamp } from './lamp'
import { isLatin, model } from './model'
import s from './dark.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'panel', 'border', 'text', 'muted', 'lamp']
const EASE = 'cubic-bezier(.5,.05,.12,1)'
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Runs while the page is still being read, before anything is drawn: with scripts the cases are closed and
// the screen starts dark. If the rest of the scripts never arrive, everything is shown again.
const BOOT = `(function(r){r.setAttribute('data-js','');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)r.setAttribute('data-first','');setTimeout(function(){if(!r.hasAttribute('data-ready')){r.removeAttribute('data-js');r.removeAttribute('data-first')}},8000)})(document.currentScript.parentNode)`

/* ---------- the name, a letter at a time ---------- */

// Scripts whose letters join or stack are revealed a word at a time.
const JOINED = /[\u0590-\u109f\u1780-\u17ff]/
const nameParts = (name) => name.split(/(?<=[\s-])/).filter(Boolean)
// what the stylesheet needs to know to size it
const nameSize = (name) => ({
  '--longest': Math.min(20, Math.max(5, ...nameParts(name).map((p) => p.trim().length))),
  '--chars': Math.max(8, name.length),
})
function Name({ name }) {
  const parts = nameParts(name)
  return (
    <h1 className={s.name}>
      <span className={s.sr}>{name}</span>
      <span aria-hidden="true">
        {parts.map((w, i) => {
          const word = w.trim()
          const bits = JOINED.test(word) ? [word] : word.match(/\P{M}\p{M}*/gu) || [word]
          return (
            <span key={i}>
              <span className={word.length <= 16 ? s.word : undefined}>
                {bits.map((b, j) => (
                  <span key={j} className={s.letter} data-letter="">
                    {b}
                  </span>
                ))}
              </span>
              {/\s$/.test(w) && ' '}
            </span>
          )
        })}
      </span>
    </h1>
  )
}

/* ---------- a scene's label row ---------- */
const Labels = ({ no, kind, when }) => (
  <p className={s.labels}>
    <span>{no}</span>
    <span>{kind}</span>
    <span>{when && <bdi>{when}</bdi>}</span>
  </p>
)

export default function DarkPremium({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [open, setOpen] = useState(null) // { id, swap }
  const [study, setStudy] = useState(null)
  const rootRef = useRef(null)
  const lamp = useRef(null)
  const origin = useRef(null) // the preview the open case grew from
  const back = useRef(null) // what takes the focus after closing
  const closing = useRef(false)
  const atContact = useRef(false)
  const openRef = useRef(null)
  openRef.current = open

  const vars = useMemo(() => {
    const v = {}
    for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) v[`--${k}`] = settings.colors[k]
    return v
  }, [settings])

  // Whatever is open is what is lit. With nothing open the contact panel holds the lamp while it is in view.
  const aim = useCallback(() => {
    const root = rootRef.current
    if (!root || !lamp.current) return
    const target =
      (openRef.current && !closing.current && root.querySelector(`#${openRef.current.id}-case`)) ||
      root.querySelector('[data-study-open]') ||
      (atContact.current && root.querySelector('[data-contact]'))
    if (target) lamp.current.hold(target)
    else lamp.current.release()
  }, [])

  useIsoLayoutEffect(() => {
    const root = rootRef.current
    const first = !reduced() && window.scrollY < 40
    root.setAttribute('data-js', '')
    root.setAttribute('data-ready', '')
    root.toggleAttribute('data-first', first)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root).getPropertyValue('--ground')

    let gone = false
    if (!reduced())
      Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 700))]).then(() => {
        if (gone) return
        lamp.current = createLamp(root, { rtl: m.rtl, first, onFirstDone: () => root.removeAttribute('data-first') })
        aim()
      })

    const contact = root.querySelector('[data-contact]')
    const seen = new IntersectionObserver(
      ([e]) => {
        atContact.current = e.isIntersecting
        aim()
      },
      { threshold: 0.6 }
    )
    if (contact) seen.observe(contact)
    // the scene in the middle of the window: with reduced motion its panel keeps the still highlight
    const middle = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-active', e.isIntersecting)), { rootMargin: '-49% 0px -49% 0px' })
    root.querySelectorAll('[data-scene]').forEach((x) => middle.observe(x))
    return () => {
      gone = true
      lamp.current?.destroy()
      lamp.current = null
      seen.disconnect()
      middle.disconnect()
      document.body.style.background = before
    }
  }, [m, aim])

  /* ---------- opening and closing ---------- */

  const sheetOf = (id) => rootRef.current.querySelector(`#${id}-case`)

  // The case grows from the rectangle of its preview, and its drawing travels with it. Played backwards to close.
  const grow = (sheet, from, reverse, now) => {
    const anims = []
    const to = now || sheet.getBoundingClientRect()
    if (!from.width || reduced()) return anims
    const inner = sheet.querySelector('[data-inner]')
    const art = sheet.querySelector('[data-artbox]')
    const ms = reverse ? 640 : 950
    const how = { duration: ms, easing: reverse ? 'cubic-bezier(.5,.05,.2,1)' : EASE, fill: 'both' }
    const play = (el, a, b, o) => anims.push(el.animate(reverse ? [b, a] : [a, b], { ...how, ...o }))
    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, right: 'auto', bottom: 'auto' })
    const w = inner.getBoundingClientRect().width
    const still = { width: `${w}px` }
    const a = art?.parentNode.getBoundingClientRect()
    play(sheet, box(from), box(to))
    anims.push(inner.animate([still, still], how))
    if (art) {
      const scroller = sheet.querySelector('[data-scroll]')
      const drawn = origin.current?.querySelector('svg')
      if (drawn && a.bottom > to.top)
        play(
          art,
          { left: `${to.left - a.left}px`, top: `${to.top - a.top}px`, width: `${from.width}px`, height: `${from.height}px` },
          { left: '0px', top: '0px', width: `${a.width}px`, height: `${a.height}px` }
        )
      else play(art, { opacity: 0 }, { opacity: 1 })
      if (!reverse) scroller.scrollTop = 0
    }
    sheet.querySelectorAll('[data-fade], [data-close]').forEach((el, i) => {
      if (reverse) anims.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'both' }))
      else anims.push(el.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 600, delay: 420 + i * 70, easing: 'ease-out', fill: 'both' }))
    })
    return anims
  }

  const running = useRef([])
  const settle = () => {
    running.current.forEach((a) => a.cancel())
    running.current = []
  }

  const openCase = useCallback((id, el) => {
    if (openRef.current || closing.current) return
    origin.current = el
    back.current = el
    setOpen({ id, swap: false })
  }, [])

  const close = useCallback(() => {
    const now = openRef.current
    if (!now || closing.current) return
    closing.current = true
    const sheet = sheetOf(now.id)
    const from = origin.current?.getBoundingClientRect()
    const at = sheet.getBoundingClientRect() // it may still be growing
    settle()
    aim()
    rootRef.current.setAttribute('data-closing', '')
    const anims = from ? grow(sheet, from, true, at) : []
    running.current = anims
    const done = () => {
      closing.current = false
      rootRef.current?.removeAttribute('data-closing')
      setOpen(null)
    }
    if (anims.length) anims[0].finished.then(done, () => {})
    else done()
  }, [aim])

  // from one open case straight to another: the panel stays, the page behind moves to the new case's scene
  const go = useCallback((id) => {
    if (closing.current) return
    const el = rootRef.current.querySelector(`[data-opener="${id}"]`)
    if (!el) return
    settle()
    origin.current?.removeAttribute('data-away')
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    origin.current = el
    back.current = el
    setOpen({ id, swap: true })
  }, [])

  useIsoLayoutEffect(() => {
    if (!open) return
    const sheet = sheetOf(open.id)
    const from = origin.current
    running.current = open.swap
      ? reduced()
        ? []
        : [...sheet.querySelectorAll('[data-fade], [data-artbox]')].map((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: i * 50, fill: 'backwards' }))
      : grow(sheet, from.getBoundingClientRect(), false)
    // once it is open nothing holds the sizes, so a resize lays it out afresh
    const mine = running.current
    Promise.all(mine.map((a) => a.finished)).then(
      () => running.current === mine && settle(),
      () => {}
    )
    from.setAttribute('data-away', '')
    sheet.querySelector('h2').focus({ preventScroll: true })
    aim()

    const html = document.documentElement
    const was = [html.style.overflow, html.style.paddingInlineEnd]
    const bar = window.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    if (bar > 0) html.style.paddingInlineEnd = `${bar}px`
    return () => {
      from.removeAttribute('data-away')
      ;[html.style.overflow, html.style.paddingInlineEnd] = was
    }
  }, [open, aim])

  useEffect(() => {
    if (open || !back.current) return
    settle()
    back.current.focus({ preventScroll: true })
    back.current = null
    aim()
  }, [open, aim])

  useEffect(aim, [study, aim])

  /* ---------- keys: arrows between scenes, Enter opens, Escape closes ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'Escape') {
        if (openRef.current) close()
        else setStudy(null)
        return
      }
      if (openRef.current) return
      const scenes = [...rootRef.current.querySelectorAll('[data-scene]')]
      const H = window.innerHeight
      const boxes = scenes.map((x) => x.getBoundingClientRect())
      let at = 0
      boxes.forEach((b, i) => {
        if (b.top <= H * 0.45) at = i
      })
      if (e.key === 'Enter' && (e.target === document.body || e.target === document.documentElement)) {
        scenes[at].querySelector('[data-start], [data-opener]')?.click()
        return
      }
      const by = { ArrowDown: 1, ArrowUp: -1, ArrowRight: m.rtl ? -1 : 1, ArrowLeft: m.rtl ? 1 : -1 }[e.key]
      if (!by) return
      // a scene taller than the window scrolls as usual until its end is reached
      if (by > 0 && boxes[at].bottom > H + 12 && e.key === 'ArrowDown') return
      if (by < 0 && boxes[at].top < -12 && e.key === 'ArrowUp' && boxes[at].height > H + 12) return
      const to = by < 0 && boxes[at].top < -12 ? at : at + by
      if (!scenes[to]) return
      e.preventDefault()
      scenes[to].scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' })
      const el = scenes[to].querySelector('[data-start], [data-opener], a, button')
      if (el) el.focus({ preventScroll: true })
      else document.activeElement?.blur?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [m, close])

  const busy = Boolean(open)
  const isOpen = (id) => open?.id === id
  const sheet = (c, own) => <Sheet key={c.id} c={c} open={isOpen(c.id)} own={own} onClose={close} onGo={go} rtl={m.rtl} />
  let side = 0

  return (
    <div ref={rootRef} className={`${fonts} ${s.root}`} dir={m.rtl ? 'rtl' : undefined} style={vars} data-busy={busy ? '' : undefined} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className={s.air} aria-hidden="true">
        <i data-beam="" />
      </div>

      <main>
        {/* the opening */}
        <section className={`${s.scene} ${s.hero}`} data-scene="" data-bare={m.latest ? undefined : ''} data-quiet={m.sentence || m.profile ? undefined : ''} data-long={m.name.length > 20 ? '' : undefined} style={nameSize(m.name)}>
          <div className={s.stage} inert={busy}>
            <p className={s.labels} data-wipe="">
              <span>{m.label}</span>
              <span>{m.where}</span>
              <span>{m.hasContact && <a href="#contact">Contact</a>}</span>
            </p>
            <Name name={m.name} />
            <div className={s.intro}>
              {m.sentence && (
                <p className={isLatin(m.sentence) ? s.sentence : `${s.sentence} ${s.sentenceSans}`} data-long={m.sentence.length > 110 ? '' : undefined} data-wipe="">
                  <bdi>{m.sentence}</bdi>
                </p>
              )}
              {m.profile && (
                <div data-wipe="">
                  <Panel
                    as="button"
                    type="button"
                    className={s.pill}
                    data-start=""
                    data-opener="profile"
                    aria-expanded={isOpen('profile')}
                    aria-controls="profile-case"
                    onClick={(e) => openCase('profile', e.currentTarget)}
                  >
                    Profile <Cross />
                  </Panel>
                </div>
              )}
            </div>
            {m.latest && (
              <div className={s.rest} data-wipe="">
                <div className={s.object}>
                  <Preview c={m.latest} hero={!m.solo} open={isOpen(m.latest.id)} onOpen={openCase} rtl={m.rtl} />
                </div>
                <div className={s.plinth}>
                  <Panel className={s.slab} />
                  <Panel className={s.pedestal}>
                    <span className={s.plaque}>
                      <small>Latest work</small>
                      <b>
                        <bdi>{m.latest.title}</bdi>
                      </b>
                      <small>
                        <bdi>{m.latest.when || (m.solo && m.latest.kind === 'job' ? m.latest.line : '')}</bdi>
                      </small>
                    </span>
                  </Panel>
                </div>
              </div>
            )}
          </div>
          {m.profile && sheet(m.profile, true)}
          {m.solo && sheet(m.latest, true)}
        </section>

        {m.scenes.map((x) => {
          if (x.type === 'case')
            return (
              <section key={x.id} className={s.scene} data-scene="" data-side={side++ % 2 ? 'end' : 'start'} aria-labelledby={`${x.id}-name`}>
                <div className={s.stage} inert={busy}>
                  <Labels {...x} />
                  <div className={s.box}>
                    <Preview c={x.c} open={isOpen(x.id)} onOpen={openCase} rtl={m.rtl} />
                    <h2 id={`${x.id}-name`} className={s.title}>
                      <bdi>{x.c.title}</bdi>
                    </h2>
                    {x.c.line && (
                      <p className={s.line}>
                        <bdi>{x.c.line}</bdi>
                      </p>
                    )}
                  </div>
                </div>
                {sheet(x.c)}
              </section>
            )
          if (x.type === 'index')
            return (
              <section key={x.id} className={`${s.scene} ${x.rows.length > 5 ? s.loose : s.compact}`} data-scene="" aria-labelledby="index-name">
                <div className={s.stage} inert={busy}>
                  <Labels {...x} />
                  <h2 id="index-name" className={s.title}>
                    Everything else
                  </h2>
                </div>
                <ul className={s.rows}>
                  {x.rows.map((c) => {
                    const can = c.blocks.length > 0
                    const inside = (
                      <span className={s.row}>
                        <b>
                          <bdi>{c.title}</bdi>
                        </b>
                        <span>{c.line && <bdi>{c.line}</bdi>}</span>
                        <small>{c.kindLabel}</small>
                        <small>{c.when && <bdi>{c.when}</bdi>}</small>
                        {can ? <Cross /> : <i />}
                      </span>
                    )
                    return (
                      <li key={c.id}>
                        <div inert={busy}>
                          {can ? (
                            <Panel as="button" type="button" data-opener={c.id} aria-expanded={isOpen(c.id)} aria-controls={`${c.id}-case`} onClick={(e) => openCase(c.id, e.currentTarget)}>
                              {inside}
                            </Panel>
                          ) : (
                            <Panel>{inside}</Panel>
                          )}
                        </div>
                        {sheet(c)}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          if (x.type === 'skills')
            return (
              <section key={x.id} className={`${s.scene} ${s.loose}`} data-scene="" aria-labelledby="skills-name">
                <div className={s.stage} inert={busy}>
                  <Labels {...x} />
                  <h2 id="skills-name" className={s.title}>
                    Skills
                  </h2>
                  <div className={s.matrix}>
                    <i className={s.edge} data-lit="" aria-hidden="true" />
                    {x.groups.map((g, i) => (
                      <div key={i} className={s.group} data-bare={g.name ? undefined : ''}>
                        {g.name && <h3>{g.name}</h3>}
                        <ul>
                          {g.cells.map((c) => (
                            <li key={c.id}>
                              {c.used ? (
                                <button type="button" className={s.cell} data-opener={c.id} aria-expanded={isOpen(c.id)} aria-controls={`${c.id}-case`} onClick={(e) => openCase(c.id, e.currentTarget)}>
                                  <span>{c.title}</span>
                                  <small>
                                    {c.used} {c.used === 1 ? 'case' : 'cases'} <Cross />
                                  </small>
                                </button>
                              ) : (
                                <span className={s.cell}>
                                  <span>{c.title}</span>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
                {x.groups.flatMap((g) => g.cells).map((c) => sheet(c, true))}
              </section>
            )
          if (x.type === 'education')
            return (
              <section key={x.id} className={`${s.scene} ${s.compact}`} data-scene="" aria-labelledby="education-name">
                <div className={s.stage} inert={busy}>
                  <Labels {...x} />
                  <h2 id="education-name" className={s.title}>
                    Education
                  </h2>
                  <ul className={s.rows}>
                    {x.rows.map((r) => {
                      const can = Boolean(r.subject || r.url)
                      const on = study === r.id
                      const inside = (
                        <span className={s.row} data-two="">
                          <b>{r.title}</b>
                          <small>{r.when && <bdi>{r.when}</bdi>}</small>
                          {can ? <Cross /> : <i />}
                        </span>
                      )
                      return (
                        <li key={r.id}>
                          <div className={s.panel} data-study={can ? '' : undefined} data-study-open={on ? '' : undefined}>
                            <i className={s.edge} data-lit="" aria-hidden="true" />
                            <div className={s.face}>
                              <i className={s.pool} aria-hidden="true" />
                              {can ? (
                                <button type="button" data-opener={r.id} aria-expanded={on} aria-controls={`${r.id}-notes`} onClick={() => setStudy(on ? null : r.id)}>
                                  {inside}
                                </button>
                              ) : (
                                inside
                              )}
                              {can && (
                                <div className={s.fold} id={`${r.id}-notes`} data-open={on ? '' : undefined}>
                                  <div>
                                    <div className={s.notes}>
                                      {r.subject && <p className={isLatin(r.subject) ? s.lead : s.leadSans}>{r.subject}</p>}
                                      {r.type && <p>{r.type}</p>}
                                      {r.url && (
                                        <p>
                                          <a href={r.url}>{r.link}</a>
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </section>
            )
          return (
            <section key={x.id} id="contact" className={`${s.scene} ${s.last}`} data-scene="" aria-labelledby="contact-name">
              <div className={s.stage} inert={busy}>
                <Labels {...x} />
                <div className={`${s.panel} ${s.contact}`} data-contact="">
                  <i className={s.edge} data-lit="" aria-hidden="true" />
                  <div className={s.face}>
                    <i className={s.pool} aria-hidden="true" />
                    <h2 id="contact-name" className={s.title}>
                      Contact
                    </h2>
                    {x.next && (
                      <div className={s.next}>
                        <h3>Wanted next</h3>
                        <p className={isLatin(x.next) && x.next.length <= 240 ? s.sentence : `${s.sentence} ${s.sentenceSans}`}><bdi>{x.next}</bdi></p>
                      </div>
                    )}
                    <ul className={s.ways}>
                      {[x.main, ...x.links].map((l, i) => (
                        <li key={i}>
                          <a href={l.href}>
                            <small>{l.label}</small>
                            <span>{l.text}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          )
        })}
      </main>

      <div className={s.shade} aria-hidden="true" />
      <div className={s.film} aria-hidden="true" />
    </div>
  )
}
