import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { Fleurons, Hand, Pilcrow, UnevenInk } from './Ornaments'
import { setSheet } from './specimen'
import { WIDTHS } from './type'
import s from './specimen.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'red', 'grey', 'bite']
const BIG = 48 // points: from here up the ink is a little uneven

const rough = ({ size, style }) => size.d >= BIG && style.weight >= 400 // hairlines would break up
const cx = (...names) => names.filter(Boolean).join(' ')

// Sizes differ between desk, tablet and phone. All three are in the page and CSS picks one,
// so the type and the label under it always agree.
const sizes = (size) => Object.fromEntries(WIDTHS.map((w) => [`--${w}`, `${size[w]}pt`]))
const typeset = (style, size) => ({ '--w': style.weight, ...(size && sizes(size)) })
const face = (style, big) => cx(s.ink, style.italic && s.italic, !style.family.latin && s.tall, big && s.uneven)

const Points = ({ size, extra = '' }) =>
  size.d === size.t && size.t === size.p ? (
    <b>
      {size.d}
      {extra} pt
    </b>
  ) : (
    WIDTHS.map((w) => (
      <b key={w} className={s[`at-${w}`]}>
        {size[w]}
        {extra} pt
      </b>
    ))
  )

const Label = ({ size, style, extra, children }) => (
  <p className={s.label}>
    {size && (
      <span className={s.size}>
        <bdi dir="ltr">
          <Points size={size} extra={extra} /> {style.label}
        </bdi>
      </span>
    )}
    {children}
  </p>
)

const Years = ({ children }) => (
  <span>
    <bdi dir="ltr">{children}</bdi>
  </span>
)

const Heading = ({ show, plain }) => (
  <h2 className={s.heading}>
    {show} <span>{plain}</span>
  </h2>
)

const Out = ({ href, children, ...rest }) => (href ? <a href={href} {...rest}>{children}</a> : children)

