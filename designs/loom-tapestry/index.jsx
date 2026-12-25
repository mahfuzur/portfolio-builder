import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { startLoom } from './loom'
import { build } from './model'
import { Address, Field, Link, Paragraphs, Points, Skein, Strip, Tassel, Tools } from './parts'
import { dark } from './weave'
import s from './loom.module.css'

// Years run from left to right in every script.
const When = ({ children }) => (
  <span className={s.when}>
    <bdi dir="ltr">{children}</bdi>
  </span>
)

// One job, project or course, between its own two pattern bands.
function Band({ x, kind }) {
  const told = x.text.length + x.points.length + (x.tags?.length || 0) > 0
  const title = x.link && x.url ? <Link href={x.url}>{x.title}</Link> : x.title
  return (
    <article className={s.band} data-kind={kind} style={x.side && { '--side': x.side.src, '--side-w': `${x.side.w}px`, '--side-h': `${x.side.h}px` }}>
      <Strip of={x.top} />
      <Field className={s.words}>
        <h3 className={s.title}>{title}</h3>
        {(x.org || x.when) && (
          <p className={s.facts}>
            {x.org && <span className={s.org}>{!x.link && x.url ? <Link href={x.url}>{x.org}</Link> : x.org}</span>}
            {x.when && <When>{x.when}</When>}
          </p>
        )}
        {told && (
          <div className={s.told}>
            <Paragraphs of={x.text} />
            <Points of={x.points} />
            {x.tags?.length > 0 && <p className={s.tags}>{x.tags.join(' · ')}</p>}
          </div>
        )}
      </Field>
      <Strip of={x.foot || x.top} />
    </article>
  )
}

// Beyond fifteen in a section, the earliest are single stripes that open.
const Stripe = ({ x, kind, field }) => (
  <details className={s.stripe}>
    <summary>
      <Field of={field} className={s.stripeLine}>
        <span className={s.stripeTitle}>{[x.title, x.org].filter(Boolean).join(' · ')}</span>
        {x.when && <When>{x.when}</When>}
      </Field>
    </summary>
    <Band x={x} kind={kind} />
  </details>
)

const Skills = ({ list }) =>
  list.map((g, i) => (
    <Field key={i} of={g.field} className={s.skill}>
      <h3>{g.name}</h3>
      {g.keywords.length > 0 && (
        <ul>
          {g.keywords.map((k, n) => (
            <li key={n}>{k}</li>
          ))}
        </ul>
      )}
    </Field>
  ))

const Notes = ({ list }) => (
  <Field className={s.notes}>
    {list.map((n, i) => (
      <div key={i} className={s.note}>
        <h3>{n.title}</h3>
        <div>
          {n.name && <p className={s.side}>{n.url ? <Link href={n.url}>{n.name}</Link> : n.name}</p>}
          <Paragraphs of={n.text} />
        </div>
      </div>
    ))}
  </Field>
)

