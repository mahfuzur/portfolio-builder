// The parts of the page around the band: caption, rail, badges, satchel and the plain reading page.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PATCH, patchPoints } from './art'
import { hour } from './scene'
import s from './side-scroller.module.css'

export function Entry({ entry, level: H = 'h2', quiet }) {
  const { title, meta, paras = [], points = [], tags = [], links = [], contact = [] } = entry
  return (
    <>
      {!quiet && (
        <div className={s.head}>
          <H dir="auto">{title}</H>
          {meta && (
            <p className={s.meta} dir="auto">
              {meta}
            </p>
          )}
        </div>
      )}
      {paras.length + points.length + tags.length + links.length + contact.length > 0 && (
        <div className={s.said}>
          {paras.map((p, i) => (
            <p key={i} dir="auto">
              {p}
            </p>
          ))}
          {points.length > 0 && (
            <ul className={s.points}>
              {points.map((p, i) => (
                <li key={i} dir="auto">
                  {p}
                </li>
              ))}
            </ul>
          )}
          {tags.length > 0 && (
            <ul className={s.tags}>
              {tags.map((t, i) => (
                <li key={i} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {links.map(([text, href], i) => (
            <p key={i}>
              <a className={s.link} href={href} dir="ltr">
                {text}
              </a>
            </p>
          ))}
          {contact.length > 0 && (
            <ul className={s.contact}>
              {contact.map(([kind, text, href], i) => (
                <li key={i}>
                  <a href={href}>
                    <b dir="auto">{kind}</b>
                    <span dir="auto">{text}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

export function Caption({ id, entries, children }) {
  const box = useRef(null)
  const [long, setLong] = useState(false)
  useLayoutEffect(() => {
    const el = box.current
    el.scrollTop = 0
    const look = () => setLong(el.scrollHeight > el.clientHeight + 2)
    look()
    const size = new ResizeObserver(look)
    size.observe(el)
    return () => size.disconnect()
  }, [id])
  return (
    <div
      ref={box}
      className={s.caption}
      data-long={long || undefined}
      data-scrolls={long || undefined}
      tabIndex={long ? 0 : undefined}
      role={long ? 'region' : undefined}
      aria-label={long ? 'Caption' : undefined}
    >
      <div key={id} className={s.words} aria-live="polite" aria-atomic="true">
        {entries.map((e, i) => (
          <div key={i} className={s.entry} data-alone={Object.values(e).every((v) => !Array.isArray(v) || !v.length) || undefined}>
            <Entry entry={e} />
          </div>
        ))}
        {children}
      </div>
    </div>
  )
}

const ICONS = {
  home: (
    <>
      <path d="M4 27V13M24 27V13" />
      <path data-fill="" d="M1 8Q14 3 27 8L26 15Q14 11 2 15Z" />
    </>
  ),
  school: (
    <>
      <path data-fill="" d="M3 27V16H9V12L14 8L19 12V16H25V27Z" />
      <path d="M14 8V2" />
      <path data-fill="" d="M14 1.6L21 4L14 6.4Z" />
    </>
  ),
  street: <path data-fill="" d="M3 27V13L8.5 7L14 13V27ZM15.5 27V6H25V27Z" />,
  lane: (
    <>
      <path d="M14 27V4" />
      <path data-fill="" d="M5 5H20L25 9L20 13H5Z" />
      <path data-fill="" d="M23 15H10L6 18.5L10 22H23Z" />
    </>
  ),
  yard: (
    <>
      <path data-fill="" d="M3 27V13H25V27Z" />
      <path data-fill="" d="M2 11L22 4L23.4 7.6L3.4 14Z" />
    </>
  ),
  post: (
    <>
      <path d="M12 27V18" />
      <path data-fill="" d="M4 19V10L12 5L20 10V19Z" />
      <path d="M22 17V6H27V10H22" />
    </>
  ),
}

export function Rail({ stages, stage, furthest, onGo, railRef }) {
  const strip = useRef(null)
  useEffect(() => {
    const el = strip.current
    const li = el?.querySelectorAll('li')[stage]
    if (!li || el.scrollWidth <= el.clientWidth) return
    const [a, b] = [el.getBoundingClientRect(), li.getBoundingClientRect()]
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: still ? 'auto' : 'smooth' })
  }, [stage])
  return (
    <nav className={s.rail} aria-label="Stages" ref={strip}>
      <ol ref={railRef} style={{ '--n': stages.length }}>
        {stages.map((st, i) => (
          <li key={st.id} data-seen={i <= furthest || undefined}>
            <button type="button" aria-current={i === stage ? 'step' : undefined} onClick={(e) => onGo(i, e)}>
              <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
                {ICONS[st.kind]}
              </svg>
              <span dir="auto">{st.title}</span>
            </button>
          </li>
        ))}
        <li className={s.marker} aria-hidden="true">
          <svg viewBox="0 0 20 24" width="20" height="24">
            <path d="M8 21V24M12.5 21V24" />
            <path data-coat="" d="M4.6 9Q3 1 9.8 .8Q15.4 1.2 15 9L16.6 21H4Z" />
            <path data-scarf="" d="M.5 9.5L5 8H15.2V11.6H5L1.5 13.5Z" />
          </svg>
        </li>
      </ol>
    </nav>
  )
}

export function Patch({ badge, size = 26, hollow }) {
  const at = (a) =>
    patchPoints(badge.shape, a)
      .map((p) => p.map((v) => v.toFixed(1)).join(','))
      .join(' ')
  const color = PATCH[badge.shape % PATCH.length]
  return (
    <svg viewBox="-14 -14 28 28" width={size} height={size} aria-hidden="true" className={s.patch} data-hollow={hollow || undefined}>
      <polygon points={at(13)} className={s.rim} />
      <polygon points={at(11.2)} style={hollow ? undefined : { fill: color }} />
      <polygon points={at(9)} className={s.stitch} />
      {!hollow && (
        <text textAnchor="middle" y="4.2">
          {[...badge.name][0].toLocaleUpperCase()}
        </text>
      )}
    </svg>
  )
}

export const Bag = () => (
  <svg viewBox="0 0 34 30" width="34" height="30" aria-hidden="true" className={s.bag}>
    <path d="M8 10Q9 1 17 1T26 10" fill="none" stroke="#6b4428" strokeWidth="2.4" />
    <path d="M3 9H31L30 28H4Z" fill="#8a5a36" />
    <path d="M2 8H32L30 18L17 22L4 18Z" fill="#b57a49" />
    <rect x="14.4" y="16.5" width="5.2" height="7" rx="1" fill="#f2c96b" />
  </svg>
)

export function Satchel({ walk, found, opened, onOpen, onClose }) {
  const ref = useRef(null)
  // closed before it leaves the page, so the browser can hand the focus back to where it was
  useLayoutEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  const groups = walk.stages.map((st, i) => [st, walk.badges.filter((b) => b.stage === i)]).filter(([, list]) => list.length)
  const got = walk.badges.filter((b) => found.has(b.id)).length
  return (
    <dialog
      ref={ref}
      className={s.satchel}
      aria-labelledby="satchel"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={s.flap}>
        <h2 id="satchel">The satchel</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <div className={s.inside}>
        {groups.length > 0 && (
          <>
            <p className={`${s.count} ${s.en}`}>
              {got === walk.badges.length ? 'Every badge found.' : `${got} of ${walk.badges.length} badges found. The pale ones are still lying on the path.`}
            </p>
            <ul className={s.groups}>
              {groups.map(([st, list]) => (
                <li key={st.id}>
                  <h3 dir="auto">{st.title}</h3>
                  <ul>
                    {list.map((b) => (
                      <li key={b.id} data-found={found.has(b.id) || undefined}>
                        <Patch badge={b} size={34} hollow={!found.has(b.id)} />
                        <span dir="auto">
                          {b.name}
                          {b.named && <small>named here</small>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className={`${s.note} ${s.en}`}>
              {walk.badges.some((b) => b.named) ? 'A badge marked “named here” lies at the first stage whose own words mention it. The others are spread along the walk.' : 'The badges are spread along the walk.'}
            </p>
          </>
        )}
        {walk.parcels.length > 0 && (
          <>
            <h3 className={s.also}>Parcels</h3>
            <p className={`${s.count} ${s.en}`}>Caught with a jump on the walk, or opened here.</p>
            {walk.parcels.map((p) => (
              <details key={p.id} onToggle={(e) => e.currentTarget.open && onOpen(p.id)}>
                <summary>
                  <span dir="auto">{p.entries[0].title}</span>
                  <small>{opened.has(p.id) ? 'opened' : walk.stages[p.stage].title}</small>
                </summary>
                <div className={s.entry}>
                  <Entry entry={p.entries[0]} quiet />
                </div>
              </details>
            ))}
          </>
        )}
      </div>
    </dialog>
  )
}

// Everything at once, for reading: also what is there when scripts are off, and what is printed
export function Page({ walk, colors, onBack }) {
  return (
    <main className={s.page}>
      <header>
        <h1 dir="auto" tabIndex={-1}>
          {walk.name}
        </h1>
        {walk.label && <p dir="auto">{walk.label}</p>}
        {walk.where && <p dir="auto">{walk.where}</p>}
        {onBack && (
          <button type="button" className={s.back} onClick={onBack}>
            Back to the walk
          </button>
        )}
      </header>
      {walk.stages.map((st, i) => {
        const stops = walk.stops.filter((x) => x.stage === i && x.kind !== 'start')
        const parcels = walk.parcels.filter((p) => p.stage === i)
        const badges = walk.badges.filter((b) => b.stage === i)
        if (!stops.length && !parcels.length && !badges.length) return null
        const { sky, hills } = hour(st.t, colors)
        const entries = (st.whole || stops.flatMap((x) => x.entries)).filter((e) => !st.whole || e.paras.length + (e.points?.length || 0) + (e.links?.length || 0))
        return (
          <section key={st.id} style={{ '--sky': sky, '--hill': hills }}>
            <svg viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
              <path d={i % 2 ? 'M0 60V34Q160 4 330 30T700 26T1000 20T1200 36V60Z' : 'M0 60V22Q200 48 420 22T820 30T1200 14V60Z'} />
            </svg>
            <div className={s.inner} data-bare={!(entries.length + parcels.length + badges.length) || undefined}>
              <div className={s.side}>
                <h2 dir="auto">{st.title}</h2>
                {st.kind === 'street' ? st.whole[0].meta && <p dir="auto">{st.whole[0].meta}</p> : <p>{st.part}</p>}
              </div>
              <div className={s.main}>
                {entries.map((e, n) => (
                  <div key={n} className={s.entry}>
                    <Entry entry={e} level="h3" quiet={Boolean(st.whole) || e.title === st.title} />
                  </div>
                ))}
                {parcels.map((p) => (
                  <div key={p.id} className={s.entry}>
                    <Entry entry={p.entries[0]} level="h3" />
                  </div>
                ))}
                {badges.length > 0 && (
                  <div className={s.entry}>
                    <div className={s.head}>
                      <h3>Skills picked up here</h3>
                    </div>
                    <ul className={s.lying}>
                      {badges.map((b) => (
                        <li key={b.id}>
                          <Patch badge={b} size={28} />
                          <span dir="auto">{b.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </section>
        )
      })}
    </main>
  )
}
