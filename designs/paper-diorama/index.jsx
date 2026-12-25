import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { makeModel, paint } from './model'
import { run } from './scenes'
import { useShelf } from './useShelf'
import Box from './Box'
import s from './paper-diorama.module.css'

const useName = (name) =>
  useMemo(() => {
    // one line when it is short, otherwise two of nearly the same length
    const words = name.split(/\s+/)
    let two = [name]
    let best = Infinity
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const w = Math.max(run(pair[0], 1), run(pair[1], 1))
      if (w < best) [best, two] = [w, pair]
    }
    return { one: run(name, 1), two, wide: Math.max(...two.map((x) => run(x, 1))) }
  }, [name])

// miniature boxes for the shelf: what is inside each, as one cut shape in a 32 x 24 opening
const SMALL = {
  about: 'M0 24V19L8 15H11V9L17 4L23 9V15L32 18V24Z',
  experience: 'M0 24V8L5 3L10 8V13L13 10L16 13V24V13L19 10L22 13V6H27V9H32V24Z',
  projects: 'M7 0V4C2 5 2 12 7 13C12 12 12 5 7 4V0ZM18 0V9C12 10 12 18 18 19C24 18 24 10 18 9V0ZM27 0V3C23 4 23 9 27 10C31 9 31 4 27 3V0ZM0 24V22H32V24Z',
  skills: 'M0 24V22H7V16C1 16 2 5 8 5C14 5 15 16 9 16V22H21V18C14 18 15 2 22 2C30 2 30 18 23 18V22H32V24Z',
  education: 'M0 24V21H6V18H10V9H14V5L16 2L18 5V9H22V18H26V21H32V24Z',
  contact: 'M0 24V20L5 21H9L6 16H14V3L25 7L15.500 10V16H26L23 21L32 20V24Z',
}

