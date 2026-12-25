import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Barlow_Condensed, Lora } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { clock, cutFilm, upright } from './film'
import { paperStill, printStill, svgStill } from './print'
import { makeSound } from './sound'
import s from './documentary.module.css'

const lora = Lora({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-quote' })
const barlow = Barlow_Condensed({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-caption' })

const COLORS = { page: '#121314', shadow: '#3b2f24', highlight: '#e8dcc4', caption: '#f4f1ea', captionText: '#1a1a1a', accent: '#d39b2a' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const PICTURE = /^(https?:\/\/|\/)\S+$/i
const DISSOLVE = 1300

// Prints are kept while they are near: drawing one takes a moment.
const prints = new Map()
function print(spec, width, colors) {
  const key = [spec.key, spec.seed, spec.stops, width, ...Object.values(colors)].join('|')
  let made = prints.get(key)
  if (made) prints.delete(key)
  else made = printStill(spec, width, colors)
  prints.set(key, made)
  if (prints.size > 4) prints.delete(prints.keys().next().value)
  return made
}

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
)
const ICONS = {
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z',
  prev: 'M5 5h2.6v14H5zM19.5 5v14L9 12z',
  next: 'M16.4 5H19v14h-2.6zM4.5 5v14L15 12z',
  line: 'M5 4.5v15l10-7.5zM16.5 4.5h2.5v15h-2.5z',
  again: 'M12 5V1.5L6.5 6 12 10.5V7a5.5 5.5 0 1 1-5.5 5.5H4.5A7.5 7.5 0 1 0 12 5z',
  sound: 'M4 9v6h4l5 4.5v-15L8 9zM15.5 8.2v7.6a4.2 4.2 0 0 0 0-7.6zM15.5 4.2v2.2a6 6 0 0 1 0 11.2v2.2a8 8 0 0 0 0-15.6z',
  mute: 'M4 9v6h4l5 4.5v-15L8 9zM15.3 9.7l1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z',
  voice: 'M3.5 4h17v12.5H12L7 21v-4.5H3.5zM7 8v1.8h10V8zM7 11.5v1.8h7v-1.8z',
}

/* ---------- the picture ---------- */

// One still on the screen. It draws itself before it is first seen, then drifts for as long as it is up.
function Layer({ layer, width, colors, picture, playing }) {
  const canvas = useRef(null)
  const { spec } = layer
  useLayoutEffect(() => {
    if (picture || !canvas.current) return
    const made = print(spec, width, colors)
    canvas.current.width = made.width
    canvas.current.height = made.height
    canvas.current.getContext('2d').drawImage(made, 0, 0)
  }, [spec, width, colors, picture])
  const style = { animationDuration: `${layer.up + 1.4}s`, animationDelay: `${-layer.at}s`, animationPlayState: playing ? 'running' : 'paused' }
  return (
    <div className={`${s.layer} ${layer.enter === 'rise' ? s.rise : layer.enter ? s.dissolve : ''}`}>
      <div className={`${s.drift} ${spec.move ? s.move : ''}`} style={style}>
        {picture ? <Own src={picture} spec={spec} id="own" colors={colors} /> : <canvas ref={canvas} />}
      </div>
    </div>
  )
}

// A picture of the visitor's own, on the same paper
const Own = ({ src, spec, id, colors }) => (
  <>
    <div dangerouslySetInnerHTML={{ __html: paperStill(spec, id, colors) }} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={s.own} src={src} alt="" />
  </>
)

// An ellipsis marks a sentence that was cut in two; the words themselves are never changed
const Quoted = ({ text, on, back }) => (
  <span className={upright(text) ? s.upright : undefined}>
    “{back && '… '}
    {text}
    {on && ' …'}”
  </span>
)

function Cue({ q, reduced, drawn }) {
  if (q.kind === 'lower')
    return (
      <>
        {q.corner && <p className={s.corner}>{q.corner}</p>}
        <div className={s.lower}>
          <p className={s.name}>{q.a}</p>
          {q.b && <p className={s.role}>{q.b}</p>}
        </div>
      </>
    )
  if (q.kind === 'title')
    return (
      <div className={s.title}>
        <p>
          <bdi>{q.a}</bdi>
        </p>
        {q.b && <p className={s.sub}>{q.b}</p>}
      </div>
    )
  if (q.kind === 'quote')
    return (
      <div className={`${s.quote} ${[...q.text].length < 72 ? s.short : ''}`}>
        <p>
          <Quoted text={q.text} on={q.on} back={q.back} />
        </p>
        {q.more && !reduced && <p className={s.hint}>
            <bdi>Pause for the full answer</bdi>
          </p>}
      </div>
    )
  if (q.kind === 'insert')
    return (
      <div className={s.label}>
        <p className={s.what}>{q.a}</p>
        {q.years && <p className={s.years}>{q.years}</p>}
        {q.b && (
          <p className={s.said}>
            <Quoted text={q.b} on={q.on} />
          </p>
        )}
      </div>
    )
  if (q.kind === 'skill')
    return (
      <div className={s.skill}>
        {q.a && <p className={s.group}>{q.a}</p>}
        <ul>
          {q.items.slice(0, 7).map((k, i) => (
            <li key={i} style={{ '--n': i }}>
              {k}
            </li>
          ))}
        </ul>
      </div>
    )
  if (q.kind === 'credits')
    return (
      <div className={s.credits}>
        <dl>
          {q.rows.map(([role, name], i) => (
            <div key={i}>
              <dt>{role}</dt>
              <dd>{name}</dd>
            </div>
          ))}
          {drawn && (
            <div>
              <dt>Pictures</dt>
              <dd>Drawn in code</dd>
            </div>
          )}
        </dl>
      </div>
    )
  return (
    <div className={s.end}>
      <p className={s.name}>{q.a}</p>
      {q.b && <p className={s.sub}>{q.b}</p>}
      {q.links.length > 0 && (
        <p className={s.links}>
          {q.links.slice(0, 5).map((l, i) => (
            <a key={i} href={l.href} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
              {l.name}
            </a>
          ))}
        </p>
      )}
    </div>
  )
}

/* ---------- the full answer ---------- */

function Marked({ text, cut }) {
  const at = cut ? text.indexOf(cut) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <mark>{cut}</mark>
      {text.slice(at + cut.length)}
    </>
  )
}

function Answer({ q, onClose, onPlay }) {
  const a = q.answer
  const cut = q.kind === 'quote' ? q.text : q.b
  return (
    <section className={s.answer} aria-label="The full answer" tabIndex={0}>
      <div className={s.answerHead}>
        <h2>
          <bdi>{a.title}</bdi>
        </h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      {a.paragraphs.map((p, i) => (
        <p key={i} className={upright(p) ? s.upright : undefined}>
          <Marked text={p} cut={cut} />
        </p>
      ))}
      {a.points?.length > 0 && (
        <ul>
          {a.points.map((p, i) => (
            <li key={i}>
              <Marked text={p} cut={cut} />
            </li>
          ))}
        </ul>
      )}
      {a.note && <p className={s.note}>{a.note}</p>}
      {a.url && (
        <p className={s.note}>
          <a href={a.url}>{plainUrl(a.url)}</a>
        </p>
      )}
      <button type="button" className={s.goOn} onClick={onPlay}>
        Go on with the film
      </button>
    </section>
  )
}

/* ---------- the transcript ---------- */

const lineText = (q) => {
  if (q.kind === 'quote') return <Quoted text={q.text} on={q.on} back={q.back} />
  if (q.kind === 'skill')
    return (
      <>
        {q.a && <b>{q.a}</b>} {q.items.join(', ')}
      </>
    )
  if (q.kind === 'insert')
    return (
      <>
        <b>{q.a}</b>
        {q.years && <span className={s.when}> {q.years}</span>}
        {q.b && (
          <span className={s.serif}>
            <Quoted text={q.b} on={q.on} />
          </span>
        )}
      </>
    )
  if (q.kind === 'credits') return q.rows.map((r) => r.filter(Boolean).join(', ')).join('; ')
  return (
    <>
      {q.a && <b>{q.a}</b>}
      {(q.full || q.b) && <span> {q.full || q.b}</span>}
    </>
  )
}

function Line({ q, now, onLine }) {
  const kind = q.kind === 'quote' ? s.isQuote : s.isCaption
  if (q.cut)
    return (
      <li className={`${s.line} ${kind} ${s.cut}`}>
        <span className={s.time} />
        <span>{lineText(q)}</span>
      </li>
    )
  return (
    <li className={`${s.line} ${kind}`}>
      <a href={`#${q.id}`} id={q.id} aria-current={now === q.i ? 'true' : undefined} onClick={(e) => onLine(e, q.i)}>
        <span className={s.time}>{clock(q.start)}</span>
        <span>{lineText(q)}</span>
      </a>
      {(q.note || q.url) && (
        <p className={s.aside}>
          {q.note && <span>{q.note}</span>}
          {q.url && <a href={q.url}>{plainUrl(q.url)}</a>}
        </p>
      )}
    </li>
  )
}

const Transcript = memo(function Transcript({ film, now, onLine, colors, pictures, basics }) {
  const someCut = film.chapters.some((c) => c.cues.some((q) => q.cut))
  return (
    <main className={s.transcript}>
      <header>
        <div>
          <h1>{basics.name}</h1>
          {(basics.label || film.home) && <p className={s.lead}>{[basics.label, film.home].filter(Boolean).join(', ')}</p>}
        </div>
        <p className={s.how} dir="ltr">
          <span className={s.withScript}>Press any line to play the film from there. </span>
          {film.cues.some((q) => q.kind === 'quote' || (q.kind === 'insert' && q.b)) && 'Everything in quotation marks is taken word for word from the résumé. '}
          {someCut && <span className={s.withScript}>Lines without a time were left out of the film.</span>}
        </p>
      </header>
      {film.chapters.map((c, k) => (
        <section key={c.id} className={`${s.chapter} ${k ? '' : s.first}`} aria-label={c.title ? undefined : 'Opening'}>
          {k > 0 && (
            <div className={s.head}>
              <h2 id={c.cues[0].kind === 'title' && !c.cues[0].full ? c.cues[0].id : undefined} aria-current={now === c.first && c.cues[0].kind === 'title' ? 'true' : undefined}>
                <bdi>{c.title}</bdi>
                {c.years && <span className={s.when}> {c.years}</span>}
              </h2>
              {c.url && (
                <a className={s.site} href={c.url}>
                  {plainUrl(c.url)}
                </a>
              )}
            </div>
          )}
          {k > 0 && (
            <figure className={s.figure} aria-hidden="true">
              {pictures[c.title] ? <Own src={pictures[c.title]} spec={c.still} id={`p${k}`} colors={colors} /> : <div dangerouslySetInnerHTML={{ __html: svgStill(c.still, `f${k}`, colors) }} />}
            </figure>
          )}
          <ol className={s.lines}>
            {c.cues
              .filter((q) => q.kind !== 'end' && (q.kind !== 'title' || q.full))
              .map((q) => (
                <Line key={q.id} q={q.kind === 'title' ? { ...q, a: '' } : c.job && q.kind === 'lower' && q.full ? { ...q, a: '' } : q} now={now} onLine={onLine} />
              ))}
          </ol>
          {c.contact?.length > 0 && (
            <ul className={s.contact}>
              {c.contact.map((l, i) => (
                <li key={i}>
                  <a href={l.href}>{l.name}</a>
                  {l.kind && <span>{l.kind}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {!Object.keys(pictures).length && (
        <p className={s.colophon} dir="ltr">
          The stills were drawn in code for this page. There are no photographs in the film, and nobody else speaks in it.
        </p>
      )}
    </main>
  )
})

/* ---------- the film ---------- */

export default function Documentary({ resume, settings }) {
  const film = useMemo(() => cutFilm(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(own[k] || '') ? own[k] : v]))
  }, [settings])
  const pictures = useMemo(() => Object.fromEntries(Object.entries(settings?.pictures || {}).filter(([, v]) => typeof v === 'string' && PICTURE.test(v))), [settings])
  const { cues, chapters, contact, rtl } = film

  const [now, setNow] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [take, setTake] = useState(0) // how often the film has been started from black
  const [layers, setLayers] = useState([{ id: 'poster', spec: cues[0].still, up: cues[0].up, at: 0 }])
  const [sec, setSec] = useState(0)
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [mode, setMode] = useState('plain') // stuck: the picture stays at the top. dock: it follows in a corner
  const [away, setAway] = useState(false)
  const [width, setWidth] = useState(1600)
  const [closed, setClosed] = useState(-1) // the cue whose answer was closed
  const [asked, setAsked] = useState(-1) // with reduced motion, the cue whose answer was asked for
  const [sound, setSound] = useState(false)
  const [reader, setReader] = useState(false)
  const [canRead, setCanRead] = useState(false)
  const [hover, setHover] = useState(null)
  const [dragging, setDragging] = useState(false)

  const root = useRef(null)
  const deck = useRef(null)
  const slot = useRef(null)
  const track = useRef(null)
  const fills = useRef([])
  const elapsed = useRef(0)
  const speaking = useRef(false)
  const player = useRef(null)
  const lastTouch = useRef(0)
  const drag = useRef(null)
  const live = useRef({})

  const q = cues[now]
  const chapter = chapters[q.chapter]
  const atEnd = now === cues.length - 1
  const docked = mode === 'dock' && away && started
  live.current = { now, playing, started, reduced, atEnd, mode, away, reader }

  // progress is written straight to the page, once a frame
  const paintProgress = useCallback(() => {
    const t = cues[live.current.now].start + elapsed.current
    chapters.forEach((c, k) => {
      const el = fills.current[k]
      if (el) el.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - c.start) / c.dur))})`
    })
    setSec(Math.floor(t + 0.01))
  }, [cues, chapters])

  // move to a cue. The still changes only when the cue has another one.
  const go = useCallback(
    (i, opt = {}) => {
      const to = Math.max(0, Math.min(cues.length - 1, i))
      const next = cues[to]
      const from = cues[live.current.now]
      elapsed.current = opt.at || 0
      live.current.now = to
      setNow(to)
      setStarted(true)
      if (opt.play !== undefined) setPlaying(opt.play && !live.current.reduced)
      const at = next.start + elapsed.current - next.from
      const id = `${next.still.key} ${Date.now()}`
      if (opt.black) {
        setTake((n) => n + 1)
        setLayers([{ id, spec: next.still, up: next.up, at: 0, enter: 'rise' }])
      } else if (from.still.key !== next.still.key) setLayers((l) => [...l.slice(-1), { id, spec: next.still, up: next.up, at, enter: 'dissolve' }])
      paintProgress()
    },
    [cues, paintProgress]
  )
  useEffect(() => {
    if (layers.length < 2) return
    const t = setTimeout(() => setLayers((l) => l.slice(-1)), DISSOLVE)
    return () => clearTimeout(t)
  }, [layers])

  const toggle = useCallback(() => {
    const st = live.current
    if (st.reduced) return st.atEnd ? go(0) : go(st.now + 1)
    if (st.playing) return setPlaying(false)
    if (!st.started || (st.atEnd && elapsed.current >= cues[st.now].dur - 0.05)) return go(0, { play: true, black: true })
    setPlaying(true)
  }, [cues, go])
  const skip = useCallback(
    (by) => {
      const k = cues[live.current.now].chapter
      const c = chapters[k]
      // back goes to the start of this chapter first, as on any player
      const into = cues[live.current.now].start + elapsed.current - c.start
      const to = by < 0 && (into > 2.5 || (live.current.reduced && live.current.now > c.first)) ? k : k + by
      if (to >= chapters.length) return go(cues.length - 1)
      go(chapters[Math.max(0, to)].first)
    },
    [chapters, cues, go]
  )

  // the clock
  useEffect(() => {
    if (!playing) return
    let frame = 0
    let before = performance.now()
    const tick = (time) => {
      elapsed.current += Math.min(0.25, (time - before) / 1000)
      before = time
      const cue = cues[live.current.now]
      if (elapsed.current >= cue.dur) {
        if (speaking.current && elapsed.current < cue.dur + 20) {
          // the reader is still speaking: hold the caption for it
        } else if (live.current.now === cues.length - 1) {
          elapsed.current = cue.dur
          setPlaying(false)
        } else go(live.current.now + 1)
      }
      paintProgress()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, cues, go, paintProgress])

  // draw the next still ahead of its turn
  useEffect(() => {
    if (!ready || !playing) return
    const coming = cues.slice(now + 1).find((c) => c.still.key !== cues[now].still.key)
    if (!coming || pictures[coming.a]) return
    const t = setTimeout(() => print(coming.still, width, colors), 1700)
    return () => clearTimeout(t)
  }, [now, playing, ready, cues, width, colors, pictures])

  // what the page can do, and how much room it has
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stuck = window.matchMedia('(max-width: 1000px) and (min-height: 620px)')
    const wide = window.matchMedia('(min-width: 1180px)')
    const look = () => {
      setReduced(calm.matches)
      if (calm.matches) setPlaying(false)
      setMode(stuck.matches ? 'stuck' : wide.matches ? 'dock' : 'plain')
    }
    look()
    const all = [calm, stuck, wide]
    all.forEach((m) => m.addEventListener('change', look))
    const size = new ResizeObserver(() => {
      if (!slot.current || !deck.current) return
      const w = slot.current.clientWidth * Math.min(2, window.devicePixelRatio || 1)
      setWidth(w > 1300 ? 1600 : w > 1000 ? 1300 : w > 700 ? 960 : 720)
      root.current.style.setProperty('--deck', `${deck.current.offsetHeight}px`)
    })
    size.observe(slot.current)
    size.observe(deck.current)
    const seen = new IntersectionObserver(([e]) => setAway(e.intersectionRatio < 0.25), { threshold: [0, 0.25, 0.5] })
    seen.observe(slot.current)
    const hide = () => document.hidden && setPlaying(false)
    document.addEventListener('visibilitychange', hide)
    setCanRead('speechSynthesis' in window)
    setReady(true)
    return () => {
      all.forEach((m) => m.removeEventListener('change', look))
      size.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  // out of sight, and with no corner to follow in, the film waits
  useEffect(() => {
    if (away && mode === 'plain') setPlaying(false)
  }, [away, mode])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.page
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // sound, only once asked for, and only while the film runs
  useEffect(() => {
    if (sound && !player.current) player.current = makeSound(resume.basics.name)
    player.current?.set(sound && (playing || (reduced && started)))
  }, [sound, playing, reduced, started, resume])
  useEffect(() => () => player.current?.close(), [])

  // the reader: the computer's own voice, reading the caption that is up
  useEffect(() => {
    if (!reader || !(playing || (reduced && started))) return
    const c = cues[now]
    const text = c.kind === 'quote' ? c.text : c.kind === 'credits' ? c.rows.flat().filter(Boolean).join('. ') : [c.a, c.full || c.b, ...(c.items || [])].filter(Boolean).join('. ')
    const say = new SpeechSynthesisUtterance(text)
    say.rate = 0.95
    const done = () => (speaking.current = false)
    say.onend = done
    say.onerror = done
    speaking.current = true
    window.speechSynthesis.speak(say)
    return () => {
      say.onend = say.onerror = null
      speaking.current = false
      window.speechSynthesis.cancel()
    }
  }, [reader, playing, reduced, started, now, cues])

  // the transcript keeps up, unless the visitor has just scrolled it
  useEffect(() => {
    const st = live.current
    if (!st.started || !(st.mode === 'stuck' || (st.mode === 'dock' && st.away))) return
    if (Date.now() - lastTouch.current < 5000) return
    const el = document.getElementById(cues[now].id)
    if (!el) return
    const box = el.getBoundingClientRect()
    const top = st.mode === 'stuck' ? deck.current.offsetHeight : 0
    if (box.top > top + 8 && box.bottom < window.innerHeight - 90) return
    window.scrollTo({ top: window.scrollY + box.top - top - 70, behavior: st.reduced ? 'auto' : 'smooth' })
  }, [now, cues])
  useEffect(() => {
    const touched = () => (lastTouch.current = Date.now())
    window.addEventListener('wheel', touched, { passive: true })
    window.addEventListener('touchmove', touched, { passive: true })
    return () => {
      window.removeEventListener('wheel', touched)
      window.removeEventListener('touchmove', touched)
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select')) return
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = rtl ? 'ArrowRight' : 'ArrowLeft'
      if (e.key === ' ' && !e.target.closest?.('button')) toggle()
      else if (e.key === forward) e.shiftKey ? skip(1) : go(live.current.now + 1)
      else if (e.key === back) e.shiftKey ? skip(-1) : go(live.current.now - 1)
      else if (e.key === 'Escape') return setClosed(live.current.now)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rtl, toggle, skip, go])

  const onLine = useCallback(
    (e, i) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      go(i, { play: true })
      const st = live.current
      if (st.away && st.mode === 'plain') slot.current.scrollIntoView({ block: 'start', behavior: st.reduced ? 'auto' : 'smooth' })
    },
    [go]
  )

  /* the progress line: press or drag anywhere on it */
  const timeAt = (e) => {
    const box = track.current.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    return Math.max(0, Math.min(0.999, rtl ? 1 - x : x)) * film.length
  }
  const seek = (t) => {
    let i = cues.length - 1
    while (i > 0 && cues[i].start > t) i--
    go(i, { at: t - cues[i].start })
  }
  const onDown = (e) => {
    if (e.button) return
    track.current.setPointerCapture(e.pointerId)
    drag.current = playing
    setDragging(true)
    setPlaying(false)
    seek(timeAt(e))
  }
  const onMove = (e) => {
    const t = timeAt(e)
    if (drag.current !== null) seek(t)
    if (e.pointerType === 'mouse') setHover({ at: t / film.length, name: (chapters.findLast ? chapters.findLast((c) => c.start <= t) : chapters[0]).title || 'Opening' })
  }
  const onUp = () => {
    if (drag.current === null) return
    if (drag.current && !reduced) setPlaying(true)
    drag.current = null
    setDragging(false)
  }

  const pinned = started && !playing && q.more && !docked && closed !== now && (!reduced || asked === now) && !dragging
  const finished = atEnd && started && !playing && !reduced && sec >= Math.floor(film.length)
  const name = chapter.title || 'Opening'
  const main = reduced ? (atEnd ? ['again', 'Start again'] : ['line', started ? 'Next' : 'Begin']) : playing ? ['pause', 'Pause'] : finished ? ['again', 'Again'] : ['play', 'Play']
  const style = { '--page': colors.page, '--shadow': colors.shadow, '--highlight': colors.highlight, '--caption': colors.caption, '--caption-text': colors.captionText, '--accent': colors.accent }
  const poster = useMemo(() => svgStill(cues[0].still, 'poster', colors), [cues, colors])
  const pictureFor = (spec) => pictures[(cues.find((c) => c.still.key === spec.key) || {}).a] || (spec.key === 'opening' && pictures.opening) || ''
  const dim = ['quote', 'title', 'credits', 'end', 'skill'].includes(q.kind) ? s[`dim_${q.kind}`] : ''

  return (
    <div ref={root} className={`${s.film} ${lora.variable} ${barlow.variable}`} dir={rtl ? 'rtl' : undefined} data-running={playing ? 'true' : undefined} data-reading={reader ? 'true' : undefined} style={style}>
      <noscript>
        <style>{`.${s.bar},.${s.withScript}{display:none!important}.${s.deck}{position:static!important}`}</style>
      </noscript>
      <div ref={deck} className={s.deck}>
        <div ref={slot} className={s.slot}>
          <div className={`${s.screen} ${docked ? s.docked : ''}`}>
            <div className={s.picture} aria-hidden="true" onClick={toggle}>
              {ready ? (
                layers.map((l) => <Layer key={l.id} layer={l} width={width} colors={colors} picture={pictureFor(l.spec)} playing={playing} />)
              ) : (
                <div className={s.layer} dangerouslySetInnerHTML={{ __html: poster }} />
              )}
              <div className={`${s.dim} ${dim}`} />
              <div key={`${now} ${take}`} className={`${s.cue} ${!started ? '' : take && now === 0 ? s.late : q.i && cues[q.i - 1].still.key !== q.still.key ? s.after : s.in} ${q.montage ? s.brisk : ''}`} style={{ '--out': `${Math.max(0, q.dur - (q.montage ? 0.3 : 0.5))}s` }}>
                <Cue q={q} reduced={reduced} drawn={!Object.keys(pictures).length} />
              </div>
              {reader && started && <p className={s.robot}>Read by a computer voice</p>}
            </div>
            {docked && (
              <div className={s.mini}>
                <button type="button" onClick={toggle} aria-label={main[1]}>
                  <Icon d={ICONS[main[0]]} />
                </button>
                <span>{name}</span>
                <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}>
                  Back to top
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={s.bar} role="group" aria-label="Film">
          <div
            ref={track}
            className={s.track}
            role="slider"
            tabIndex={0}
            aria-label="Place in the film"
            aria-valuemin={0}
            aria-valuemax={Math.round(film.length)}
            aria-valuenow={Math.min(sec, Math.round(film.length))}
            aria-valuetext={`${clock(sec)}, ${name}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={() => setHover(null)}
          >
            {chapters.map((c, k) => (
              <span key={c.id} style={{ flexGrow: c.dur }} data-now={k === q.chapter ? 'true' : undefined}>
                <i ref={(el) => void (fills.current[k] = el)} />
              </span>
            ))}
            {hover && (
              <em className={s.tip} style={{ insetInlineStart: `${hover.at * 100}%` }}>
                {hover.name}
              </em>
            )}
          </div>
          <div className={s.controls}>
            <button type="button" className={s.square} onClick={() => skip(-1)} aria-label="Previous chapter">
              <Icon d={ICONS[rtl ? 'next' : 'prev']} />
            </button>
            <button type="button" className={s.play} onClick={toggle}>
              <Icon d={ICONS[main[0]]} />
              {main[1]}
            </button>
            <button type="button" className={s.square} onClick={() => skip(1)} aria-label="Next chapter">
              <Icon d={ICONS[rtl ? 'prev' : 'next']} />
            </button>
            <p className={s.where}>
              <b>
                <bdi>{name}</bdi>
              </b>
              <span dir="ltr">
                {clock(sec)} / {clock(film.length)}
              </span>
            </p>
            {reduced && q.more && started && (
              <button type="button" className={s.toggle} aria-expanded={pinned} onClick={() => setAsked(asked === now ? -1 : now)}>
                Full answer
              </button>
            )}
            <button type="button" className={s.toggle} aria-pressed={sound} aria-label="Sound" onClick={() => setSound(!sound)}>
              <Icon d={ICONS[sound ? 'sound' : 'mute']} />
              <span>{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
            {canRead && (
              <button type="button" className={s.toggle} aria-pressed={reader} aria-label="Read the captions aloud in a computer voice" onClick={() => setReader(!reader)}>
                <Icon d={ICONS.voice} />
                <span>{reader ? 'Reading aloud' : 'Read aloud'}</span>
              </button>
            )}
          </div>
        </div>
        {pinned && <Answer key={now} q={q} onClose={() => (setClosed(now), setAsked(-1))} onPlay={() => (setAsked(-1), toggle())} />}
      </div>

      {contact.length > 0 && (
        <p className={s.reach}>
          {contact.map((l, i) => (
            <a key={i} href={l.href}>
              {l.name}
            </a>
          ))}
        </p>
      )}
      <Transcript film={film} now={started ? now : -1} onLine={onLine} colors={colors} pictures={pictures} basics={resume.basics} />
    </div>
  )
}
