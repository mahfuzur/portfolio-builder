import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Lexend_Mega, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Space_Grotesk, Space_Mono } from 'next/font/google'
import { period, plainUrl } from '../../lib/format'
import { createHeap } from './engine'
import { blocksOf, face, isRtl, palette } from './model'
import { Arrow, Starburst, Wonky } from './stickers'
import s from './neo-brutalist.module.css'

const wide = Lexend_Mega({ subsets: ['latin'], weight: '800', variable: '--nb-wide' })
const text = Space_Grotesk({ subsets: ['latin'], weight: ['500', '700'], variable: '--nb-text' })
const mono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--nb-mono' })
// other scripts: fetched only when the page has letters that need them
const noto = Noto_Sans({ weight: '900', preload: false, adjustFontFallback: false, variable: '--nb-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['500', '900'], preload: false, adjustFontFallback: false, variable: '--nb-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['500', '900'], preload: false, adjustFontFallback: false, variable: '--nb-hebrew' })
const FONTS = [wide, text, mono, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const TABS = [6, 34, 0, 48, 18, 40, 10, 28] // how far along the top edge each tab sits, in percent

function Title({ as: Tag = 'h2', id, children, big }) {
  const f = face(children, big ? 10 : 13, big ? 24 : 34)
  return (
    <Tag id={id} className={[s.title, big && s.name, big && f.wide && [...children].length <= 15 && s.short, !f.wide && s.plain, !f.latin && s.other].filter(Boolean).join(' ')} style={{ '--n': f.n, '--all': [...children].length }}>
      {children}
    </Tag>
  )
}
const Texts = ({ of, className }) => of.map((t, i) => <p key={i} className={className}>{t}</p>)
const Points = ({ of, shown = 3 }) =>
  of.length > 0 && (
    <ul className={`${s.points} ${shown ? '' : s.rest}`}>
      {of.map((t, i) => <li key={i} className={shown && i >= shown ? s.rest : undefined}>{t}</li>)}
    </ul>
  )
const Pills = ({ of }) =>
  of.length > 0 && (
    <ul className={s.pills}>
      {of.map((t, i) => <li key={i} data-solid>{t}</li>)}
    </ul>
  )

// What each kind of block says. Anything marked `rest` shows when the block is enlarged, and in the list.
const Inside = {
  about: ({ b, tid }) => (
    <>
      <Title as="h1" id={tid} big>{b.title}</Title>
      {b.role.length > 0 && <p className={s.role}>{b.role.map((r, i) => <span key={i}>{r}</span>)}</p>}
      {b.lead && <p className={s.lead}>{b.lead}</p>}
      <Texts of={b.more} className={s.rest} />
      {b.parts.length + b.likes.length > 0 && (
        <div className={`${s.parts} ${s.rest}`}>
          {b.parts.map(([head, ps]) => (
            <section key={head}>
              <h2 className={s.small}>{head}</h2>
              <Texts of={ps} />
            </section>
          ))}
          {b.likes.length > 0 && (
            <section>
              <h2 className={s.small}>Outside work</h2>
              <Pills of={b.likes} />
            </section>
          )}
        </div>
      )}
    </>
  ),
  work: ({ b, tid }) => (
    <>
      <Title id={tid}>{b.title}</Title>
      {b.older ? <Older of={b.older} /> : (
        <>
          {b.position && <p className={s.position}>{b.position}</p>}
          <Texts of={b.text} />
          <Points of={b.points} />
          {b.url && <p className={s.rest}><a className={s.link} href={b.url}>{plainUrl(b.url)}</a></p>}
        </>
      )}
    </>
  ),
  projects: ({ b, tid }) => (
    <>
      <Title id={tid}>{b.title}</Title>
      {b.older ? <Older of={b.older} /> : (
        <>
          <Texts of={b.text} className={s.result} />
          <Points of={b.points} shown={0} />
          <Pills of={b.tags} />
          {b.url && <p className={`${s.visit} ${s.rest}`}><a className={s.button} href={b.url}>Visit</a><span className={s.address}>{plainUrl(b.url)}</span></p>}
        </>
      )}
    </>
  ),
  skills: ({ b, tid }) => (
    <>
      <Title id={tid}>{b.title}</Title>
      <div className={s.groups}>
        {b.groups.map((g, i) => (
          <section key={i}>
            <h3 className={s.small}>{g.name}</h3>
            <Pills of={g.keywords} />
          </section>
        ))}
      </div>
    </>
  ),
  education: ({ b, tid }) => (
    <>
      <Title id={tid}>{b.title}</Title>
      <ul className={s.schools}>
        {b.schools.map((e, i) => {
          const what = [e.studyType, e.area].filter(Boolean).join(', ')
          const when = period(e.startDate, e.endDate)
          return (
            <li key={i}>
              {when && <span className={s.year} dir="ltr" data-solid>{when}</span>}
              <h3 className={s.small}>{what || e.institution}</h3>
              {what && <p>{e.institution}</p>}
              {e.url && <p className={s.rest}><a className={s.link} href={e.url}>{plainUrl(e.url)}</a></p>}
            </li>
          )
        })}
      </ul>
    </>
  ),
  contact: ({ b, tid }) => (
    <>
      <Title id={tid}>{b.title}</Title>
      <ul className={s.links}>
        {b.links.map((l, i) => (
          <li key={i} data-solid>
            <a href={l.href}>
              <b>{l.label}</b>
              <span>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  ),
}
function Older({ of }) {
  return (
    <ul className={s.older}>
      {of.map((o, i) => (
        <li key={i}>
          {o.when && <span className={s.when} dir="ltr">{o.when}</span>}
          <div>
            <h3>{o.title}</h3>
            {o.note && <p>{o.note}</p>}
            <Texts of={o.text} className={s.rest} />
            <Points of={o.points} shown={0} />
            {o.url && <p className={s.rest}><a className={s.link} href={o.url}>{plainUrl(o.url)}</a></p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

// Does this block hold more than it shows in the heap?
const hidesText = (b) =>
  b.kind === 'about' ? b.more.length + b.parts.length + b.likes.length > 0
  : b.older ? b.older.some((o) => o.text.length + o.points.length || o.url)
  : b.kind === 'work' ? b.points.length > 3 || Boolean(b.url)
  : b.kind === 'education' ? b.schools.some((e) => e.url)
  : false

// Is there text below the edge? Only when the card has grown as tall as it may: letters with long tails
// also reach a little past a box that is not full.
const isFull = (body) => body.scrollHeight > body.clientHeight + 2 && body.parentElement.offsetHeight >= parseFloat(getComputedStyle(body.parentElement).maxHeight) - 1

// Cuts an overfull block after its last whole line, so the bar under it never runs through a word.
function cutToLine(body) {
  body.style.maxHeight = ''
  if (!isFull(body)) return
  const box = body.getBoundingClientRect()
  const limit = box.top + body.clientHeight
  let end = 0
  const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  while (walk.nextNode()) {
    const solid = walk.currentNode.parentElement.closest('[data-solid]')
    range.selectNodeContents(walk.currentNode)
    for (const r of solid ? [solid.getBoundingClientRect()] : range.getClientRects()) if (r.height && r.bottom <= limit) end = Math.max(end, r.bottom)
  }
  if (end) body.style.maxHeight = `${Math.floor(end - box.top)}px`
}

export default function NeoBrutalist({ resume, settings }) {
  const blocks = useMemo(() => blocksOf(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings), [settings])
  const rtl = useMemo(() => isRtl(resume), [resume])
  const tilt = Number.isFinite(settings?.tilt) ? Math.min(6, Math.max(0, settings.tilt)) : 6
  const sticker = typeof settings?.sticker === 'string' ? settings.sticker.trim().slice(0, 9) : 'hello'

  // The page is written as a plain list. Only once this code runs does it become a heap.
  const [view, setView] = useState('list')
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(null)
  const [cut, setCut] = useState({}) // blocks with more text than fits
  const [away, setAway] = useState(0)
  const stage = useRef(null)
  const heap = useRef(null)
  const els = useRef([])
  const opened = useRef(null)
  const pile = view === 'pile'

  useBrowserLayoutEffect(() => {
    if (settings?.start !== 'list') setView('pile')
    setReady(true)
  }, [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.ground
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // Which blocks are overfull, and where to cut them. Measured lying straight, before anything is painted.
  const fit = useRef(null)
  fit.current = () => {
    const found = {}
    for (const el of els.current) {
      if (!el) continue
      const body = el.querySelector('[data-body]')
      const foot = el.querySelector('[data-foot]')
      const turned = el.style.transform
      el.style.transform = 'none'
      if (pile && Number(el.dataset.block) !== open) {
        const was = foot.hidden
        body.style.maxHeight = ''
        foot.hidden = el.dataset.more === undefined
        if (isFull(body)) {
          found[el.dataset.block] = true
          foot.hidden = false
        }
        cutToLine(body)
        foot.hidden = was
      } else {
        body.style.maxHeight = ''
        if (pile && isFull(body)) found[el.dataset.block] = true
      }
      el.style.transform = turned
    }
    setCut((c) => (Object.keys(c).join() === Object.keys(found).join() ? c : found))
  }

  useBrowserLayoutEffect(() => {
    if (!pile) return
    fit.current()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const list = els.current.slice(0, blocks.length)
    const engine = createHeap({ stage: stage.current, els: list, reduced, tilt, rtl, onOpen: setOpen, onClose: () => setOpen(null), onAway: setAway })
    heap.current = engine
    engine.drop()
    let live = true
    const refit = () => {
      if (!live) return
      fit.current()
      engine.refit()
    }
    const watch = new ResizeObserver(refit)
    watch.observe(stage.current)
    list.forEach((el) => watch.observe(el))
    document.fonts?.ready.then(refit)
    const calm = () => reduced.matches && engine.settle()
    reduced.addEventListener('change', calm)
    return () => {
      live = false
      watch.disconnect()
      reduced.removeEventListener('change', calm)
      engine.destroy()
      list.forEach((el) => el.querySelector('[data-body]').style.removeProperty('max-height'))
      heap.current = null
      opened.current = null
    }
  }, [pile, blocks, tilt, rtl])

  // enlarge and put back: the element changes size first, then the heap moves it on from where it was
  useBrowserLayoutEffect(() => {
    if (!heap.current || opened.current === open) return
    fit.current()
    if (opened.current !== null) heap.current.close()
    if (open !== null) heap.current.open(open)
    opened.current = open
  }, [open])

  useEffect(() => {
    if (!pile) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      if (open !== null) setOpen(null)
      else heap.current?.restack()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [pile, open])

  const restack = () => {
    setOpen(null)
    // after the block has gone back to its size
    requestAnimationFrame(() => heap.current?.restack())
  }
  const change = () => {
    setOpen(null)
    setAway(0)
    setView(pile ? 'list' : 'pile')
    window.scrollTo(0, 0)
  }
  const reach = (e, id) => {
    if (!pile || !e.target.matches(':focus-visible')) return
    if (open !== null && open !== id) setOpen(null)
    heap.current?.show(id)
  }
  const press = (e, id) => {
    if (!pile || e.target !== e.currentTarget) return
    const by = e.shiftKey ? 96 : 24
    const way = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key]
    if (e.key === 'Enter') {
      e.preventDefault()
      setOpen(open === id ? null : id)
    } else if (way && open !== id) {
      e.preventDefault()
      heap.current?.nudge(id, ...way)
    }
  }

  const left = blocks.length - away
  const vars = {
    '--ground': colors.ground,
    '--ink': colors.ink,
    '--pop': colors.work,
    '--sun': colors.about,
    '--mint': colors.skills,
    '--on-pop': colors.on(colors.work),
    '--on-sun': colors.on(colors.about),
    '--on-mint': colors.on(colors.skills),
  }

  return (
    <div className={`${FONTS} ${s.root}`} style={vars} dir={rtl ? 'rtl' : 'ltr'} data-view={view} data-ready={ready ? '' : undefined}>
      {/* without scripts there is no heap to wait for */}
      <noscript><style>{`.${s.stage}{visibility:visible!important;animation:none!important}.${s.floor}{display:none!important}`}</style></noscript>
      <div className={s.floor} role="group" aria-label="View">
        <p className={s.hint} dir="ltr">
          {pile && (
            <>
              <span className={s.byMouse}>Grab a block and throw it. Double-click to enlarge.</span>
              <span className={s.byTouch}>{away ? `${left} of ${blocks.length} left` : <>Swipe a block away. <i>Double-tap to enlarge.</i></>}</span>
              <span className={s.byKey}>Tab, then Enter to enlarge, arrows to nudge, Esc to restack.</span>
            </>
          )}
        </p>
        {pile && <button type="button" className={`${s.button} ${s.stackButton}`} onClick={restack}>Stack</button>}
        <button type="button" className={`${s.button} ${s.viewButton}`} onClick={change}>{pile ? 'List' : 'Pile'}</button>
      </div>
      <main className={s.stage} ref={stage}>
        <ol className={s.list}>
          {blocks.map((b, i) => {
            const Body = Inside[b.kind]
            const tid = `nb-title-${i}`
            const big = open === i
            const fill = b.kind === 'contact' ? colors.ink : colors[b.kind]
            const more = hidesText(b) || b.kind === 'projects'
            return (
              <li
                key={i}
                ref={(el) => void (els.current[i] = el)}
                className={s.block}
                data-block={i}
                data-kind={b.kind}
                data-more={more ? '' : undefined}
                data-open={pile && big ? '' : undefined}
                style={{ '--fill': fill, '--text': b.kind === 'contact' ? colors.ground : colors.on(fill), '--tab': `${TABS[i % TABS.length]}%` }}
              >
                <article className={s.article} aria-labelledby={tid} tabIndex={pile ? 0 : undefined} onFocus={(e) => reach(e, i)} onKeyDown={(e) => press(e, i)}>
                  <p className={s.tab}>
                    <b>{b.tab}</b>
                    {b.when && <span dir="ltr">{b.when}</span>}
                  </p>
                  <div className={s.card}>
                    <div className={s.body} data-body>
                      <Body b={b} tid={tid} />
                    </div>
                    <div className={s.foot} data-foot hidden={!pile || !(big || more || cut[i])}>
                      <button type="button" className={s.button} aria-expanded={big} onClick={() => setOpen(big ? null : i)}>
                        {big ? 'Close' : b.kind === 'projects' && !b.older ? 'Open' : 'More'}
                        <span className={s.quiet}> {b.title}</span>
                      </button>
                      {big && cut[i] && <span className={s.when}>Scroll for the rest</span>}
                    </div>
                  </div>
                  {b.kind === 'about' && sticker && <Starburst text={sticker} />}
                  {b.kind === 'skills' && <Wonky />}
                  {b.now && <span className={`${s.sticker} ${s.pill}`}>now</span>}
                  {b.kind === 'contact' && <Arrow />}
                </article>
              </li>
            )
          })}
        </ol>
      </main>
    </div>
  )
}