export default function PaperDiorama({ resume, settings }) {
  const { boxes, rtl } = useMemo(() => makeModel(resume, settings), [resume, settings])
  const { sheets, lamp, style } = useMemo(() => paint(settings?.colors), [settings])
  const ids = useMemo(() => boxes.map((b) => b.id), [boxes])
  const { root, live, at, size, moved, go, step } = useShelf(ids, rtl)
  const name = useName(resume.basics.name)
  const [lit, setLit] = useState(false)
  const title = useRef(null)
  const wall = style['--wall']

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = wall
    const t = setTimeout(() => setLit(true), 4200)
    return () => {
      document.body.style.background = before
      clearTimeout(t)
    }
  }, [wall])

  // the name is cut as large as the mat allows; the real width is only known once the typeface is there
  useEffect(() => {
    const el = title.current
    if (!el || !live) return
    let on = true
    const fit = () => {
      if (!on || !el.isConnected) return
      el.style.setProperty('--fit', 1)
      const room = el.parentNode.clientWidth
      const most = Math.max(...[...el.children].map((x) => x.offsetWidth))
      if (most > room) el.style.setProperty('--fit', (room / most) * 0.995)
    }
    fit()
    document.fonts?.ready.then(fit)
    return () => {
      on = false
    }
  }, [live, size, name])

  const pick = (e, i) => {
    if (!live || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    window.history.replaceState(window.history.state, '', `#${ids[i]}`)
    go(i)
  }
  const many = boxes.length > 1

  return (
    <div ref={root} className={`${fonts} ${s.root}`} dir={rtl ? 'rtl' : undefined} style={{ ...style, '--grain': `url("${GRAIN}")` }} data-live={live || undefined} data-lit={lit || undefined} data-moved={moved || undefined}>
      <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="pd-soft" x="-5%" y="-5%" width="110%" height="115%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id="pd-cut" x="-2%" y="-5%" width="104%" height="112%">
            {/* the shadow the edge of a hole throws on what is behind it */}
            <feComponentTransfer in="SourceAlpha" result="out">
              <feFuncA type="linear" slope="-1" intercept="1" />
            </feComponentTransfer>
            <feOffset in="out" dx="1" dy="3" result="low" />
            <feGaussianBlur in="low" stdDeviation="1.6" result="soft" />
            <feFlood floodColor="#1d0f07" floodOpacity="0.9" />
            <feComposite in2="soft" operator="in" result="dark" />
            <feComposite in="dark" in2="SourceAlpha" operator="in" result="inner" />
            <feOffset in="SourceAlpha" dy="1.2" result="lip" />
            <feFlood floodColor="#ffffff" floodOpacity="0.9" />
            <feComposite in2="lip" operator="in" result="edge" />
            <feMerge>
              <feMergeNode in="edge" />
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="inner" />
            </feMerge>
          </filter>
          <radialGradient id="pd-halo">
            <stop offset="0" stopColor={lamp} stopOpacity="0.62" />
            <stop offset="0.45" stopColor={lamp} stopOpacity="0.2" />
            <stop offset="1" stopColor={lamp} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pd-pane" cx="0.5" cy="0.6" r="0.8">
            <stop offset="0" stopColor="#fff4d8" />
            <stop offset="1" stopColor={lamp} />
          </radialGradient>
          <radialGradient id="pd-belly" cx="0.5" cy="0.52" r="0.62">
            <stop offset="0" stopColor="#fff6e2" />
            <stop offset="0.6" stopColor="#ffe4ad" />
            <stop offset="1" stopColor={lamp} />
          </radialGradient>
          <pattern id="pd-grain" width="240" height="240" patternUnits="userSpaceOnUse">
            <image href={GRAIN} width="240" height="240" />
          </pattern>
        </defs>
      </svg>

      <main className={s.stage} data-stage="">
        {boxes.map((b, i) => (
          <Box
            key={b.id}
            box={b}
            size={size || [1160, 470]}
            sheets={sheets[b.id]}
            lamp={lamp}
            live={live}
            turn={rtl}
            far={live && Math.abs(i - at) > 1}
            name={
              b.first && (
                <span ref={title} className={s.name} style={{ '--one': name.one.toFixed(2), '--two': name.wide.toFixed(2) }} data-two={name.one > 9.5 || undefined}>
                  {(name.one > 9.5 ? name.two : [resume.basics.name]).map((x, j) => (
                    <span key={j} className={b.cut ? s.cutText : undefined}>
                      {x}{' '}
                    </span>
                  ))}
                </span>
              )
            }
          />
        ))}
        {live && (
          <p className={s.hint} data-on={(at === 0 && !moved) || undefined} aria-hidden="true">
            Drag to look round the paper
          </p>
        )}
      </main>

      <div className={s.shelf}>
        {live && (
          <button type="button" className={s.look} onClick={() => step(rtl ? 1 : -1)} aria-label="Look left">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.500 4L6.500 10L12.500 16" /></svg>
          </button>
        )}
        {many && (
          <nav aria-label="Boxes">
            <ol>
              {boxes.map((b, i) => (
                <li key={b.id}>
                  <a href={`#${b.id}`} aria-current={live && i === at ? 'location' : undefined} onClick={(e) => pick(e, i)}>
                    <svg viewBox="-3 -3 38 30" aria-hidden="true">
                      <rect x="-3" y="-3" width="38" height="30" />
                      <rect x="0" y="0" width="32" height="24" />
                      <path d={SMALL[b.id]} />
                    </svg>
                    <span>{b.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        {live && (
          <button type="button" className={s.look} onClick={() => step(rtl ? -1 : 1)} aria-label="Look right">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.500 4L13.500 10L7.500 16" /></svg>
          </button>
        )}
      </div>
    </div>
  )
}

// paper: long pale and dark fibres, and a little speckle
const GRAIN = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".07 .5" numOctaves="3" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .12 0 0 0 0 .07 0 0 0 0 .04 0 0 0 1.2 -.56"/></filter><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .96 0 0 0 0 .88 0 0 0 1.4 -.72"/></filter><rect width="240" height="240" filter="url(#f)" opacity=".34"/><rect width="240" height="240" filter="url(#g)" opacity=".5"/></svg>`
)}`
