import { useEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import CoverArt from './CoverArt'
import { cut, length } from './model'
import s from './sleeve.module.css'

const Out = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
)

export const Front = ({ m, children }) => (
  <>
    <div className={s.type}>
      <h1 className={s.name} dir="auto" data-long={Array.from(m.name).length > 20 || undefined}>{m.name}</h1>
      {m.title && <p className={s.album} dir="auto" data-long={Array.from(m.title).length > 90 || undefined}>{m.title}</p>}
      {(m.role || m.place) && (
        <p className={s.role}>
          {m.role && <span dir="auto">{m.role}</span>}
          {m.place && <span dir="auto">{m.place}</span>}
        </p>
      )}
    </div>
    <div className={s.picture}>
      <CoverArt name={m.name} />
      {children}
    </div>
  </>
)

export const Credits = ({ skills }) => (
  <dl className={s.credits}>
    {skills.map((k, i) => (
      <div key={i}>
        <dt dir="auto">{k.name}</dt>
        {k.keywords.map((w, j) => (
          <dd key={j} dir="auto">{w}</dd>
        ))}
      </div>
    ))}
  </dl>
)

// What a track says, below its name.
export function Notes({ t, m, onGo }) {
  return (
    <>
      {t.words.map((w, i) => (
        <p key={i} dir="auto">{w}</p>
      ))}
      {t.points.length > 0 && (
        <ul className={s.points}>
          {t.points.map((w, i) => (
            <li key={i} dir="auto">{w}</li>
          ))}
        </ul>
      )}
      {t.groups.length > 0 && <Credits skills={t.groups} />}
      {t.tags.length > 0 && (
        <ul className={s.tags}>
          {t.tags.map((w, i) => (
            <li key={i} dir="auto">{w}</li>
          ))}
        </ul>
      )}
      {t.feat.length > 0 && (
        <p className={s.feat}>
          <span>Featuring</span>{' '}
          {t.feat.map((id, i) => {
            const at = m.where.get(id)
            const name = at?.name || m.bonus.find((b) => b.id === id)?.name
            return (
              <span key={id} dir="auto">
                {i > 0 && ', '}
                {at && onGo ? (
                  <button type="button" onClick={() => onGo(at)}>{name}</button>
                ) : (
                  name
                )}
              </span>
            )
          })}
        </p>
      )}
      {t.url && (
        <p>
          <Out href={t.url}>{plainUrl(t.url)}</Out>
        </p>
      )}
    </>
  )
}

export const Heading = ({ t, now, H = 'h3' }) => (
  <>
    <H className={s.trackName} dir="auto">{t.name}</H>
    {(t.by || t.when) && (
      <p className={s.by}>
        {t.by && <span dir="auto">{t.by}</span>}
        {t.when && <span dir="ltr" className={s.when}>{t.when}{now && length(t, now).text && ` (${length(t, now).text})`}</span>}
      </p>
    )}
  </>
)

export const Contact = ({ list }) => (
  <ul className={s.contact}>
    {list.map(([kind, text, href], i) => (
      <li key={i}>
        <a href={href}>
          <span dir="auto">{kind}</span>
          <b dir="auto">{text}</b>
        </a>
      </li>
    ))}
  </ul>
)

const Back = ({ m }) => (
  <>
    {m.skills.length > 0 && (
      <section>
        <h2 className={s.small}>Credits</h2>
        <Credits skills={m.skills} />
      </section>
    )}
    {m.schools.length > 0 && (
      <section>
        <h2 className={s.small}>Recorded at</h2>
        <ul className={s.schools}>
          {m.schools.map((e, i) => (
            <li key={i}>
              <b dir="auto">{e.url ? <Out href={e.url}>{e.name}</Out> : e.name}</b>
              {e.what && <span dir="auto">{e.what}</span>}
              {e.when && <span dir="ltr">{e.when}</span>}
            </li>
          ))}
        </ul>
      </section>
    )}
    {m.contact.length > 0 && (
      <section>
        <h2 className={s.small}>Write to</h2>
        <Contact list={m.contact} />
      </section>
    )}
  </>
)

