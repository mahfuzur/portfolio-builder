import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { breakOff, makeEdition, nameplate, roman } from './edition'
import { Band, Fleuron, MAX_BIRDS, MAX_RIDGES, Sunrise, Weather } from './Engraving'
import { fontVars } from './fonts'
import { emWidth, fit, headlineSize, makeUp, roomFor, headWidth } from './makeup'
import { reversePage } from './reverse'
import s from './broadsheet.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '#f3ead6', ink: '#1c1a17', faded: '#5b554b', showThrough: '#e4d8bf', stamp: '#a3231c' }
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Six columns on a desk, four on a tablet, two in between, one on a phone.
// Touch screens get taller links, so the page has to be made up with those in mind.
function useSheet() {
  const [cols, setCols] = useState(6)
  const [touch, setTouch] = useState(false)
  useBrowserLayout(() => {
    const at = [
      [6, window.matchMedia('(min-width: 1100px)')],
      [4, window.matchMedia('(min-width: 760px)')],
      [2, window.matchMedia('(min-width: 600px)')],
    ]
    const coarse = window.matchMedia('(pointer: coarse)')
    const read = () => {
      setCols(at.find(([, q]) => q.matches)?.[0] || 1)
      setTouch(coarse.matches)
    }
    read()
    const all = [coarse, ...at.map(([, q]) => q)]
    all.forEach((q) => q.addEventListener('change', read))
    return () => all.forEach((q) => q.removeEventListener('change', read))
  }, [])
  return [cols, touch]
}

function Headline({ item, open, onToggle, className, style, can = true }) {
  return (
    <h2 className={className} style={style} id={`${item.id}-headline`}>
      {can ? (
        <button type="button" aria-expanded={open} aria-controls={`${item.id}-rest`} onClick={() => onToggle(item.id)}>
          {item.headline}
        </button>
      ) : (
        <span>{item.headline}</span>
      )}
    </h2>
  )
}

function More({ item, open, onToggle }) {
  const word = open ? 'Fold' : 'Continued'
  return (
    <button type="button" className={s.more} aria-expanded={open} aria-controls={`${item.id}-rest`} aria-label={`${word}: ${item.headline}`} onClick={() => onToggle(item.id)}>
      <span>{word}</span>
    </button>
  )
}

const Block = ({ b, children }) => (
  <>
    {b.head && <h3 className={s.crosshead}>{b.head}</h3>}
    <p className={b.runOn ? s.runOn : undefined}>
      {children}
      {b.text}
    </p>
  </>
)

