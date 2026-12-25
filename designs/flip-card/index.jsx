import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { front as frontOf, isRtl, labelsFrom, monogram, sections, SECTIONS } from './content'
import { Atom, Corner, Front, Mark, Page } from './Faces'
import { fontVars } from './fonts'
import { domGauge, indexOf, paginate, roughGauge } from './paginate'
import { useCard } from './useCard'
import s from './flip-card.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const RUNNING = ['text', 'point', 'group', 'quiet']

// The card for this window: how big, and which way it opens. Two faces always fit side by side or one above
// the other. Null when not even the smallest readable pair does; the faces are then left as a column.
const even = (n) => 2 * Math.floor(n / 2) // half of it is still whole pixels
function sizeFor(vw, vh) {
  const beside = vw >= 900 || vw > vh * 1.1
  if (beside) {
    const w = even(Math.min(520, (vw - 32) / 2))
    const h = even(Math.min(300, vh - 28))
    return w >= 290 && h >= 262 ? { axis: 'x', kind: 'wide', slim: w < 440, w, h, long: w, cross: h } : null
  }
  if (vw >= 600) {
    const w = even(Math.min(620, vw * 0.76))
    const h = even(Math.min(w * 0.577, (vh - 40) / 2))
    return h >= 262 ? { axis: 'y', kind: 'tablet', w, h, long: h, cross: w } : null
  }
  const w = even(vw * 0.86)
  const h = even(Math.min(w * 1.73, (vh - 28) / 2))
  return w >= 262 && h >= 262 ? { axis: 'y', kind: 'phone', w, h, long: h, cross: w } : null
}

const optionsFrom = (settings) => {
  const list = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  return { labels: labelsFrom(settings), wanted: list, details: settings?.details !== false }
}

// On a narrow card the skills run on instead of standing in columns, and a project's line may take two.
const setting = (size) => {
  const narrow = size?.kind === 'phone' || size?.slim
  return { columns: !narrow, room: narrow ? 76 : 58 }
}

// Everything printed on the card, dealt out to faces. Without a gauge it is a fair guess, for the plain page.
function deal(resume, options, gauge) {
  const front = gauge ? gauge.front : { ...frontOf(resume), step: 0 }
  if (!gauge) front.say = options.wanted.includes('about') ? front.sentence : ''
  const lead = front.say && front.say === front.sentence ? front.sentence : ''
  const made = sections(resume, { ...options, lead, ...setting(gauge?.size) })
  const measure = gauge || roughGauge
  const faces = {}
  const at = {}
  const add = (key, atoms, first) => {
    if (gauge) atoms.forEach((a, i) => gauge.name(a, `${key}-${i}`))
    faces[key] = paginate(atoms, measure, first)
    at[key] = indexOf(faces[key])
  }
  add('about', made.about)
  faces.about.unshift(null) // the front itself
  for (const [key, atoms] of Object.entries(made.inside)) add(key, atoms)
  add('contact', made.contact, gauge?.contactRoom)
  if (!faces.contact.length) faces.contact.push([])
  // panels come in pairs. A lone face shares its spread with the pressed initials
  const inside = Object.keys(made.inside)
  const slots = inside.length === 1 ? [null, inside[0]] : inside.length === 3 ? [...inside, null] : inside
  return { front, faces, at, inside, slots, where: made.where, reach: made.contact.length > 0 || Boolean(made.where) }
}

// A hidden set of everything whose size matters, drawn as it will be printed.
function Gauge({ box, resume, options, size }) {
  const front = frontOf(resume)
  const made = sections(resume, { ...options, lead: '', ...setting(size) })
  const all = { ...made.inside, contact: made.contact }
  const cell = (key, item, live = false) => (
    <div key={key} className={s.atom} data-kind={item.atom.kind} data-gauge={key}>
      <Atom item={item} live={live} open={() => {}} />
    </div>
  )
  return (
    <div className={s.gauge} ref={box} aria-hidden="true">
      <div className={s.side}>
        <Page heading="A" count={1} page={0}>
          <div data-gauge="body" className={s.fill} />
        </Page>
      </div>
      <div className={s.side}>
        <div className={s.page} data-page="about-0">
          <div className={s.body}>
            <div data-gauge="front">
              <Front front={{ ...front, say: front.sentence, step: 0 }} />
            </div>
          </div>
        </div>
      </div>
      <div className={s.loose}>
        {Object.entries(all).map(([key, atoms]) =>
          atoms.map((atom, i) => {
            if (RUNNING.includes(atom.kind) || atom.kind === 'column') return null
            const id = `${key}-${i}`
            return [cell(id, { atom }), atom.kind === 'head' && cell(`${id}-again`, { atom, again: true })]
          })
        )}
        {RUNNING.map((kind) => [cell(kind, { atom: { kind, text: 'A' } }), cell(`over-${kind}`, { atom: { kind, text: 'A', over: 'A' } })])}
        <div className={s.columns}>{cell('column', { atom: { kind: 'column', name: 'A', words: ['A'] } })}</div>
        <div data-gauge="mark">
          <Mark letters={monogram(resume.basics.name)} where={made.where} />
        </div>
      </div>
    </div>
  )
}