// Uncovers the notes a line at a time, left to right like someone reading, over `ms`.
function useInk(ref, state, ms, onDone) {
  useEffect(() => {
    const el = ref.current
    if (state !== 'run' || !el) return
    let lines = []
    const measure = () => {
      const box = el.getBoundingClientRect()
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const found = []
      while (walk.nextNode()) {
        const range = document.createRange()
        range.selectNodeContents(walk.currentNode)
        for (const r of range.getClientRects()) if (r.width > 1) found.push({ top: r.top - box.top, bottom: r.bottom - box.top, wide: r.width })
      }
      found.sort((a, b) => a.top - b.top)
      lines = []
      for (const r of found) {
        const on = lines[lines.length - 1]
        if (on && r.top < on.bottom - (on.bottom - on.top) / 2) {
          on.bottom = Math.max(on.bottom, r.bottom)
          on.wide += r.wide
        } else lines.push({ ...r })
      }
      const all = lines.reduce((n, l) => n + l.wide + 40, 0) || 1
      let sum = 0
      for (const l of lines) {
        l.from = sum / all
        sum += l.wide + 40
        l.to = sum / all
      }
    }
    measure()
    let done = 0
    let last = 0
    let frame = requestAnimationFrame(function tick(time) {
      done += last ? Math.min(60, time - last) / ms : 0
      last = time
      if (done >= 1 || !lines.length) return onDone()
      const l = lines.find((x) => done < x.to) || lines[lines.length - 1]
      el.style.setProperty('--y', `${l.top - 2}px`)
      el.style.setProperty('--h', `${l.bottom - l.top + 6}px`)
      el.style.setProperty('--x', `${((done - l.from) / (l.to - l.from)) * 112}%`)
      frame = requestAnimationFrame(tick)
    })
    const size = new ResizeObserver(measure)
    size.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
    }
  }, [state, ms]) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function Sleeve({ m, view, onView, disc, side, track, now, ink, ms, onInked, onTrack, onGo, onFlip }) {
  const sides = m.discs[disc] || []
  const { tracks, letter } = sides[side] || { tracks: [], letter: 'A' }
  const t = tracks[track - 1]
  const body = useRef(null)
  const notes = useRef(null)
  const inside = useRef(null)
  const list = useRef(null)
  useInk(body, ink, ms, onInked)

  const firstTrack = useRef(true)
  useEffect(() => {
    if (firstTrack.current) {
      firstTrack.current = false
      return
    }
    notes.current.scrollTop = 0
    // on a phone the page scrolls and the turntable stays: bring the notes up to its edge
    if (track && view === 'inside' && getComputedStyle(notes.current).overflowY === 'visible') {
      const deck = parseFloat(getComputedStyle(notes.current).scrollMarginTop) || 0
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: notes.current.getBoundingClientRect().top + window.scrollY - deck, behavior: calm ? 'auto' : 'smooth' })
    }
    // a new side starts from its list again, and the covers from their top
    if ((!track || view !== 'inside') && getComputedStyle(notes.current).overflowY === 'visible') window.scrollTo({ top: 0 })
    // the chosen track keeps the keyboard's place in the list
    if (list.current?.contains(document.activeElement) && track) list.current.querySelectorAll('button')[track - 1]?.focus({ preventScroll: true })
  }, [track, side, disc, view])

  const open = () => {
    onView('inside')
    requestAnimationFrame(() => inside.current?.focus({ preventScroll: true }))
  }
  const lengths = tracks.map((x) => length(x, now).text)
  const hasInside = m.count + m.about.length > 0
  const hasBack = m.skills.length + m.schools.length + m.contact.length > 0

  return (
    <>
      <section className={s.bay} aria-label="Sleeve" data-view={view}>
        <div className={s.sleeve}>
          <div className={s.inside} inert={view !== 'inside'} ref={inside} tabIndex={-1}>
            <div className={s.index}>
              {tracks.length > 0 && (
                <>
                  <div className={s.sideHead}>
                    <h2>Side {letter}</h2>
                    <span>{m.discs.length > 1 ? `Disc ${disc + 1} of ${m.discs.length}` : m.catalogue}</span>
                    {sides.length > 1 && (
                      <button type="button" onClick={onFlip}>Side {letter === 'A' ? 'B' : 'A'}</button>
                    )}
                  </div>
                  <ol className={s.list} ref={list}>
                    {tracks.map((x, i) => (
                      <li key={x.id}>
                        <button type="button" aria-current={track === i + 1 || undefined} onClick={() => onTrack(i + 1)}>
                          <span className={s.no}>{i + 1}</span>
                          <span className={s.listName} dir="auto" title={cut(x.name) === x.name ? undefined : x.name}>{cut(x.name)}</span>
                          <span className={s.listBy} dir="auto">{x.kind === 'job' ? x.by : ''}</span>
                          <span className={s.length} dir="ltr">{lengths[i]}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                  {lengths.some((l) => l.includes(':')) && <p className={s.foot}>Lengths in years:months</p>}
                </>
              )}
            </div>
            <section className={s.notes} ref={notes} tabIndex={0} role="region" aria-label={t ? `Liner notes, track ${track}, ${t.name}` : 'Liner notes'}>
              {t ? (
                <>
                  <Heading t={t} now={now} />
                  <div
                    key={t.id}
                    ref={body}
                    className={`${s.words} ${s.ink}`}
                    data-ink={ink}
                    onFocus={ink === 'done' ? undefined : onInked}
                    onClick={ink === 'run' ? onInked : undefined}
                  >
                    <Notes t={t} m={m} onGo={onGo} />
                  </div>
                  {ink === 'run' && (
                    <button type="button" className={s.whole} onClick={onInked}>Show it all</button>
                  )}
                </>
              ) : (
                <>
                  <h3 className={s.small}>Liner notes</h3>
                  <div className={s.words}>
                    {m.about.map((w, i) => (
                      <p key={i} dir="auto" className={i ? undefined : s.lead}>{w}</p>
                    ))}
                    {!m.about.length && <p className={s.lead}>Put the needle on a track to read its notes.</p>}
                  </div>
                  <Bonus m={m} now={now} />
                </>
              )}
            </section>
          </div>

          <div className={s.back} inert={view !== 'back'}>
            <Back m={m} />
            <p className={s.imprint}>
              <span dir="auto">{m.name}</span>
              <span>{m.catalogue}</span>
            </p>
          </div>

          <div className={s.leaf} inert={view !== 'front'} onClick={view === 'inside' ? () => onView('front') : undefined}>
            <Front m={m}>
              {hasInside && (
                <button type="button" className={s.sticker} onClick={open}>
                  <b>Open the sleeve</b>
                  {m.count > 0 && <span dir="ltr">{m.count === 1 ? '1 track' : `${m.count} tracks`}</span>}
                </button>
              )}
            </Front>
            <div className={s.wear} aria-hidden="true" />
            <div className={s.shade} aria-hidden="true" />
          </div>
          <div className={s.spine} aria-hidden="true">
            <b>{m.name}</b>
            <span>{m.catalogue}</span>
          </div>
        </div>
      </section>
      <nav className={s.lip} aria-label="Sleeve">
        {[
          ['front', 'Cover'],
          hasInside && ['inside', 'Inside'],
          hasBack && ['back', 'Back'],
        ]
          .filter(Boolean)
          .map(([k, text]) => (
            <button key={k} type="button" aria-current={view === k ? 'true' : undefined} onClick={() => onView(k)}>
              <span>{text}</span>
            </button>
          ))}
      </nav>
    </>
  )
}

function Bonus({ m, now, H = 'h3' }) {
  if (!m.bonus.length) return null
  return (
    <div className={s.bonus}>
      <H className={s.small}>Bonus tracks</H>
      {m.bonus.map((t) => (
        <div key={t.id} className={s.words}>
          <Heading t={t} now={now} H={H === 'h3' ? 'h4' : 'h3'} />
          <Notes t={t} m={m} />
        </div>
      ))}
    </div>
  )
}

// The sleeve alone, with every note on it: what is shown when scripts are off or do not arrive.
export const Plain = ({ m }) => (
  <div className={s.plain}>
    <div className={s.plainCover}>
      <Front m={m} />
    </div>
    <div className={s.plainText}>
      {m.about.length > 0 && (
        <section>
          <h2 className={s.small}>Liner notes</h2>
          <div className={s.words}>
            {m.about.map((w, i) => (
              <p key={i} dir="auto">{w}</p>
            ))}
          </div>
        </section>
      )}
      {m.discs.flatMap((sides, d) =>
        sides.map(({ letter, tracks }) => (
          <section key={`${d}${letter}`}>
            <h2 className={s.small}>
              {m.discs.length > 1 && `Disc ${d + 1}, `}Side {letter}
            </h2>
            <ol>
              {tracks.map((t) => (
                <li key={t.id} className={s.words}>
                  <Heading t={t} />
                  <Notes t={t} m={m} />
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
      <Bonus m={m} H="h2" />
      <Back m={m} />
    </div>
  </div>
)
