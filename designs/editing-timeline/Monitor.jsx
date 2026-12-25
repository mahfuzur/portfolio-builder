import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import { emblem, fit, spoken } from './shapes'
import s from './monitor.module.css'

const SHAPE = { job: 'square', project: 'point', stack: 'point', learn: 'petal' }
const size = (text) => Math.max(text.split(/\s+/).length, text.length / 6.5)
const step = (n) => (n <= 16 ? 'xl' : n <= 38 ? 'l' : n <= 64 ? 'm' : 's')

const Emblem = memo(function Emblem({ kind, text }) {
  const d = useMemo(() => emblem(SHAPE[kind], text), [kind, text])
  return (
    <svg className={s.emblem} viewBox="0 0 200 200" aria-hidden="true">
      <path d={d} />
    </svg>
  )
})

const Voice = memo(function Voice({ text }) {
  const d = useMemo(() => spoken(text), [text])
  return (
    <svg className={s.voice} viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
})

const Part = ({ beat, of }) => (
  <span className={s.beat} dir="ltr">
    <span className={s.sr}>Part </span>
    {beat + 1} / {of}
  </span>
)

function Title({ text, size }) {
  const f = fit(text, 2)
  return (
    <h2 className={s.title} data-size={size} style={{ '--em': f.em.toFixed(2), '--lines': f.lines.length }} dir="auto">
      {f.lines.map((l, i) => (
        <span key={i}>{l} </span>
      ))}
    </h2>
  )
}

// The name runs along one line when that leaves it large, and breaks in two when it is long or the screen is narrow.
function Name({ text }) {
  const one = fit(text, 1).em
  const two = fit(text, 2)
  return (
    <p className={s.name} style={{ '--one': one.toFixed(2), '--em': two.em.toFixed(2), '--lines': two.lines.length }} data-one={one < 8.5 || undefined} dir="auto">
      {two.lines.map((l, i) => (
        <span key={i}>{l} </span>
      ))}
    </p>
  )
}

function Copy({ clip, beat, m, show }) {
  if (clip.kind === 'title')
    return (
      <>
        {m.line && <p className={s.line} dir="auto">{m.line}</p>}
        <Voice text={m.opening || m.basics.name} />
        <Name text={m.basics.name} />
        {m.opening && <p className={s.opening} dir="auto">{m.opening}</p>}
      </>
    )
  if (clip.kind === 'end')
    return (
      <>
        <h2 className={s.small}>Contact</h2>
        <ul className={s.links} data-many={clip.links.length > 3 || undefined}>
          {clip.links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                <span>{l.name}</span>
                <b dir="ltr">{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
        <Voice text={m.opening || m.basics.name} />
      </>
    )
  const now = clip.beats[beat] || clip.beats[0]
  const text = (
    <>
      {now.text && <p dir="auto">{now.text}</p>}
      {now.points.length > 0 && (
        <ul>
          {now.points.map((p, i) => (
            <li key={i} dir="auto">{p}</li>
          ))}
        </ul>
      )}
    </>
  )
  const n = size([now.text, ...now.points].join(' '))
  if (clip.kind === 'words' || clip.kind === 'gap')
    return (
      <>
        {clip.kind === 'words' && <h2 className={s.small}>{clip.title}</h2>}
        {clip.beats.length > 1 && <Part beat={beat} of={clip.beats.length} />}
        <div className={s.speech} data-size={step(n)}>{text}</div>
        {clip.kind === 'words' && n < 65 && <Voice text={now.text || now.points[0]} />}
      </>
    )
  if (clip.kind === 'stack')
    return (
      <>
        <h2 className={s.small}>{clip.title}</h2>
        <ul className={s.stack}>
          {clip.items.map((it) => (
            <li key={it.id}>
              <button type="button" onClick={() => show(it.id)}>
                <b dir="auto">{it.title}</b>
                <span dir="ltr">{it.when}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  return (
    <>
      {(clip.when || clip.beats.length > 1) && (
        <p className={s.when}>
          {clip.when && <span dir="ltr">{clip.when}</span>}
          {clip.beats.length > 1 && <Part beat={beat} of={clip.beats.length} />}
        </p>
      )}
      <Title text={clip.title} size={n < 2 ? 'bare' : n > 64 ? 'long' : undefined} />
      {clip.org && <p className={s.org} dir="auto">{clip.org}</p>}
      {n > 0 && (now.text || now.points.length > 0) && <div className={s.body} data-size={step(n)}>{text}</div>}
      {clip.keywords.length > 0 && beat === 0 && <p className={s.tags}>{clip.keywords.join(', ')}</p>}
      {clip.url && (
        <a className={s.link} href={clip.url} dir="ltr">
          {plainUrl(clip.url)}
        </a>
      )}
    </>
  )
}

// The frame above the strip. It only ever cuts: when a clip begins or ends under the playhead the
// frame goes black for two frames and opens on what is there now.
function Monitor({ m, view, cutKey, show, still }) {
  const { main, beat, rest } = view
  const shutter = useRef(null)
  const last = useRef({ key: cutKey, at: 0 })

  useLayoutEffect(() => {
    if (last.current.key === cutKey) return
    const now = performance.now()
    const soon = now - last.current.at < 400
    last.current.key = cutKey
    // dragged fast, the cuts come many times a second: then they are plain cuts, so the page never flickers
    if (still || soon) return
    last.current.at = now
    const el = shutter.current
    el.dataset.shut = ''
    const t = setTimeout(() => delete el.dataset.shut, 60)
    return () => {
      clearTimeout(t)
      delete el.dataset.shut
    }
  }, [cutKey, still])

  const seen = rest.slice(0, 3)
  const more = rest.length - seen.length
  return (
    <section className={s.monitor} aria-label="Monitor">
      <div className={s.frame} data-kind={main.kind} data-beside={rest.length > 0 || undefined}>
        <div className={s.copy}>
          <Copy clip={main} beat={beat} m={m} show={show} />
        </div>
        {SHAPE[main.kind] && <Emblem kind={main.kind} text={`${main.title} ${main.words}`} />}
        {rest.length > 0 && (
          <div className={s.insets}>
            {seen.map((c) => (
              <button key={c.id} type="button" className={s.inset} data-kind={c.kind} onClick={() => show(c.id)}>
                <span className={s.sr}>Show full frame: </span>
                <b dir="auto">{c.title}</b>
                {(c.when || c.org) && <i dir={c.org && c.kind !== 'project' ? 'auto' : 'ltr'}>{c.org && c.kind !== 'project' ? c.org : c.when}</i>}
                {c.beats[0].text && <span className={s.gist} dir="auto">{c.beats[0].text}</span>}
              </button>
            ))}
            {more > 0 && <p className={s.more}>and {more} more on the strip</p>}
          </div>
        )}
      </div>
      <div ref={shutter} className={s.shutter} aria-hidden="true" />
    </section>
  )
}
export default memo(Monitor)