// The name steps down through three sizes until it fits one line, then takes two; what still does not fit
// on the front is said on the face behind the dog-ear.
function fitFront(box, resume, options, room) {
  const front = frontOf(resume)
  const cell = box.querySelector('[data-gauge="front"]')
  const el = cell.firstElementChild
  const name = el.querySelector('h1')
  const say = el.querySelector(`.${s.sentence}`)
  let step = 0
  for (; step < 3; step++) {
    el.dataset.step = step
    if (name.scrollWidth <= name.clientWidth + 1) break
  }
  let wrap = false
  if (step === 3) {
    step = 2
    wrap = true
    el.dataset.step = step
    el.dataset.wrap = ''
  }
  const fits = () => cell.getBoundingClientRect().height <= room
  const tries = options.wanted.includes('about') ? [...new Set([front.sentence, front.short, ''])] : ['']
  let chosen = ''
  for (const text of tries) {
    chosen = text
    if (say) {
      say.textContent = text
      say.hidden = !text
    }
    if (fits()) break
  }
  while (!fits() && step < 5) {
    wrap = true
    el.dataset.wrap = ''
    el.dataset.step = ++step
  }
  return { ...front, say: chosen, step, wrap }
}

const START = { open: 'front', pages: {}, at: { key: 'about', page: 0 } }

