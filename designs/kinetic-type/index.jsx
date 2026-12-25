import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Fact from './Facts'
import Panel from './Panel'
import { createType } from './engine'
import { fontVars } from './fonts'
import { model } from './model'
import { makeTrack, share, stopAt } from './track'
import { breakInTwo, isRtl, letters } from './words'
import s from './kinetic.module.css'

const GROUND = { vermilion: '#ff4a1c', yellow: '#e8ff3a', cobalt: '#2440ff' }
const FONTS_LATE = 2500 // ms to wait for the headline face before going on without it
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

const pad = (n) => (n > 0 ? n : 0)

// "1 to 4 of 15" for a page of facts
const range = (section, page) => {
  const of = section.blocks.filter((b) => b.from !== undefined).length
  if (!of) return ''
  const a = section.blocks[page[0]].from + 1
  const b = section.blocks[page[page.length - 1]].from + 1
  return a === b ? `${a} of ${of}` : `${a}–${b} of ${of}`
}

export default function KineticType({ resume, settings }) {
  const { sections, ground } = useMemo(() => model(resume, settings), [resume, settings])
  const [live, setLive] = useState(false) // false in the built page: words stacked as large headings
  const [pages, setPages] = useState({})
  const [height, setHeight] = useState(0)
  const [at, setAt] = useState({ word: 0, page: 0, turn: false })
  const [open, setOpen] = useState(false) // the opening has begun, so the facts may show
  const [panel, setPanel] = useState(null) // { word, item }
  const [played, setPlayed] = useState(false)

  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const typeRef = useRef(null)
  const menuRef = useRef(null)
  const engine = useRef(null)
  const now = useRef({ i: 0, y: 0, skip: true })
  const rtl = isRtl(sections[0].heading)

  const track = useMemo(() => (height ? makeTrack(sections, pages, height) : null), [sections, pages, height])
  const trackNow = useRef(null)

  useEffect(() => {
    setLive(true)
    const before = document.body.style.background
    document.body.style.background = GROUND[ground]
    return () => {
      document.body.style.background = before
    }
  }, [ground])

  // how much of each word's facts fits under the headline
  const pack = useCallback(() => {
    const stage = stageRef.current
    if (!stage) return
    const next = {}
    for (const x of sections) {
      const box = stage.querySelector(`[data-facts="${x.id}"]`)
      const facts = [...box.querySelectorAll('[data-fact]')].sort((a, b) => a.dataset.fact - b.dataset.fact)
      const css = getComputedStyle(box)
      const gap = parseFloat(css.getPropertyValue('--gap')) || 14
      next[x.id] = share(
        facts.map((f) => f.offsetHeight),
        x.blocks.map((b) => b.joined),
        box.clientHeight,
        gap,
        44,
        x.each,
        Boolean(x.detail)
      )
    }
    setPages((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
    setHeight(stage.offsetHeight)
  }, [sections])

  useLayout(() => {
    if (!live) return
    pack()
    const seen = new ResizeObserver(() => {
      pack()
      engine.current?.size()
    })
    seen.observe(stageRef.current)
    let gone = false
    document.fonts.ready.then(() => !gone && pack())
    return () => {
      gone = true
      seen.disconnect()
    }
  }, [live, pack])

  // where the page stands: which word, which page of facts, how far through the word
  const read = useCallback(() => {
    const t = trackNow.current
    if (!t || !trackRef.current) return 0
    const y = -trackRef.current.getBoundingClientRect().top
    const i = stopAt(t, y + 1)
    const { word, page, from, whole } = t.stops[i]
    const link = menuRef.current?.querySelectorAll('a')[word]
    link?.style.setProperty('--p', Math.min(1, pad((y - from) / whole)).toFixed(3))
    if (i !== now.current.i) {
      const turn = t.stops[now.current.i]?.word === word
      now.current.i = i
      setAt({ word, page, turn })
      if (turn) engine.current?.nudge()
      engine.current?.go(word)
    }
    if (y > t.H * 0.4) setPlayed(true)
    return y
  }, [])

  const jump = useCallback((i) => {
    const t = trackNow.current
    if (!t || !t.stops[i]) return
    const stop = t.stops[i]
    const top = trackRef.current.getBoundingClientRect().top + window.scrollY
    now.current.skip = true // a jump is not a pull
    window.scrollTo(0, Math.ceil(top + (i ? stop.start + Math.min(stop.len, t.H) * 0.15 : 0)))
    read()
  }, [read])

  const jumpTo = useCallback((word, page = 0) => jump(trackNow.current?.stops.findIndex((x) => x.word === word && x.page === page) ?? -1), [jump])

  // a new track (another window size, another number of pages) keeps the word that was showing
  useLayout(() => {
    if (!track) return
    const old = trackNow.current
    trackNow.current = track
    if (!old) {
      const word = sections.findIndex((x) => `#${x.id}` === window.location.hash)
      if (word > 0) jumpTo(word)
      else read()
      return
    }
    const was = old.stops[now.current.i]
    if (!was || !now.current.i) return void read()
    const same = track.stops.filter((x) => x.word === was.word)
    const i = track.stops.indexOf(same[Math.min(was.page, same.length - 1)])
    now.current.i = -1
    jump(i)
  }, [track, sections, jump, jumpTo, read])

  // the headline
  useEffect(() => {
    if (!live) return
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    let gone = false
    const t = createType(typeRef.current, {
      texts: sections.map((x) => x.word),
      faces: { latin: s.faceLatin, plain: s.facePlain },
      css: { word: s.word, letter: s.letter, bar: s.bar },
      still: () => quiet.matches,
      speed: (dt) => {
        const y = read()
        const { skip, y: was } = now.current
        now.current.y = y
        now.current.skip = false
        const v = skip || !trackNow.current ? 0 : Math.abs(y - was) / trackNow.current.H / dt
        // wheels move in clicks: smooth them into one pull
        const k = 1 - Math.exp(-dt / 0.07)
        now.current.v = (now.current.v || 0) + (Math.min(v, 9) - (now.current.v || 0)) * k
        if (now.current.v < 0.01) now.current.v = 0
        return now.current.v
      },
    })
    engine.current = t
    const start = (late) => {
      if (gone) return
      t.read()
      const i = trackNow.current?.stops[now.current.i]
      if (i) t.go(i.word)
      if (!late) setOpen(true)
    }
    const style = getComputedStyle(typeRef.current)
    const all = [...new Set(sections.map((x) => x.word).join(''))].join('')
    const loads = Promise.all(
      ['--kt-anybody', '--kt-noto', '--kt-arabic', '--kt-hebrew'].map((v) => document.fonts.load(`800 40px ${style.getPropertyValue(v)}`, all).catch(() => {}))
    )
    let begun = false
    const timer = setTimeout(() => {
      begun = true
      start()
    }, FONTS_LATE)
    loads.then(() => {
      clearTimeout(timer)
      start(begun)
    })

    const scroll = () => {
      if (quiet.matches) read()
      t.wake()
    }
    const key = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      e.preventDefault()
      jump(now.current.i + (e.key === 'ArrowDown' ? 1 : -1))
    }
    const hash = () => {
      const word = sections.findIndex((x) => `#${x.id}` === window.location.hash)
      if (word >= 0) jumpTo(word)
    }
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', hash)
    quiet.addEventListener('change', t.wake)
    return () => {
      gone = true
      clearTimeout(timer)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', hash)
      quiet.removeEventListener('change', t.wake)
      t.stop()
      engine.current = null
    }
  }, [live, sections, jump, jumpTo, read])

  const choose = (e, word) => {
    if (!live || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    window.history.replaceState(window.history.state, '', `#${sections[word].id}`)
    jumpTo(word)
    // from the keyboard, go on reading from the word that was chosen
    if (e.detail === 0) stageRef.current.querySelector(`#${sections[word].id} [data-heading]`)?.focus({ preventScroll: true })
  }

  const bars = letters(sections[0].word).filter((x) => x.trim()).length
  const longest = (x) => Math.max(...(letters(x.word).length > 9 ? breakInTwo(x.word) || [x.word] : [x.word]).map((l) => letters(l).length))

  return (
    <main
      className={`${s.root} ${fontVars}`}
      dir={rtl ? 'rtl' : 'ltr'}
      data-ground={ground}
      data-live={live || undefined}
      data-open={open || undefined}
    >
      <noscript>
        <style>{`.${s.root}{--late:0s}`}</style>
      </noscript>
      <div ref={trackRef} className={s.track} style={track ? { height: track.length + track.H } : undefined}>
        <div ref={stageRef} className={s.stage}>
          <div ref={typeRef} className={s.type} aria-hidden="true" dir="ltr">
            {/* the bars the opening starts from, already in the built page */}
            {Array.from({ length: bars }, (_, i) => (
              <i key={i} className={s.first} style={{ left: `${((i + 0.5) / bars) * 100}%` }} />
            ))}
          </div>

          <nav className={s.menu} aria-label="Words" ref={menuRef}>
            {!played && at.word === 0 && <p className={s.hint} dir="ltr">Scroll hard and the letters squeeze. Scroll slowly and they spread.</p>}
            <ul>
              {sections.map((x, i) => (
                <li key={x.id}>
                  <a
                    href={`#${x.id}`}
                    aria-label={i ? undefined : x.heading}
                    aria-current={live && at.word === i ? 'true' : undefined}
                    onClick={(e) => choose(e, i)}
                  >
                    {x.menu}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {sections.map((x, w) => {
            const Heading = w ? 'h2' : 'h1'
            const split = pages[x.id] || [x.blocks.map((_, i) => i)]
            return (
              <section key={x.id} id={x.id} className={s.section} data-long={x.detail ? '' : undefined} data-kind={x.id}>
                <Heading className={s.heading} data-heading tabIndex={-1} style={{ '--n': longest(x) }} dir="auto">
                  {x.heading}
                </Heading>
                <div className={s.facts} data-facts={x.id}>
                  {split.map((page, p) => {
                    const on = at.word === w && at.page === p
                    const label = range(x, page)
                    return (
                      <div
                        key={p}
                        className={s.page}
                        data-on={on || undefined}
                        data-turn={at.turn || undefined}
                        onFocus={() => !on && live && jumpTo(w, p)}
                      >
                        {page.map((i) => (
                          <div key={i} data-fact={i} className={s.fact} data-joined={x.blocks[i].joined || undefined} data-again={x.blocks[i].again || undefined}>
                            <Fact fact={x.blocks[i]} />
                          </div>
                        ))}
                        {(x.detail || split.length > 1) && (
                          <div className={s.foot}>
                            {split.length > 1 && <span>{label || `${p + 1} of ${split.length}`}</span>}
                            {x.detail && (
                              <button
                                type="button"
                                aria-haspopup="dialog"
                                aria-label={`More: ${x.heading}${split.length > 1 && label ? `, ${label}` : ''}`}
                                onClick={() => setPanel({ word: w, item: x.blocks[page[0]].from || 0 })}
                              >
                                More
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                {x.detail && <Panel section={x} open={panel?.word === w ? panel.item : null} onClose={() => setPanel(null)} />}
              </section>
            )
          })}
        </div>
      </div>
    </main>
  )
}
