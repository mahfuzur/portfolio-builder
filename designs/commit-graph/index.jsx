import { useEffect, useMemo, useRef, useState } from 'react'
import Gutter, { Mark } from './Gutter'
import { fonts } from './fonts'
import { build, cut } from './model'
import s from './graph.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'ink', 'main', 'projects', 'study', 'muted']
const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u
const NIB = 720 // how fast the pen runs, in pixels a second; it hurries when the visitor is far ahead

const mail = (href) => href.startsWith('mailto:')

function Links({ links }) {
  return (
    <ul className={s.links}>
      {links.map((l, i) => (
        <li key={i}>
          {l.name && <span>{l.name}</span>}
          <a href={l.href} {...(mail(l.href) ? {} : { rel: 'noopener' })}>
            {l.text}
          </a>
        </li>
      ))}
    </ul>
  )
}

function Part({ part }) {
  return (
    <div className={s.part}>
      {part.title && <h3>{part.title}</h3>}
      {part.points ? (
        <ul className={s.points}>
          {part.text.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ul>
      ) : (
        part.text?.map((t, i) => <p key={i} dir="auto">{t}</p>)
      )}
      {part.tags?.length > 0 && (
        <ul className={s.tags}>
          {part.tags.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {part.links?.length > 0 && <Links links={part.links} />}
    </div>
  )
}

// the newest message is written word after word, so it can wrap anywhere
function Written({ text }) {
  let at = 0
  return text.split(/(\s+)/).map((w, i) => {
    const n = Array.from(w).length
    const from = at
    at += n
    return w.trim() ? (
      <span key={i} className={s.word} style={{ '--from': from, '--n': n }}>
        {w}
      </span>
    ) : (
      ' '
    )
  })
}

export default function CommitGraph({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const { rows, branches, words, say } = m
  const [open, setOpen] = useState(() => new Set(rows.length < 4 ? rows.map((r) => r.id) : [])) // a very short history stands open
  const [follow, setFollow] = useState(null)
  const [at, setAt] = useState(-1) // the entry last stepped to on the followed branch
  const [reached, setReached] = useState(-1) // the lowest entry the pen has come to
  const [written, setWritten] = useState(false) // the newest message is only written once
  const [live, setLive] = useState(false)
  const rootRef = useRef(null)
  const graphRef = useRef(null)
  const coverRef = useRef(null)
  const rowRefs = useRef([])
  const buttons = useRef([])
  const from = useRef(null) // what had the focus when a branch was chosen

  const draw = settings?.draw !== false
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : RTL.test(m.name) ? 'rtl' : 'ltr'
  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  // the page behind takes the paper's colour, so nothing else shows when the page is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--ground')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // The pen. A sheet of paper covers the graph and is drawn back down the page as the visitor scrolls,
  // so the lines grow downward; an entry's dot and message come when the pen gets to it.
  useEffect(() => {
    setLive(true)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const all = rows.length - 1
    if (!draw || still.matches) {
      setReached(all)
      return
    }
    let pen = 0
    let done = -1
    let frame = 0
    let last = 0
    let rest = 0.55 // the stroke under the name comes first
    const y = (i) => rowRefs.current[i].offsetTop + 48
    const step = (now) => {
      frame = 0
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      const box = graphRef.current.getBoundingClientRect()
      let target = Math.min(box.height, window.innerHeight * 0.95 - box.top)
      // it never rests between the top of an entry and its dot, where a curve would hang in the air
      const next = rowRefs.current.findIndex((_, i) => i > done && y(i) > target)
      if (next > 0) target = Math.min(target, rowRefs.current[next].offsetTop)
      if (rest > 0) rest -= dt
      else if (pen < target) pen = Math.min(target, pen + Math.max(NIB, (target - pen) * 5) * dt)
      // an entry opened further up moves the drawn part down; it stays drawn
      if (done >= 0) pen = Math.max(pen, y(done) + 20)
      coverRef.current.style.transform = `translateY(${pen}px)`
      const before = done
      while (done < all && y(done + 1) <= pen) done++
      if (done !== before) setReached(done)
      if (pen < target - 0.5 || rest > 0) frame = requestAnimationFrame(step)
      else last = 0
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }
    wake()
    const size = new ResizeObserver(wake)
    size.observe(graphRef.current)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [rows, draw])

  const smooth = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')
  const toggle = (id) => {
    setWritten(true)
    setOpen((o) => {
      const n = new Set(o)
      if (!n.delete(id)) n.add(id)
      return n
    })
  }
  const unfold = (i) => {
    setWritten(true)
    setOpen((o) => new Set(o).add(rows[i].id))
  }
  // goes to an entry; `read` also opens it
  const go = (i, read) => {
    if (read) unfold(i)
    buttons.current[i]?.focus({ preventScroll: true })
    rowRefs.current[i]?.scrollIntoView({ block: 'center', behavior: smooth() })
  }

  const mine = follow ? rows.flatMap((r, i) => (r.branch === follow ? [i] : [])) : []
  const span = follow ? [mine[0], mine[mine.length - 1]] : null
  const branch = follow && branches.find((b) => b.id === follow)
  const stop = () => {
    setFollow(null)
    from.current?.focus({ preventScroll: true })
  }
  const start = (id, e, i) => {
    if (follow === id) return stop()
    from.current = e.currentTarget
    const own = rows.flatMap((r, n) => (r.branch === id ? [n] : []))
    setFollow(id)
    setAt(i ?? own[0])
    if (i === undefined) rowRefs.current[own[0]]?.scrollIntoView({ block: 'center', behavior: smooth() })
  }
  const walk = (by) => {
    const next = mine[mine.indexOf(at) + by]
    if (next === undefined) return
    setAt(next)
    unfold(next)
    rowRefs.current[next]?.scrollIntoView({ block: 'center', behavior: smooth() })
  }

  const onKey = (e) => {
    if (e.key === 'Escape' && follow) return stop()
    const i = buttons.current.indexOf(e.target)
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const path = follow ? mine : rows.map((_, n) => n)
    const now = path.indexOf(i)
    const to =
      e.key === 'ArrowDown'
        ? now < 0
          ? path.find((n) => n > i)
          : path[now + 1]
        : e.key === 'ArrowUp'
          ? now < 0
            ? path.findLast((n) => n < i)
            : path[now - 1]
          : e.key === 'Home'
            ? path[0]
            : e.key === 'End'
              ? path[path.length - 1]
              : null
    if (to === null) return
    e.preventDefault()
    if (to === undefined) return
    if (follow) setAt(to)
    go(to)
  }

  const writes = rows.length > 1 && rows[0].kind === 'next' ? 1 : 0
  const longest = Math.max(...m.name.split(/[\s-]+/).map((w) => Array.from(w).length))
  const projects = branches.filter((b) => b.color === 'project').length
  const studies = branches.length - projects
  const followable = branches.filter((b) => rows.filter((r) => r.branch === b.id).length > 1).length

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${fonts}`}
      dir={dir}
      style={{ ...colors, '--longest': Math.max(6, longest) }}
      data-live={live ? '' : undefined}
      data-draw={draw ? '' : undefined}
      data-follow={follow ? '' : undefined}
      data-rail={branches.length ? '' : undefined}
      onKeyDown={onKey}
    >
      <main className={s.page}>
        <h1 className={s.name} data-long={Array.from(m.name).length > 22 ? '' : undefined}>
          <span>{m.name}</span>
        </h1>

        <div className={s.graph} ref={graphRef}>
          <span className={s.sheet} aria-hidden="true">
            <span ref={coverRef} />
          </span>

          <div className={s.head}>
            {m.line && <p className={s.about} dir="auto">{m.line}</p>}
            {m.facts.length > 0 && (
              <p className={s.facts}>
                {m.facts.map((f, i) => (
                  <span key={i}>{f}</span>
                ))}
              </p>
            )}
            {m.legend.length > 0 && (
              <section className={s.legend} aria-label={words.skills}>
                {m.legend.map((g, i) => (
                  <div key={i}>
                    {g.name && <h2>{g.name}</h2>}
                    <ul>
                      {g.items.map((k, n) => (
                        <li key={n}>
                          {k.row && (
                            <button type="button" className={s.add} onClick={() => go(rows.findIndex((r) => r.id === k.row), true)}>
                              {k.name}
                            </button>
                          )}
                          {/* on a phone the legend is read, not pressed */}
                          <span className={k.row ? s.plain : undefined}>{k.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            )}
            {branches.length > 0 && (
              <ul className={s.key}>
                {m.jobs > 0 && (
                  <li>
                    <Mark color="main" /> {words.mainLine}
                  </li>
                )}
                {projects > 0 && (
                  <li>
                    <Mark color="project" /> {words.projects}
                  </li>
                )}
                {studies > 0 && (
                  <li>
                    <Mark color="study" /> {words.studies}
                  </li>
                )}
              </ul>
            )}
          </div>

          <h2 className={s.sr}>{words.history}</h2>
          <ol className={s.rows}>
            {rows.map((r, i) => {
              const isOpen = open.has(r.id)
              const on = i <= reached
              const dim = follow && r.branch !== follow
              const during = dim && r.kind === 'job' && branch.beside.includes(r.name) // the job the branch ran beside stays in view
              const shown = isOpen ? r.message : cut(r.message)
              return (
                <li
                  key={r.id}
                  ref={(el) => {
                    rowRefs.current[i] = el
                  }}
                  className={s.row}
                  data-kind={r.kind}
                  data-tight={r.tight ? '' : undefined}
                  data-open={isOpen ? '' : undefined}
                  data-on={on ? '' : undefined}
                  data-dim={dim ? (during ? 'half' : 'yes') : undefined}
                  data-at={follow && at === i ? '' : undefined}
                >
                  <Gutter row={r} wide={m.wide[i]} narrow={m.narrow[i]} first={!i} last={i === rows.length - 1} follow={follow} within={span && i >= span[0] && i <= span[1]} />
                  <div className={s.entry}>
                    <span className={s.date} dir="auto">{r.date || (r.kind === 'job' || r.kind === 'loop' ? words.undated : '')}</span>
                    <div className={s.say}>
                      <button
                        type="button"
                        ref={(el) => {
                          buttons.current[i] = el
                        }}
                        className={s.message}
                        aria-expanded={isOpen}
                        aria-controls={`${r.id}-text`}
                        onClick={() => {
                          toggle(r.id)
                          if (r.branch && r.branch === follow) setAt(i)
                        }}
                      >
                        <span className={s.text} dir="auto">{i === writes && !written ? <Written text={shown} /> : shown}</span>
                        <span className={s.sr}>, {r.branch ? say('onBranch', { name: r.name }) : words.onMain}</span>
                      </button>
                      {r.employer && <span className={s.employer}>{r.employer}</span>}
                      {r.of && <span className={s.of}>{r.of}</span>}
                      {r.label && !r.follow && (
                        <span className={s.of} data-color={r.color}>
                          {r.label}
                        </span>
                      )}
                      {r.follow && (
                        <button type="button" className={s.follow} data-color={r.color} aria-pressed={follow === r.branch} onClick={(e) => start(r.branch, e, i)}>
                          <Mark color={r.color} />
                          <span className={r.named ? undefined : s.sr}>
                            {r.named ? <span className={s.sr}>{words.follow} </span> : `${words.follow} `}
                            {r.name}
                          </span>
                          {!r.named && <span aria-hidden="true">{follow === r.branch ? words.following : words.follow}</span>}
                        </button>
                      )}
                      {r.adds.length > 0 && (
                        <p className={s.adds}>
                          <span>{words.adds}</span>
                          {r.adds.map((a) => (
                            <span key={a} className={s.add}>
                              {a}
                            </span>
                          ))}
                        </p>
                      )}
                      {r.quick?.length > 0 && !isOpen && (
                        <p className={s.quick}>
                          {r.quick.map((l, n) => (
                            <a key={n} href={l.href} {...(mail(l.href) ? {} : { rel: 'noopener' })}>
                              {l.name}
                            </a>
                          ))}
                        </p>
                      )}
                    </div>
                    <div className={s.body} id={`${r.id}-text`}>
                      <div>
                        <div className={s.parts}>
                          {r.parts.map((p, n) => (
                            <Part key={n} part={p} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>

          {branches.length > 0 && (
            <nav className={s.rail} aria-label={words.lines}>
              <div>
                <p dir="auto">
                  {words.hint} {followable > 0 && words.hintFollow}
                </p>
                <ul>
                  {branches
                    .map((b) => [b, rows.findIndex((r) => r.branch === b.id)])
                    .sort((a, b) => a[1] - b[1])
                    .map(([b]) => (
                      <li key={b.id}>
                        <button type="button" aria-pressed={follow === b.id} onClick={(e) => start(b.id, e)}>
                          <Mark color={b.color} />
                          <span>
                            {b.name}
                            {b.when && <small dir="auto">{b.when}</small>}
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            </nav>
          )}
        </div>
      </main>

      <div aria-live="polite" className={s.dock}>
        {branch && (
          <section className={s.bar} data-color={branch.color} aria-label={`${words.following} ${branch.name}`}>
            <p>
              <span className={s.sr}>{words.following} </span>
              <b dir="auto">{branch.name}</b>
              {branch.beside.length > 0 && <span dir="auto">{say('ranBeside', { name: m.list(branch.beside) })}</span>}
            </p>
            {mine.length > 1 && (
              <>
                <span className={s.place} dir="ltr">
                  {Math.max(1, mine.indexOf(at) + 1)}/{mine.length}
                </span>
                <button type="button" aria-label={words.newer} disabled={mine.indexOf(at) <= 0} onClick={() => walk(-1)}>
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M9 15V3M4 8l5-5 5 5" />
                  </svg>
                </button>
                <button type="button" aria-label={words.older} disabled={mine.indexOf(at) >= mine.length - 1} onClick={() => walk(1)}>
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M9 3v12M4 10l5 5 5-5" />
                  </svg>
                </button>
              </>
            )}
            <button type="button" aria-label={words.stop} onClick={stop}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 4l10 10M14 4L4 14" />
              </svg>
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
