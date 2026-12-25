import { useEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { model } from './model'
import Stroke, { DryBrush } from './Stroke'
import { keepTime } from './tempo'
import s from './ma.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'wash', 'hollow', 'seal']
const DOTS = ['work', 'projects', 'skills', 'education', 'contact'] // with About, the six dots
const AWAY = 280 // ms the page takes to fade before a dot takes the visitor elsewhere (the CSS has the same)

const within = (v, low, high, or) => (typeof v === 'number' && v >= low && v <= high ? v : or)

// Long addresses may break after a slash, a dot or an at sign before they break inside a word.
const Address = ({ text }) => (
  <bdi>
    {text.split(/(?<=[/@.])/).map((part, i) => (
      <span key={i}>
        {i > 0 && <wbr />}
        {part}
      </span>
    ))}
  </bdi>
)

const MaybeLink = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

const Keys = ({ list }) => (
  <p className={s.keys}>
    {list.map((t, i) => (
      <span key={i}>
        {t}
        {i < list.length - 1 && <span className={s.quiet}>, </span>}
      </span>
    ))}
  </p>
)

// Three lines and, when there is more to say, a dot that opens it.
function Verse({ v, words, name, as: Head = 'h3', children }) {
  const [open, setOpen] = useState(false)
  const more = v.folded.length > 0
  const dot = more && (
    <button type="button" className={s.more} aria-expanded={open} aria-label={name ? `${words.rest}: ${name}` : words.rest} onClick={() => setOpen((o) => !o)} />
  )
  const line = (t, last) => (
    <>
      {t}
      {last && dot}{' '}
    </>
  )
  return (
    <div className={s.verse} data-verse="">
      {v.head.length > 0 && (
        <Head className={s.head}>
          <MaybeLink url={v.url}>
            {v.head.map((t, i) => (
              <span key={i} className={s.line}>
                {t}{' '}
              </span>
            ))}
          </MaybeLink>
        </Head>
      )}
      {v.byline && (
        <p className={s.line}>
          <MaybeLink url={v.byline.url}>{v.byline.text}</MaybeLink>
        </p>
      )}
      {v.lines.length > 0 && (
        <p>
          {v.lines.map((t, i) => (
            <span key={i} className={s.line}>
              {line(t, i === v.lines.length - 1)}
            </span>
          ))}
        </p>
      )}
      {v.singles && (
        <ul className={s.singles}>
          {v.singles.map((o, i) => (
            <li key={i}>
              {o.when && <bdi dir="ltr">{o.when}</bdi>} <span><MaybeLink url={o.url}>{o.text}</MaybeLink></span>
            </li>
          ))}
        </ul>
      )}
      {more && !v.lines.length && <p className={s.alone}>{dot}</p>}
      {more && (
        <div className={s.rest} data-open={open || undefined}>
          {v.folded.map((f, i) =>
            f.keys ? (
              <Keys key={i} list={f.keys} />
            ) : (
              <p key={i}>
                {f.name && <span className={s.of}>{f.name}</span>}
                {f.text}
              </p>
            )
          )}
        </div>
      )}
      {children}
    </div>
  )
}

const Label = ({ parts }) =>
  parts.length > 0 && (
    <p className={s.label}>
      <span className={s.standing}>
        {parts.map((l, i) => (
          <span key={i}>
            <MaybeLink url={l.url}>{l.date ? <bdi dir="ltr">{l.text}</bdi> : l.text}</MaybeLink>{' '}
          </span>
        ))}
      </span>
    </p>
  )

const Interval = ({ fact, half }) => (
  <div className={s.interval} data-half={half || undefined}>
    {fact && (
      <p className={s.fact} data-line="">
        {fact}
      </p>
    )}
  </div>
)

const Seal = ({ letters, rtl }) => (
  <svg className={s.seal} viewBox="0 0 60 60" aria-hidden="true" focusable="false">
    <g filter="url(#ma-seal)">
      <rect x="3" y="3" width="54" height="54" />
      {letters.map((c, i) => {
        // one alone, two side by side, three or four in two rows
        const n = letters.length
        const x = n === 1 || (n === 3 && i === 2) ? 30 : i % 2 ? 42 : 18
        const y = n < 3 ? 30 : i < 2 ? 19 : 41
        return (
          <text key={i} x={rtl ? 60 - x : x} y={y} fontSize={n === 1 ? 34 : n === 2 ? 26 : 21} textAnchor="middle" dominantBaseline="central">
            {c}
          </text>
        )
      })}
    </g>
  </svg>
)

function Part({ part, words, rtl, seal }) {
  return (
    <section id={part.id} aria-labelledby={`${part.id}-title`} data-part={DOTS.includes(part.id) ? part.id : undefined}>
      {part.stones.map((v, i) => (
        <div key={i}>
          <div className={s.stone} data-stone="" data-side={v.side}>
            {i === 0 && (
              <h2 id={`${part.id}-title`} className={s.title}>
                <span className={s.standing}>{part.title}</span>
              </h2>
            )}
            <Verse v={v} words={words} name={v.name}>
              {v.links && (
                <ul className={s.links}>
                  {v.links.map((l, j) => (
                    <li key={j}>
                      <a href={l.href}>
                        {l.name && <span className={s.of}>{l.name}</span>} <Address text={l.text} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Verse>
            <Label parts={v.label} />
            <Stroke kind={v.stroke} seed={v.seed} size={v.size} mirror={v.stroke === 'circle' && (v.side === 'start') !== rtl}>
              {part.id === 'contact' && seal}
            </Stroke>
          </div>
          <Interval fact={v.fact} half={part.half && i < part.stones.length - 1} />
        </div>
      ))}
    </section>
  )
}

export default function MaMinimal({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const root = useRef(null)
  const [live, setLive] = useState(false) // true once scripts run: only then is anything hidden
  const [at, setAt] = useState(0)
  const pause = within(settings?.pause, 0, 10, 1)
  const contact = m.parts.some((p) => p.id === 'contact')
  const dots = [{ id: 'about', title: m.words.about }, ...m.parts.filter((p) => DOTS.includes(p.id))]

  // the page behind the design takes its paper colour
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  useEffect(() => {
    setLive(true)
    return keepTime(root.current, { pause, onPart: setAt })
  }, [m, pause])

  // A dot does not slide the page past: the paper clears, and the part comes up on it.
  const leave = useRef(0)
  useEffect(() => () => clearTimeout(leave.current), [])
  const go = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    e.preventDefault()
    const { hash } = e.currentTarget
    root.current.dataset.away = ''
    clearTimeout(leave.current)
    leave.current = setTimeout(() => {
      if (window.location.hash === hash) document.getElementById(hash.slice(1))?.scrollIntoView()
      else window.location.hash = hash
      delete root.current.dataset.away
    }, AWAY)
  }

  const style = { '--interval': within(settings?.interval, 30, 100, 70) }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const seal = <Seal letters={m.seal} rtl={m.rtl} />

  return (
    <div ref={root} className={`${s.page} ${fontVars}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined}>
      <DryBrush />
      {dots.length > 1 && (
        <nav className={s.dots} aria-label="Sections">
          <ul>
            {dots.map((d, i) => (
              <li key={d.id}>
                <a href={`#${d.id}`} aria-current={i === at ? 'location' : undefined} onClick={go}>
                  <span>{d.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <main>
        <header id="about" className={s.opening} data-part="about">
          <div className={s.first}>
            <h1 className={s.name} style={{ '--em': m.name.em }}>
              {m.name.lines.map((t, i) => (
                <span key={i}>{t} </span>
              ))}
            </h1>
            <Verse v={m.opening} words={m.words} name={m.words.about} />
          </div>
          <Label parts={m.opening.label} />
          <Stroke kind="circle" seed={m.name.lines.join(' ')} mirror={m.rtl} />
        </header>
        <Interval fact={m.opening.fact} />

        {m.parts.map((p) => (
          <Part key={p.id} part={p} words={m.words} rtl={m.rtl} seal={seal} />
        ))}
        {!contact && <div className={s.close}>{seal}</div>}
      </main>
    </div>
  )
}