export default function LoomTapestry({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const root = useRef(null)
  const rest = useRef(null)
  const canvas = useRef(null)
  const bare = useRef(null)
  const ribbon = useRef(null)
  const [here, setHere] = useState('heading') // the band being read
  const [open, setOpen] = useState(false) // the ribbon, on a phone
  const { heading, colors, sections } = m
  const contact = sections.find((x) => x.id === 'contact')

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.wall
    return () => {
      document.body.style.background = before
    }
  }, [colors.wall])

  // The cloth is woven by scrolling, unless the visitor asked for stillness: then it is finished already.
  useEffect(() => {
    const el = rest.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = null
    const begin = () => {
      stop?.()
      stop = null
      if (calm.matches) {
        el.dataset.state = 'done'
        return
      }
      if (el.dataset.state === 'done') return
      stop = startLoom({
        rest: el,
        canvas: canvas.current,
        bare: bare.current,
        rtl: m.dir === 'rtl',
        colors: { ...colors, well: dark(colors.wall, 0.34) },
        onYarn: (c) => root.current?.querySelectorAll('[data-skein]').forEach((n) => n.toggleAttribute('data-used', n.dataset.skein === c)),
      })
      if (!stop) el.dataset.state = 'done'
    }
    begin()
    calm.addEventListener('change', begin)
    return () => {
      calm.removeEventListener('change', begin)
      stop?.()
      el.dataset.state = ''
    }
  }, [m, colors])

  // which band is at the middle of the screen
  useEffect(() => {
    let frame = 0
    const look = () => {
      frame = 0
      const at = [...root.current.querySelectorAll('[data-band]')].filter((n) => n.getBoundingClientRect().top < window.innerHeight * 0.45)
      const end = window.scrollY > 8 && document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 4
      const bands = m.ribbon
      setHere(end ? bands[bands.length - 1].id : at[at.length - 1]?.dataset.band || 'heading')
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

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ribbon.current?.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', close)
    window.addEventListener('pointerdown', close)
    return () => {
      window.removeEventListener('keydown', close)
      window.removeEventListener('pointerdown', close)
    }
  }, [open])

  const go = (e, id) => {
    const to = document.getElementById(`band-${id}`)
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setOpen(false)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    to.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
    to.focus({ preventScroll: true })
  }

  const current = m.ribbon.find((x) => x.id === here) || m.ribbon[0]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={m.vars} dir={m.dir}>
      {m.ribbon.length > 1 && (
        <nav ref={ribbon} className={s.ribbon} aria-label={m.words.bands} data-open={open}>
          <button type="button" className={s.pull} aria-expanded={open} onClick={() => setOpen(!open)} style={{ '--c': current.field.colour, '--ink': current.field.ink, backgroundImage: current.field.ground }}>
            <span className={s.hidden}>{m.words.bands}: </span>
            {current.title}
          </button>
          <ul>
            {m.ribbon.map((x) => (
              <li key={x.id}>
                <a
                  href={`#band-${x.id}`}
                  onClick={(e) => go(e, x.id)}
                  aria-current={x.id === here ? 'true' : undefined}
                  style={{ '--c': x.field.colour, '--ink': x.field.ink, backgroundImage: x.field.ground }}
                >
                  <span>{x.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className={s.skeins} aria-hidden="true">
        {m.skeins.map((c, i) => (
          <span key={c} data-skein={c} data-used={i === 0 ? '' : undefined}>
            <Skein colour={c} />
          </span>
        ))}
      </div>

      <div className={s.loom}>
        <i className={`${s.post} ${s.postA}`} aria-hidden="true" />
        <i className={`${s.post} ${s.postB}`} aria-hidden="true" />
        <div className={s.beam} aria-hidden="true">
          <i />
        </div>

        <main className={s.cloth}>
          <header id="band-heading" data-band="heading" tabIndex={-1}>
            <Field className={s.heading}>
              <h1 className={s.name} style={{ '--n': heading.size }} data-long={heading.many || undefined}>
                <span>{heading.name}</span>
              </h1>
              {(heading.label || heading.where) && (
                <p className={s.role}>
                  {heading.label && <span>{heading.label}</span>}
                  {heading.where && <span>{heading.where}</span>}
                </p>
              )}
              {heading.line && <p className={s.lead}>{heading.line}</p>}
            </Field>
          </header>

          <div ref={rest} className={s.rest}>
            <Strip of={heading.strip} />

            {sections.map((x) =>
              x.id === 'about' ? (
                <Field key={x.id} className={s.about}>
                  <Paragraphs of={x.text} />
                </Field>
              ) : (
                <section key={x.id} id={`band-${x.id}`} data-band={x.id} aria-labelledby={`title-${x.id}`} tabIndex={-1}>
                  <Field className={s.gap} aria-hidden="true" />
                  <Strip of={x.opener} />
                  <Field of={x.field} className={s.opener}>
                    <h2 id={`title-${x.id}`}>{x.title}</h2>
                  </Field>
                  {x.full?.map((b, i) => (
                    <Band key={i} x={b} kind={x.id} />
                  ))}
                  {x.early?.map((b, i) => (
                    <Stripe key={i} x={b} kind={x.id} field={x.field} />
                  ))}
                  {x.id === 'skills' && <Skills list={x.list} />}
                  {x.id === 'notes' && <Notes list={x.list} />}
                </section>
              )
            )}

            <Field className={s.gap} aria-hidden="true" />
            <Strip of={m.last} />

            <div data-end="" className={s.fringe} data-many={contact && contact.list.length > 4 ? '' : undefined}>
              {contact && (
                <ul aria-labelledby="title-contact" style={{ '--n': contact.list.length }}>
                  {contact.list.map((l, i) => (
                    <li key={i} style={{ '--i': i }}>
                      <a href={l.href}>
                        <Tassel colour={l.colour} />
                        <span className={s.tag}>
                          <b>{l.label}</b>
                          <span>
                            <Address>{l.text}</Address>
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div ref={bare} className={s.bare} aria-hidden="true" />
            <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          </div>
        </main>

        <div className={s.foot} aria-hidden="true">
          <Tools />
        </div>
      </div>
    </div>
  )
}