function RecordOf({ items }) {
  if (!items.length) return null
  return (
    <dl className={s.record}>
      {items.map(([k, v, href]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{href ? <a href={href}>{v}</a> : v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Article({ a, cols, span, page, open, onToggle, register }) {
  const { shown, held } = breakOff(a.blocks, roomFor(span))
  const { size } = headlineSize(a, cols, span, page)
  // in a single column a long dateline takes a line of its own; justified, its words would drift apart
  const dateline = a.dateline && <span className={`${s.dateline} ${!shown.length || (span === 1 && cols > 1 && a.dateline.length > 18) ? s.ownLine : ''}`}>{a.dateline}</span>
  const boxed = a.kind === 'project'
  // when the whole article is already printed there is nothing to open
  const more = held.length + a.record.length > 0
  // a line or two is not worth dividing between columns
  const short = !(open && more) && shown.reduce((n, b) => n + b.text.length, 0) < 90
  return (
    <article id={a.id} ref={(el) => register(a.id, el)} className={`${s.item} ${boxed ? s.feature : ''} ${open && more ? s.open : ''}`} style={{ '--span': span }} data-span={span}>
      <div className={boxed ? s.box : undefined}>
        {boxed && <Band name={a.headline} index={a.age} />}
        <Headline item={a} open={open} onToggle={onToggle} className={s.headline} style={{ '--f': size }} can={more} />
        {a.deck && <p className={s.deck}>{a.deck}</p>}
        <div className={`${s.body} ${short ? s.short : ''}`}>
          {shown.map((b, i) => (
            <Block key={i} b={b}>
              {i === 0 && dateline}
            </Block>
          ))}
          {!shown.length && dateline && <p>{dateline}</p>}
          {more && (
            <div id={`${a.id}-rest`} className={s.rest}>
              {held.map((b, i) => (
                <Block key={i} b={b} />
              ))}
              <RecordOf items={a.record} />
            </div>
          )}
        </div>
        {more && <More item={a} open={open} onToggle={onToggle} />}
      </div>
    </article>
  )
}

function Lead({ ed, cols, span, open, onToggle, register }) {
  const { lead, counts, name } = ed
  const { shown, held } = breakOff(lead.blocks, roomFor(3))
  const more = held.length > 0 || (lead.record.length > 0 && lead.blocks.length + (lead.opening ? 1 : 0) > 0)
  // with no story to print, the facts themselves are the story
  const bare = !more && lead.record.length > 0
  const thin = (lead.opening || '').length + shown.reduce((n, b) => n + b.text.length, 0) < 150
  const sizes = [92, 88, 84, 80, 76, 72, 68, 64, 60, 56, 52, 48, 44, 40, 36, 32, 29, 26, 24, 22]
  const style = {
    '--b6': fit(lead.headline || '', headWidth(6, 6), sizes, 2).size,
    '--b4': fit(lead.headline || '', headWidth(4, 4), sizes.slice(3), 3).size,
    '--b1': fit(lead.headline || '', 350, sizes.slice(9), 4).size,
  }
  const facts = [
    counts.posts > 0 && counts.posts <= MAX_RIDGES && plural(counts.posts, 'ridge for one post', `ridges for ${counts.posts} posts`),
    counts.projects > 0 && counts.projects <= MAX_BIRDS && plural(counts.projects, 'bird for one project', `birds for ${counts.projects} projects`),
  ].filter(Boolean)
  return {
    banner: lead.headline ? <Headline item={lead} open={open} onToggle={onToggle} className={`${s.banner} ${open ? s.bannerOpen : ''}`} style={style} can={more} /> : null,
    story: (
      <article
        key="lead"
        id="lead"
        ref={(el) => register('lead', el)}
        aria-labelledby={lead.headline ? 'lead-headline' : undefined}
        className={`${s.item} ${s.lead} ${span >= 4 ? (thin ? s.leadThin : s.leadWide) : ''} ${open ? s.open : ''}`}
        style={{ '--span': span }}
      >
        <div className={s.leadText}>
          {lead.byline && (
            <p className={s.byline}>
              <span>By {lead.byline}</span>
              {lead.role && <span className={s.role}>{lead.role}</span>}
            </p>
          )}
          {lead.deck && <p className={s.deck}>{lead.deck}</p>}
          {lead.opening && <p className={s.opening}>{lead.opening}</p>}
          {shown.map((b, i) => (
            <Block key={i} b={b} />
          ))}
          {bare && <RecordOf items={lead.record} />}
          {span > 1 && thin && <div className={s.filler} aria-hidden="true" />}
        </div>
        <figure className={s.picture}>
          <div>
            <Sunrise name={name} ridges={counts.posts} birds={counts.projects} />
          </div>
          {facts.length > 0 && <figcaption>This morning, engraved from the record: {facts.join(', ')}.</figcaption>}
        </figure>
        {more && (
          <>
            <div id="lead-rest" className={`${s.rest} ${s.leadRest}`}>
              {held.map((b, i) => (
                <Block key={i} b={b} />
              ))}
              <RecordOf items={lead.record} />
            </div>
            <More item={lead} open={open} onToggle={onToggle} />
          </>
        )}
      </article>
    ),
  }
}

function Inside({ item, at, cols, onJump }) {
  const pages = [1, 2].map((p) => item.articles.filter((a) => (at.get(a.id)?.[0] || 1) === p)).filter((list) => list.length)
  return (
    <section className={`${s.item} ${s.inside}`} aria-labelledby="inside-today">
      <div>
        <h2 id="inside-today">Inside Today</h2>
        {item.articles.length > 1 && (
          <ul className={s.index}>
            {pages.flatMap((list, p) => [
              <li key={p} className={s.indexHead}>
                <span>{p ? 'Page two' : 'Front page'}</span>
                {cols > 1 && <span>Col.</span>}
              </li>,
              ...list.map((a) => (
                <li key={a.id}>
                  <a
                    href={`#${a.id}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return
                      e.preventDefault()
                      onJump(a.id)
                    }}
                  >
                    <span>{a.label}</span>
                    {cols > 1 && (
                      <>
                        <i aria-hidden="true" />
                        <span className={s.folio}>{at.get(a.id)?.[1] || 1}</span>
                      </>
                    )}
                  </a>
                </li>
              )),
            ])}
          </ul>
        )}
        {item.skills.length > 0 && (
          <dl className={s.skills}>
            {item.skills.map((k, i) => (
              <div key={i}>
                <dt>{k.name}</dt>
                {k.keywords.length > 0 && <dd>{k.keywords.join(', ')}</dd>}
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

function Standing({ item, cols, span }) {
  if (item.kind === 'side')
    return (
      <section className={`${s.item} ${s.standing}`} data-span={span} aria-labelledby={item.id}>
        <h2 id={item.id} className={s.kicker}>
          {item.title}
        </h2>
        <h3 className={s.headline} style={{ '--f': fit(item.headline, headWidth(cols, span), cols === 1 ? [26, 24, 22, 20] : [22, 21, 20, 19, 18, 17, 16]).size }}>
          {item.headline}
        </h3>
        <div className={s.body} style={{ '--span': span }}>
          {item.text && <p>{item.text}</p>}
          {item.url && (
            <p className={s.see}>
              <a href={item.url}>See it</a>
            </p>
          )}
        </div>
      </section>
    )
  return (
    <section className={`${s.item} ${s.standing}`} data-span={span} aria-labelledby={item.id}>
      <h2 id={item.id} className={s.kicker}>
        {item.title}
      </h2>
      {item.kind === 'outlook' && <Weather />}
      <div className={s.body} style={{ '--span': span }}>
        {item.paras?.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {item.entries?.map((e, i) => (
          <p key={i} className={s.notice}>
            <b>{e.url ? <a href={e.url}>{e.name}</a> : e.name}</b>
            {e.text && `. ${e.text}.`}
          </p>
        ))}
      </div>
    </section>
  )
}

// A small box beside the nameplate. With no address to print it is not set, and a printer's flower stands there instead.
function Ear({ c }) {
  if (!c)
    return (
      <div className={s.noEar}>
        <Fleuron />
      </div>
    )
  return (
    <a className={s.ear} href={c.href} style={{ '--em': emWidth(c.text) }}>
      <span className={s.earHead}>{c.head}</span>
      <span className={s.earText}>{c.text}</span>
    </a>
  )
}

export default function MorningBroadsheet({ resume, settings }) {
  const ed = useMemo(() => makeEdition(resume, settings), [resume, settings])
  const [cols, touch] = useSheet()
  const sheet = useMemo(() => makeUp(ed, cols, touch), [ed, cols, touch])
  const [open, setOpen] = useState(() => new Set())
  const [today, setToday] = useState(null)
  const root = useRef(null)
  const nodes = useRef(new Map())
  const before = useRef(null) // height of the article being opened or folded, for the slide
  const jump = useRef(null)

  const colors = useMemo(() => {
    const given = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given[k] || '') ? given[k] : v]))
  }, [settings])

  // the date is the reader's, so it can only be set once the page is in a browser
  useEffect(() => setToday(new Date()), [])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = was
    }
  }, [colors.paper])

  useEffect(() => {
    const el = root.current
    const svg = reversePage(ed.reverse, colors.showThrough)
    if (!svg || !el) return
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    el.style.setProperty('--reverse', `url("${url}")`)
    return () => {
      el.style.removeProperty('--reverse')
      URL.revokeObjectURL(url)
    }
  }, [ed.reverse, colors.showThrough])

  const register = (id, el) => {
    if (el) nodes.current.set(id, el)
    else nodes.current.delete(id)
  }

  const toggle = (id) => {
    const el = nodes.current.get(id)
    if (el) before.current = { id, height: el.offsetHeight }
    setOpen((was) => {
      const now = new Set(was)
      if (!now.delete(id)) now.add(id)
      return now
    })
  }
  const jumpTo = (id) => {
    jump.current = id
    setOpen((was) => new Set(was).add(id))
  }

  // After an article opens or folds: slide what lies under it, and keep its headline in view.
  useBrowserLayout(() => {
    const b = before.current
    before.current = null
    if (b) {
      const el = nodes.current.get(b.id)
      const after = el?.offsetHeight
      if (el && after !== b.height && !still()) {
        el.animate([{ height: `${b.height}px`, overflow: 'clip' }, { height: `${after}px`, overflow: 'clip' }], { duration: 340, easing: 'cubic-bezier(.3,.7,.2,1)' })
      }
      const head = document.getElementById(`${b.id}-headline`)
      if (head && after < b.height && head.getBoundingClientRect().top < 0) head.scrollIntoView({ block: 'start' })
    }
    const id = jump.current
    jump.current = null
    if (id) {
      const head = document.getElementById(`${id}-headline`)
      ;(id === 'lead' ? head : nodes.current.get(id))?.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' })
      const target = head?.querySelector('button') || head
      if (target === head) head?.setAttribute('tabindex', '-1')
      target?.focus({ preventScroll: true })
    }
  }, [open])

  const plate = nameplate(ed.name, ed.nameScript)
  const letter = { blackletter: 0.86, condensed: 0.78, noto: 1.12 }[plate.face]
  const em = Math.max(...plate.lines.map((l) => emWidth(plate.face === 'condensed' ? l.toLowerCase() : l))) * letter
  const ears = ed.contacts.length === 1 ? [null, ed.contacts[0]] : [ed.contacts[0], ed.contacts[1]]
  const volume = today && Number.isFinite(ed.first) ? today.getFullYear() - ed.first + 1 : 0
  const number = today ? Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(today.getFullYear(), 0, 0)) / 864e5) : 0
  const date = today ? today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''
  const stamp = typeof settings?.stamp === 'string' ? settings.stamp.trim().slice(0, 28) : 'Morning Edition'

  const draw = (item, span, page) => {
    if (item.kind === 'pair')
      return (
        <div key={item.id} className={`${s.grid} ${s.pair}`} style={{ '--cols': 2 }}>
          {item.pair.map((it) => (
            <div key={it.id} className={s.stack} style={{ '--span': 1 }}>
              {draw(it, 1, page)}
            </div>
          ))}
        </div>
      )
    if (item.kind === 'inside') return <Inside key={item.id} item={item} at={sheet.at} cols={cols} onJump={jumpTo} />
    if (item.kind === 'job' || item.kind === 'project')
      return <Article key={item.id} a={item} cols={cols} span={span} page={page} open={open.has(item.id)} onToggle={toggle} register={register} />
    return <Standing key={item.id} item={item} cols={cols} span={span} />
  }
  const led = Lead({ ed, cols, span: sheet.front[0].span, open: open.has('lead'), onToggle: toggle, register })

  const Stack = (st, key, page) => {
    // notices sit at the very foot of their column; everything short is closed with an ornament rule
    const foot = st.items[st.items.length - 1]?.kind === 'notices' ? st.items.length - 1 : st.items.length
    return (
      <div key={key} className={s.stack} style={{ '--span': st.span }}>
        {st.items.slice(0, foot).map((it) => draw(it, st.span, page))}
        <div className={s.filler} aria-hidden="true" />
        {st.items.slice(foot).map((it) => draw(it, st.span, page))}
      </div>
    )
  }
  const Regions = (regions, page) =>
    regions.map((r, i) => (
      <div key={i} className={`${s.region} ${r.band ? s.band2 : ''}`} style={{ '--span': r.span }}>
        {(r.top || []).map((it) => (it === ed.lead ? led.story : draw(it, r.span, page)))}
        {r.subs.length > 0 ? (
          <div className={`${s.grid} ${s.under} ${r.top?.length ? '' : s.first}`} style={{ '--cols': r.span }}>
            {r.subs.map((st, k) => Stack(st, k, page))}
          </div>
        ) : (
          <div className={s.filler} aria-hidden="true" />
        )}
      </div>
    ))

  return (
    <div
      ref={root}
      className={`${s.root} ${fontVars}`}
      dir={ed.script.rtl ? 'rtl' : undefined}
      data-cols={cols}
      data-latin={ed.script.latin || undefined}
      style={{ '--paper': colors.paper, '--ink': colors.ink, '--faded': colors.faded, '--red': colors.stamp }}
    >
      {/* ink gain: letters swell and fray by a hair, as they do on soft paper */}
      <svg width="0" height="0" className={s.defs} aria-hidden="true" focusable="false">
        <filter id="mb-ink" x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="mb-ink-fine" x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="9" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale=".8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <noscript>
        <style>{`.${s.rest}{display:block !important}.${s.more}{display:none !important}@media (min-width:600px){.${s.root} .${s.lead}{grid-template-areas:'text pic' 'rest rest';grid-template-rows:auto}}`}</style>
      </noscript>

      <div className={s.sheet}>
        <header className={s.masthead}>
          <div className={s.top} data-ears={ed.contacts.length ? '' : undefined}>
            <Ear c={ears[0]} />
            <div className={s.plate}>
              <h1 data-face={plate.face} data-lines={plate.lines.length} style={{ '--em': Math.round(em * 100) / 100 }}>
                {plate.lines.map((l, i) => (
                  <span key={i}>
                    {l}
                    {i < plate.lines.length - 1 && plate.glue}
                  </span>
                ))}
              </h1>
              {stamp && (
                <span className={s.stamp}>
                  <span>{stamp}</span>
                </span>
              )}
            </div>
            <Ear c={ears[1]} />
          </div>
          <div className={s.issue}>
            {(volume > 0 || !today) && <span>{today ? `Vol. ${roman(volume)}, No. ${number}` : '\u00a0'}</span>}
            <span>{date || '\u00a0'}</span>
            {ed.where && <span>{ed.where}</span>}
          </div>
        </header>

        <main>
          {led.banner}
          <div className={`${s.grid} ${s.front}`} style={{ '--cols': cols }}>
            {Regions(sheet.front, 1)}
          </div>
          {sheet.two && (
            <section className={s.two} aria-label="Page two">
              <p className={s.fold} aria-hidden="true">
                <span>2</span>
                <span>{ed.name}</span>
                <span>Page Two</span>
              </p>
              <div className={s.grid} style={{ '--cols': cols }}>
                {Regions(sheet.two, 2)}
              </div>
            </section>
          )}
        </main>

        <footer className={s.imprint}>
          <Fleuron />
          <p>
            Printed and published by {ed.name}
            {ed.where && `, ${ed.where}`}.
          </p>
          {ed.contacts.length > 0 && (
            <ul>
              {ed.contacts.map((c, i) => (
                <li key={i}>
                  <a href={c.href}>
                    <span>{c.head}</span> {c.text}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </footer>
      </div>
    </div>
  )
}