export default function FlipCard({ resume, settings }) {
  const options = useMemo(() => optionsFrom(settings), [settings])
  const rtl = useMemo(() => isRtl(resume), [resume])
  const letters = useMemo(() => monogram(resume.basics.name), [resume])
  const guess = useMemo(() => deal(resume, options, null), [resume, options])

  const [size, setSize] = useState(null)
  const [printed, setPrinted] = useState(null) // { size, ...deal() }
  const [plain, setPlain] = useState(false) // no room for the card: the faces stay a column
  const [view, setView] = useState(START)
  const viewRef = useRef(START)
  const root = useRef(null)
  const box = useRef(null)
  const arrived = useRef(false)
  const { card, rig, shadow, panels } = useCard()

  const live = Boolean(printed)
  const { front, faces, at, inside, slots, where, reach } = printed || guess
  const count = Math.max(1, slots.length)

  const look = useCallback((next) => {
    viewRef.current = next
    setView(next)
  }, [])

  // ---- the desk ----
  const colours = useMemo(() => {
    const own = settings?.colors || {}
    const out = {}
    for (const key of ['desk', 'card', 'ink', 'edge', 'quiet']) if (HEX.test(own[key] || '')) out[`--${key}`] = own[key]
    return out
  }, [settings])
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [colours])

  // ---- measuring: draw the gauge, wait for the type, deal out the faces ----
  useEffect(() => {
    let timer
    const measure = () => {
      const next = sizeFor(window.innerWidth, window.innerHeight)
      setPlain(!next)
      if (!next) setPrinted(null)
      setSize((old) => (old && next && old.w === next.w && old.h === next.h && old.kind === next.kind ? old : next))
    }
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(measure, 120)
    }
    measure()
    window.addEventListener('resize', later)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', later)
    }
  }, [])

  useEffect(() => {
    if (!size) return
    let gone = false
    const work = () => {
      if (gone || !box.current) return
      const find = (name) => box.current.querySelector(`[data-gauge="${name}"]`)
      const room = Math.floor(find('body').getBoundingClientRect().height)
      const gauge = domGauge(box.current, room)
      gauge.size = size
      const frontRoom = find('front').parentElement.clientHeight
      gauge.front = fitFront(box.current, resume, options, frontRoom)
      gauge.contactRoom = size.kind === 'phone' ? room - Math.ceil(find('mark').getBoundingClientRect().height) : room
      const made = { size, ...deal(resume, options, gauge) }
      // when the window has changed, the same part of the card stays in view
      const { at: was, pages: old, open } = viewRef.current
      const clamp = (key, page = 0) => Math.min(page, made.faces[key].length - 1)
      const pages = Object.fromEntries(Object.keys(made.faces).map((key) => [key, clamp(key, old[key])]))
      const next = made.faces[was.key] ? { open, pages, at: { key: was.key, page: clamp(was.key, was.page) } } : START
      flushSync(() => {
        setPrinted(made)
        look(next)
      })
      card.place({ ...size, dir: rtl ? -1 : 1, count: Math.max(1, made.slots.length) }, next.open)
      if (!arrived.current) card.arrive()
      arrived.current = true
    }
    // a line set in the wrong type would be measured wrong, so the type comes first
    const type = async () => {
      const css = getComputedStyle(root.current)
      const [text, label] = ['--fc-garamond', '--fc-jost'].map((v) => css.getPropertyValue(v))
      const said = JSON.stringify(resume)
      await Promise.all([`20px ${text}`, `italic 20px ${text}`, `400 14px ${label}`, `500 14px ${label}`].map((f) => document.fonts.load(f, said)))
      await document.fonts.ready
    }
    const late = new Promise((done) => setTimeout(done, 2500))
    Promise.race([type().catch(() => {}), late]).then(work)
    return () => {
      gone = true
    }
  }, [size, resume, options, rtl, card, look])

  // ---- getting about ----
  const openOf = (key) => (key === 'about' ? 'front' : key === 'contact' ? 'back' : Math.floor(slots.indexOf(key) / 2))
  const panelOf = (key) => (key === 'about' ? 0 : key === 'contact' ? count - 1 : slots.indexOf(key))
  const keysOf = (open) => (open === 'front' ? ['about'] : open === 'back' ? ['contact'] : slots.slice(open * 2, open * 2 + 2).filter(Boolean))

  const go = (key, page = 0) => {
    card.flush()
    const now = viewRef.current
    const open = openOf(key)
    const focus = () => root.current?.querySelector(`[data-page="${key}-${page}"]`)?.focus({ preventScroll: true })
    const show = (pages) => () => {
      flushSync(() => look({ open, pages: { ...viewRef.current.pages, ...pages }, at: { key, page } }))
      focus()
    }
    if (open !== now.open) card.to(open, show({ ...Object.fromEntries(keysOf(open).map((k) => [k, 0])), [key]: page }))
    else if ((now.pages[key] || 0) !== page) card.turn(panelOf(key), show({ [key]: page }))
    else show({})()
  }

  const order = useMemo(() => ['about', ...inside, 'contact'].flatMap((key) => faces[key].map((_, page) => ({ key, page }))), [inside, faces])
  const step = (by) => {
    card.flush()
    const { key, page } = viewRef.current.at
    const next = order[order.findIndex((f) => f.key === key && f.page === page) + by]
    if (next) go(next.key, next.page)
  }

  const keys = useRef(null)
  useEffect(() => {
    keys.current = (e) => {
      if (!printed || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const ahead = rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = rtl ? 'ArrowRight' : 'ArrowLeft'
      const last = order[order.length - 1]
      const what = {
        [ahead]: () => step(1),
        ArrowDown: () => step(1),
        [back]: () => step(-1),
        ArrowUp: () => step(-1),
        Home: () => go('about', 0),
        Escape: () => go('about', 0),
        End: () => go(last.key, last.page),
      }[e.key]
      if (!what) return
      e.preventDefault()
      what()
    }
  })
  useEffect(() => {
    const down = (e) => keys.current?.(e)
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  // the middle of the closed card turns it over; the desk beside the card closes it
  const press = (e) => {
    if (!live || e.target.closest('a, button') || String(window.getSelection()).trim()) return
    const { open } = viewRef.current
    if (open === 'front') go('contact')
    else if (open === 'back' || !e.target.closest('[data-side]')) go('about')
  }

  // ---- the corners ----
  const { labels } = options
  const named = (key) => labels[key]
  const spreads = [0, 2].map((from) => slots.slice(from, from + 2).find(Boolean))
  const lead = rtl ? { ts: 'tr', te: 'tl', bs: 'br', be: 'bl' } : { ts: 'tl', te: 'tr', bs: 'bl', be: 'br' }
  const upDown = size?.axis === 'y'

  const cornersOf = (key, panel) => {
    const out = []
    const to = (where, target, word = named(target)) => target && out.push({ at: lead[where], word, target })
    const back = reach ? 'contact' : ''
    let ear = 'be'
    if (key === 'about') {
      to('te', spreads[0])
      to('ts', spreads[1])
      to('bs', back)
    } else if (key === 'contact') {
      to('ts', 'about', labels.front)
      to('te', spreads[0])
      to('bs', spreads[1])
    } else {
      const open = Math.floor(panel / 2)
      const starts = panel % 2 === 0
      if (starts) {
        to('ts', open ? spreads[0] : 'about', open ? undefined : labels.front)
        ear = upDown ? 'te' : 'bs'
      } else to(upDown ? 'bs' : 'te', open === 0 && spreads[1] ? spreads[1] : back)
    }
    const pages = key ? faces[key].length : 1
    if (pages > 1) {
      const page = view.pages[key] || 0
      const next = (page + 1) % pages
      out.push({ at: lead[ear], word: `${next + 1} of ${pages}`, target: key, page: next, more: true })
    }
    return out
  }

  // ---- a side of a panel, with all the faces that can be printed on it ----
  const side = (key, panel, which) => {
    const open = key ? openOf(key) : Math.floor(panel / 2)
    const up = live && view.open === open
    const corners = live ? cornersOf(key, panel) : []
    const cut = Object.fromEntries(corners.map((c) => [`--${c.at}`, 'var(--ear)']))
    const pages = key ? faces[key] : []
    const now = view.pages[key] || 0
    const heading = named(key)
    // the edge that is a fold while two faces lie open
    const hinge = typeof open !== 'number' ? '' : upDown ? (panel % 2 ? 'top' : 'bottom') : (panel % 2 === 1) !== rtl ? 'left' : 'right'
    return (
      <div key={which} className={s.side} data-side={which} data-up={up ? '' : undefined} data-blank={key ? undefined : ''} style={cut}>
        <div className={s.rim} />
        <div className={s.paper} />
        {hinge && <div className={s.crease} data-hinge={hinge} />}
        {!key && (
          <div className={s.pressed} aria-hidden="true">
            <Mark letters={letters} />
          </div>
        )}
        {pages.map((items, page) => {
          const on = page === now
          const shows = up && on
          const first = page === 0
          const isFront = key === 'about' && first
          const isBack = key === 'contact' && first
          const kinds = items?.[0]?.atom.kind
          return (
            <Page
              key={page}
              id={`${key}-${page}`}
              on={on}
              live={shows}
              plain={isFront || (isBack && !reach)}
              heading={isBack && !reach ? 'Back of the card' : heading}
              count={pages.length}
              page={page}
              home={live ? () => go(key, 0) : null}
            >
              {isFront && <Front front={front} />}
              {isBack && <Mark letters={letters} where={where} />}
              {items?.length > 0 && (
                <div className={kinds === 'column' ? s.columns : s.items} data-n={items.length}>
                  {items.map((item, i) => (
                    <div key={i} className={s.atom} data-kind={item.atom.kind} data-again={item.again ? '' : undefined}>
                      <Atom item={item} live={!live || shows} open={live ? (id) => go(key, at[key][id]) : null} />
                    </div>
                  ))}
                </div>
              )}
            </Page>
          )
        })}
        {corners.map((c) => (
          <Corner
            key={c.at}
            at={c.at}
            word={c.word}
            label={c.more ? `${heading}, ${c.word}` : undefined}
            more={c.more}
            live={up}
            onClick={() => go(c.target, c.page || 0)}
          />
        ))}
        <div className={s.shade} />
      </div>
    )
  }

  const list = Array.from({ length: count }, (_, i) => i)
  const shown = (i) => (view.open === 'front' ? i === 0 : view.open === 'back' ? i === count - 1 : Math.floor(i / 2) === view.open)

  return (
    <div
      ref={root}
      data-card=""
      className={`${s.root} ${fontVars}`}
      data-live={live ? '' : undefined}
      data-plain={plain ? '' : undefined}
      data-kind={size?.kind}
      data-axis={size?.axis}
      data-slim={size?.slim ? '' : undefined}
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ ...colours, ...(size ? { '--w': `${size.w}px`, '--h': `${size.h}px` } : null) }}
    >
      <main className={s.desk} onClick={press}>
        <div className={s.shadow} ref={shadow} />
        <div className={s.rig} ref={rig}>
          {list.map((i) => (
            <div key={i} className={s.panel} data-shown={shown(i) ? '' : undefined} ref={(el) => void (panels.current[i] = el)}>
              {i === 0 && side('about', 0, 'out')}
              {slots.length > 0 && side(slots[i], i, 'in')}
              {i === count - 1 && side('contact', i, slots.length ? 'out' : 'in')}
              <i className={s.band} data-band="a" />
              <i className={s.band} data-band="b" />
              <i className={s.band} data-band="c" />
              <i className={s.band} data-band="d" />
            </div>
          ))}
        </div>
      </main>
      {size && <Gauge key={`${size.kind}-${size.w}-${size.h}`} box={box} resume={resume} options={options} size={size} />}
    </div>
  )
}