export default function TypeSpecimen({ resume, settings }) {
  const m = useMemo(() => setSheet(resume, settings), [resume, settings])
  const [inked, setInked] = useState(null)
  const [namePoints, setNamePoints] = useState(null)
  const root = useRef(null)
  const nameRef = useRef(null)
  const uid = useId()

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // The name is sized by the width of the sheet. This reads the size it came out at for its label, and
  // takes it down when letters turn out wider than reckoned.
  useEffect(() => {
    const el = nameRef.current
    const box = el.parentElement
    let live = true
    const read = () => {
      if (!live) return
      el.style.removeProperty('--trim')
      const over = el.scrollWidth / box.clientWidth
      if (over > 1.001) el.style.setProperty('--trim', String(0.99 / over))
      setNamePoints(Math.round(parseFloat(getComputedStyle(el).fontSize) * 0.75))
    }
    const watch = new ResizeObserver(read)
    watch.observe(box)
    document.fonts?.ready.then(read)
    return () => {
      live = false
      watch.disconnect()
    }
  }, [m])

  // One sample: whatever is inside it, and the note that explains it. Where there is no hover a tap inks it.
  const sample = (id, { note, className, linked }) => {
    const key = `${uid}${id}`
    return {
      note: note ? (
        <div className={s.note} id={`${key}-note`}>
          <p className={s.noteHead} dir="auto">
            {note.head}
          </p>
          {note.body.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </div>
      ) : null,
      textId: `${key}-text`,
      noteId: note ? `${key}-note` : undefined,
      props: {
        className: cx(s.sample, className),
        role: 'group',
        'aria-labelledby': `${key}-text`,
        // a sample with a link in it is reached through the link
        ...(linked ? {} : { tabIndex: 0, 'aria-describedby': note ? `${key}-note` : undefined }),
        'data-inked': inked === id || undefined,
        onClick: (e) => {
          if (e.target.closest('a') || window.matchMedia('(hover: hover)').matches) return
          setInked((now) => (now === id ? null : id))
        },
      },
    }
  }

  const { name, lead, jobs, runOn, middle, texts, projects, moreProjects, skills, education, contact } = m
  const nameSample = sample('name', { note: name.note, className: cx(s.row, s.nameRow) })
  const leadSample = lead && sample('lead', { note: lead.note, className: cx(s.row, s.leadRow) })
  const runOnSample = runOn && sample('runon', { note: runOn.note, className: cx(s.row, s.job) })
  const long = texts.filter((t) => t.long)
  const short = texts.filter((t) => !t.long)

  const textCell = (t) => {
    const x = sample(t.kind, { note: t.note, className: cx(s.cell, s[t.kind]) })
    return (
      <div key={t.kind} {...x.props}>
        <Label size={t.size} style={t.style} />
        <div id={x.textId} className={cx(face(t.style), t.long && s.columns)} style={typeset(t.style, t.size)}>
          {t.runs ? (
            <p>
              {t.runs.map((r, i) => (
                <span key={i} className={s.run}>
                  <Pilcrow className={s.pilcrow} />
                  <b dir="auto">{r.name}.</b> {r.text}{' '}
                </span>
              ))}
            </p>
          ) : (
            t.paragraphs.map((p, i) => (
              <p key={i} dir="auto">
                {p}
              </p>
            ))
          )}
        </div>
        {x.note}
      </div>
    )
  }

  return (
    <div ref={root} className={cx(s.sheet, fontVars)} style={colors} dir={m.rtl ? 'rtl' : 'ltr'}>
      <UnevenInk />
      <noscript>
        <style>{`.${s.note.split(' ')[0]}{position:static!important;opacity:1!important;width:auto!important;margin-top:6px}.${s.hint.split(' ')[0]}{display:none!important}`}</style>
      </noscript>

      <main>
        <div className={s.strip}>
          <p className={s.who}>
            {m.strip.map((t) => (
              <span key={t} dir="auto">
                {t}
              </span>
            ))}
          </p>
          <p className={s.hint}>
            <Hand className={s.hand} />
            <span className={s.withPointer}>Rest on a line to ink it and read its note</span>
            <span className={s.withFinger}>Tap a line to ink it</span>
          </p>
        </div>

        <div className={s.head}>
          <div {...nameSample.props}>
            <Label>
              <span className={s.nameSize}>
                <bdi dir="ltr">
                  {namePoints ? (
                    <b>{namePoints} pt</b>
                  ) : (
                    WIDTHS.map((w) => (
                      <b key={w} className={s[`at-${w}`]}>
                        {Math.round(Math.min({ d: 1048, t: 628, p: 350 }[w] / name.fit[w].widest, name.fit[w].cap) * 0.75)} pt
                      </b>
                    ))
                  )}{' '}
                  {name.style.label}
                </bdi>
              </span>
            </Label>
            <div className={s.nameBox}>
              <h1
                ref={nameRef}
                id={nameSample.textId}
                className={cx(face(name.style, true), s.name)}
                style={{
                  '--w': name.style.weight,
                  '--lead': name.leading,
                  ...Object.fromEntries(WIDTHS.map((w) => [`--${w}`, `min(${(100 / name.fit[w].widest).toFixed(3)}cqi, ${name.fit[w].cap.toFixed(1)}px)`])),
                }}
              >
                {name.words.map((word, i) => (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    {i > 0 && WIDTHS.filter((w) => name.fit[w].breaks.includes(i)).map((w) => <br key={w} className={s[`at-${w}`]} />)}
                    {word}
                  </Fragment>
                ))}
              </h1>
            </div>
            {nameSample.note}
          </div>

          {lead && (
            <div {...leadSample.props}>
              <Label size={lead.size} style={lead.style} />
              <p id={leadSample.textId} dir="auto" className={cx(face(lead.style), s.set, s.lead)} style={typeset(lead.style, lead.size)}>
                {lead.text}
              </p>
              {leadSample.note}
            </div>
          )}
        </div>

        {jobs.length > 0 && (
          <section className={s.section}>
            <Heading show="Waterfall" plain="Experience" />
            <div className={s.waterfall}>
              {jobs.map((j, i) => {
                const x = sample(`job${i}`, { note: j.note, className: cx(s.row, s.job) })
                return (
                  <div key={i} {...x.props}>
                    <Label size={j.size} style={j.style}>
                      {j.employer && (
                        <span className={s.employer} dir="auto">
                          <Out href={j.url}>{j.employer}</Out>
                        </span>
                      )}
                      {j.years && <Years>{j.years}</Years>}
                    </Label>
                    <h3 id={x.textId} dir="auto" className={cx(face(j.style, rough(j)), s.set)} style={typeset(j.style, j.size)}>
                      {j.text}
                    </h3>
                    {x.note}
                  </div>
                )
              })}
              {runOn && (
                <div {...runOnSample.props}>
                  <Label size={{ d: 12, t: 12, p: 12 }} style={runOn.style} />
                  <p id={runOnSample.textId} className={cx(face(runOn.style), s.set, s.runOn)} style={typeset(runOn.style, { d: 12, t: 12, p: 12 })}>
                    {runOn.jobs.map((j, i) => (
                      <Fragment key={i}>
                        <Pilcrow className={s.pilcrow} />
                        <b dir="auto">{j.title}</b>
                        {j.rest && `, ${j.rest}`}. {j.summary}{' '}
                      </Fragment>
                    ))}
                  </p>
                  {runOnSample.note}
                </div>
              )}
            </div>
          </section>
        )}

        {middle.length > 0 && (
          <section className={cx(s.section, s.band)}>
            <Heading show="Display" plain="Beyond the work" />
            <div className={s.middle}>
              {middle.map((x, i) => {
                const c = sample(`middle${i}`, { note: x.note, linked: Boolean(x.href), className: cx(s.cell, x.full && s.full) })
                return (
                  <div key={i} {...c.props}>
                    <Label size={x.size} style={x.style} />
                    <p id={c.textId} dir="auto" className={cx(face(x.style, rough(x)), s.set)} style={typeset(x.style, x.size)}>
                      <Out href={x.href} aria-describedby={c.noteId}>
                        {x.text}
                      </Out>
                    </p>
                    {x.also?.length > 0 && <p className={s.also}>{x.also.map((t) => <span key={t} dir="auto">{t}</span>)}</p>}
                    {c.note}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {texts.length > 0 && (
          <section className={cx(s.section, s.band)}>
            <Heading show="Text sizes" plain="In detail" />
            <div>
              {short.length > 0 && <div className={s.texts}>{short.map(textCell)}</div>}
              {long.map(textCell)}
            </div>
          </section>
        )}

        {projects.length > 0 && (
          <section className={cx(s.section, s.band)}>
            <Heading show="Paragraphs" plain="Projects" />
            <div>
              <div className={s.projects} data-count={Math.min(3, projects.length)}>
                {projects.map((p, i) => {
                  const x = sample(`project${i}`, { note: p.note, linked: Boolean(p.href), className: s.cell })
                  return (
                    <article key={i} {...x.props}>
                      <Label size={{ d: p.text ? 13 : 20, t: p.text ? 13 : 20, p: p.text ? 13 : 20 }} extra={p.text ? ' and 20' : ''} style={p.style}>
                        {p.years && <Years>{p.years}</Years>}
                      </Label>
                      <div className={face(p.style)} style={typeset(p.style)}>
                        <h3 id={x.textId} dir="auto">
                          <Out href={p.href} aria-describedby={x.noteId}>
                            {p.name}
                          </Out>
                        </h3>
                        {p.text && <p dir="auto">{p.text}</p>}
                      </div>
                      {x.note}
                    </article>
                  )
                })}
              </div>
              {moreProjects.length > 0 && (
                <ul className={s.moreProjects}>
                  {moreProjects.map((p, i) => {
                    const x = sample(`more${i}`, { note: p.note, linked: Boolean(p.href), className: s.cell })
                    return (
                      <li key={i}>
                        <div {...x.props}>
                          <div className={face(p.style)} style={typeset(p.style)}>
                            <h3 id={x.textId} dir="auto">
                              <Out href={p.href} aria-describedby={x.noteId}>
                                {p.name}
                              </Out>
                            </h3>
                            {p.text && <p dir="auto">{p.text}</p>}
                          </div>
                          <Label size={{ d: 12, t: 12, p: 12 }} style={p.style}>
                            {p.years && <Years>{p.years}</Years>}
                          </Label>
                          {x.note}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        )}

        {skills.length > 0 && (
          <section className={s.section}>
            <Heading show="Character set" plain="Skills" />
            <div className={s.waterfall}>
              {skills.map((k, i) => {
                const x = sample(`skill${i}`, { note: k.note, className: cx(s.row, s.family) })
                return (
                  <div key={i} {...x.props}>
                    <div className={s.label}>
                      <h3 dir="auto">{k.name}</h3>
                      <span className={s.size}>
                        <bdi dir="ltr">
                          <b>13 pt</b> {k.style.label}
                        </bdi>
                      </span>
                    </div>
                    <ul id={x.textId} className={cx(face(k.style), s.glyphs)} style={typeset(k.style)}>
                      {k.set.map((w, n) => (
                        <li key={n} dir="auto">
                          {w}
                        </li>
                      ))}
                    </ul>
                    {x.note}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {education.length > 0 && (
          <section className={cx(s.section, s.band)}>
            <Heading show="Also available" plain="Education" />
            <ul className={s.schools}>
              {education.map((e, i) => {
                const x = sample(`school${i}`, { note: e.note, linked: Boolean(e.url), className: s.cell })
                return (
                  <li key={i}>
                    <div {...x.props}>
                      <p id={x.textId} className={cx(face(e.style), s.caps)} style={typeset(e.style)}>
                        <Out href={e.url} aria-describedby={x.noteId}>
                          <span dir="auto">{e.text}</span>
                          {e.school && (
                            <>
                              , <span dir="auto">{e.school}</span>
                            </>
                          )}
                        </Out>
                      </p>
                      {x.note}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </main>

      <footer>
        <Fleurons className={s.fleurons} />
        {contact.length > 0 && (
          <div className={s.imprint}>
            <Heading show="Enquiries to" plain="Contact" />
            <div>
              <p className={cx(s.sample, s.enquiry)}>
                <Hand className={s.hand} />
                <a className={cx(face(contact[0].style), s.set)} href={contact[0].href} style={typeset(contact[0].style, contact[0].size)}>
                  {contact[0].text}
                </a>
              </p>
              {contact.length > 1 && (
                <ul className={s.links}>
                  {contact.slice(1).map((c, i) => (
                    <li key={i} className={s.sample}>
                      <a href={c.href}>
                        <span dir="auto">{c.label}</span> <span className={s.ink}>{c.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
        <p className={s.colophon} dir="auto">
          Shown in {m.family}, with labels in Commissioner.
        </p>
      </footer>
    </div>
  )
}
