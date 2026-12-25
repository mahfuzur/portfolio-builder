import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import Lines from './Lines'
import { build, setName } from './model'
import Row, { Fold } from './Row'
import s from './two-sides.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const PHONE = '(max-width: 640px)'
const SLIDE = 850 // milliseconds the divide takes to move
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const colour = (value) => (typeof value === 'string' && HEX.test(value) ? value : undefined)
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

// Without scripts: no divide to move, so every row stacks, work first, with nothing folded away.
const STACKED = `
.${s.root}{--wo:1!important;--lo:1!important;--wr:1fr!important;--lr:1fr!important;--wv:visible!important;--lv:visible!important;--wc:none!important;--lc:none!important;--wf:inline!important;--lf:inline!important}
.${s.bar},.${s.phoneTools},.${s.strip},.${s.mark},.${s.year},.${s.gap},.${s.opener},.${s.dark},.${s.paper}{display:none!important}
.${s.root} .${s.grid}{display:block}
.${s.root} .${s.fold}{grid-template-rows:1fr!important;visibility:visible!important}
.${s.root} .${s.over},.${s.root} .${s.detailIn},.${s.root} .${s.margin}{visibility:visible!important}
.${s.root} .${s.over}{padding-inline:0!important}
.${s.root} .${s.life}{background:var(--paper);animation:none;min-height:0}
.${s.root} .${s.cell}{padding-inline:clamp(20px,6vw,72px);min-height:0}
.${s.root} .${s.cell}:has([data-gap]){display:none}
.${s.root} .${s.bodyIn}{padding-inline:0;width:auto}
.${s.root} .${s.under} .${s.cell}{padding-block:20px}
.${s.root} .${s.under} p{margin-inline:0}
.${s.root} .${s.hero}{min-height:0;padding-block:72px 0}
.${s.root} .${s.across}{position:static;width:auto;height:auto;clip-path:none;overflow:visible}
`

// A text set across the divide: one copy for each ground, cut exactly where the grounds meet.
function Split({ className, children }) {
  return (
    <span className={`${s.split} ${className}`} aria-hidden="true">
      <span className={s.light}>{children}</span>
      <span className={s.dark}>{children}</span>
    </span>
  )
}

function Switch({ value, onPick }) {
  const options = [
    ['work', 'Work leads', 'Work'],
    ['even', 'Even', 'Even'],
    ['life', 'Life leads', 'Life'],
  ]
  return (
    <fieldset className={s.switch}>
      <legend className={s.sr}>Which side leads</legend>
      {options.map(([key, long, short]) => (
        <label key={key} className={s[`pick_${key}`]}>
          <input type="radio" name="ts-lead" value={key} checked={value === key} onChange={() => onPick(key)} aria-label={long} />
          {key === 'even' ? (
            <span className={s.halves} aria-hidden="true">
              <b>Ev</b>
              <b>en</b>
            </span>
          ) : (
            <span aria-hidden="true">
              {short}
              <span className={s.leads}> leads</span>
            </span>
          )}
        </label>
      ))}
    </fieldset>
  )
}

function Toggles({ side, layers, off, onFlip }) {
  if (!layers.length) return null
  return (
    <fieldset className={`${s.toggles} ${s[`toggles_${side}`]}`}>
      <legend className={s.sr}>{side === 'work' ? 'Layers on the work side' : 'Layers on the life side'}</legend>
      {layers.map(({ key, label }) => (
        <label key={key}>
          <input type="checkbox" checked={!off.has(key)} onChange={() => onFlip(key)} />
          <i aria-hidden="true" />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

export default function TwoSides({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const name = useMemo(() => setName(m.name), [m.name])
  const both = m.hasWork && m.hasLife
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && RTL.test(m.name))
  const wish = ['even', 'work', 'life'].includes(settings?.lead) ? settings.lead : 'even'

  const [lead, setLead] = useState(wish)
  const [off, setOff] = useState(() => new Set())
  const [phone, setPhone] = useState(false)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(null)

  const items = useMemo(() => {
    const list = [...m.shown, ...m.earlier, ...(m.undated ? [m.undated] : [])].flatMap((r) => [...r.work, ...r.life])
    return Object.fromEntries(list.map((x) => [x.id, x]))
  }, [m])
  // the first pair is joined when the page opens, to show how the rows are read
  const [pin, setPin] = useState(() => m.shown.flatMap((r) => r.work).find((x) => x.partners.length)?.id || null)

  // a side with every layer off gives its width to the other
  const alive = (side) => !m.layers[side].length || m.layers[side].some((l) => !off.has(l.key))
  const up = { work: m.hasWork && alive('work'), life: m.hasLife && alive('life') }
  const nothing = (m.hasWork || m.hasLife) && !up.work && !up.life
  const view = !both ? (m.hasWork ? 'marginwork' : m.hasLife ? 'marginlife' : 'even') : nothing || (up.work && up.life) ? lead : up.work ? 'allwork' : 'alllife'
  const picked = view === 'allwork' ? 'work' : view === 'alllife' ? 'life' : phone && lead === 'even' ? 'work' : lead
  const following = !both || nothing ? null : picked === 'work' ? 'life' : picked === 'life' ? 'work' : null

  const root = useRef(null)
  const area = useRef(null)
  const paper = useRef(null)
  const last = useRef(null)
  const frame = useRef(0)
  const anchor = useRef(null)
  const redraw = useRef(null)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#18222d'
    return () => {
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    const q = window.matchMedia(PHONE)
    const set = () => setPhone(q.matches)
    set()
    q.addEventListener('change', set)
    return () => q.removeEventListener('change', set)
  }, [])

  useEffect(() => {
    const key = (e) => {
      if (e.key !== 'Escape') return
      setPin(null)
      setHover(null)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // ---- the slide ----
  // The stylesheet knows where the divide stands in every view. Between two views this walks the same
  // variables from the old place to the new one, so grounds, name, rows and text all move as one.
  const VARS = ['--d', '--wo', '--lo', '--wr', '--lr', '--wv', '--lv', '--wc', '--lc', '--wf', '--lf']
  const measure = () => {
    const css = getComputedStyle(root.current)
    return { d: root.current.clientWidth - paper.current.offsetWidth, w: Number(css.getPropertyValue('--wo')), l: Number(css.getPropertyValue('--lo')) }
  }
  useLayoutEffect(() => {
    const el = root.current
    const settle = () => {
      cancelAnimationFrame(frame.current)
      delete el.dataset.moving
      for (const v of VARS) el.style.removeProperty(v)
    }
    const from = last.current
    settle()
    const to = measure()
    const held = anchor.current
    anchor.current = null
    last.current = to
    const same = from && Math.abs(from.d - to.d) < 1 && from.w === to.w && from.l === to.l
    if (!from || same) return
    const hold = () => {
      if (!held?.el.isConnected) return
      const r = held.el.getBoundingClientRect()
      window.scrollBy({ top: r.top + r.height * held.part - held.y, behavior: 'instant' })
    }
    if (calm()) {
      hold()
      redraw.current?.()
      return
    }
    el.dataset.moving = ''
    let start = 0
    const step = (now) => {
      start ||= now
      const t = Math.min((now - start) / SLIDE, 1)
      const k = ease(t)
      const mix = (a, b) => a + (b - a) * k
      last.current = { d: mix(from.d, to.d), w: mix(from.w, to.w), l: mix(from.l, to.l) }
      if (t === 1) {
        settle()
        last.current = to
      } else {
        const { d, w, l } = last.current
        const values = [`${d}px`, w, l, `${w}fr`, `${l}fr`, 'visible', 'visible', 'none', 'none', 'inline', 'inline']
        VARS.forEach((v, i) => el.style.setProperty(v, values[i]))
        frame.current = requestAnimationFrame(step)
      }
      hold()
      redraw.current?.()
    }
    step(performance.now())
    return () => cancelAnimationFrame(frame.current)
  }, [view])

  useEffect(() => {
    const resized = () => {
      if (root.current && !('moving' in root.current.dataset)) last.current = measure()
    }
    window.addEventListener('resize', resized)
    return () => window.removeEventListener('resize', resized)
  }, [])

  // ---- what the visitor does ----
  // keep the row being read where it is while the text around it reflows
  const hold = (y, given) => {
    const list = [...area.current.querySelectorAll('[data-row]')]
    const el = given || list.find((r) => r.getBoundingClientRect().bottom > y && r.getBoundingClientRect().height > 1)
    const r = el?.getBoundingClientRect()
    if (given) anchor.current = { el, y: r.top, part: 0 }
    else anchor.current = r && r.top < y ? { el, y, part: (y - r.top) / r.height } : null
  }
  const pick = (side, y, el) => {
    hold(y ?? window.innerHeight * 0.4, el)
    // choosing a side brings its layers back if they were all off
    const back = ['work', 'life'].filter((k) => m.layers[k].length && !alive(k) && (side === k || side === 'even'))
    if (back.length) setOff((o) => new Set([...o].filter((k) => !back.some((b) => m.layers[b].some((l) => l.key === k)))))
    setHover(null)
    setLead(side)
  }
  const flip = (key) => {
    hold(window.innerHeight * 0.4)
    setOff((o) => {
      const next = new Set(o)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }
  const act = {
    point: setHover,
    press(x, follows, el) {
      if (follows) {
        pick(x.side, null, el.closest('[data-row]'))
        if (x.dated) setPin(x.id)
      } else setPin((p) => (p === x.id ? null : x.id))
    },
  }

  const active = items[hover] || items[pin] || null
  const lit = new Set(active ? [active.id, ...active.partners.map((p) => p.id)] : [])
  const shared = { off, sides: up, following, lit, pin, act }
  const tools = m.layers.work.length + m.layers.life.length > 1
  const heading = (r) => (r.undated ? (m.shown.length ? 'Without dates' : 'Work and life') : r.years || 'About')

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      dir={rtl ? 'rtl' : 'ltr'}
      data-view={view}
      data-margin={m.margin || undefined}
      data-short={m.short || undefined}
      data-said={Boolean(m.lead) || undefined}
      style={{ '--work': colour(settings?.colors?.work), '--life': colour(settings?.colors?.life) }}
    >
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: STACKED }} />
      </noscript>

      {(both || tools) && (
        <div className={s.bar} data-switch={both || undefined}>
          <div className={s.paper} />
          {tools && <Toggles side="work" layers={m.layers.work} off={off} onFlip={flip} />}
          {both && <Switch value={picked} onPick={(k) => pick(k)} />}
          {tools && <Toggles side="life" layers={m.layers.life} off={off} onFlip={flip} />}
        </div>
      )}

      <header className={s.hero} data-lines={name.wide.lines.length}>
        <div className={`${s.paper} ${s.even}`} />
        <h1 className={s.name} style={{ '--em': name.wide.em, '--emp': name.phone.em, '--n': name.wide.lines.length }}>
          <span className={s.sr}>{m.name}</span>
          {['wide', 'phone'].map((k) => (
            <Split key={k} className={k === 'wide' ? s.onWide : s.onPhone}>
              {name[k].lines.map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </Split>
          ))}
        </h1>
        {(m.label || m.lead) && (
          <div className={`${s.grid} ${s.under}`}>
            <div className={`${s.cell} ${s.work}`}>
              {m.label && (
                <p className={s.label}>
                  {m.label}
                </p>
              )}
            </div>
            <div className={`${s.cell} ${s.life}`}>
              {m.lead && (
                <p className={s.lead} data-long={m.lead.length > 110 || undefined}>
                  {m.lead}
                </p>
              )}
            </div>
          </div>
        )}
      </header>

      <main className={s.area} ref={area}>
        <div className={s.paper} ref={paper} data-paper="" />
        {tools && (
          <div className={`${s.grid} ${s.phoneTools}`}>
            {['work', 'life'].map((k) => (
              <div key={k} className={`${s.cell} ${s[k]}`}>
                <div className={s.body}>
                  <div className={s.bodyIn}>
                    <Toggles side={k} layers={m.layers[k]} off={off} onFlip={flip} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {nothing && (
          <p className={s.nothing} role="status">
            <span>
              <b>Every layer is off.</b>
            </span>
            <span className={s.back}>
              <button type="button" onClick={() => setOff(new Set())}>
                Turn them on
              </button>
            </span>
          </p>
        )}
        {m.shown.map((r) => (
          <Row key={r.key} r={r} heading={heading(r)} {...shared} />
        ))}
        {m.earlier.length > 0 && !nothing && (
          <>
            <div className={s.opener}>
              <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? 'Close the earlier rows' : `Earlier: ${m.earlier.length} more ${m.earlier.length > 1 ? 'rows' : 'row'}, ${m.earlierYears}`}
              </button>
            </div>
            <Fold off={!open}>
              {m.earlier.map((r) => (
                <Row key={r.key} r={r} heading={heading(r)} {...shared} />
              ))}
            </Fold>
          </>
        )}
        {m.undated && <Row r={m.undated} heading={heading(m.undated)} {...shared} />}
        {both && !nothing && (
          <button
            type="button"
            className={s.strip}
            data-to={picked === 'life' ? 'work' : 'life'}
            onClick={(e) => pick(picked === 'life' ? 'work' : 'life', e.clientY || undefined)}
            aria-label={picked === 'life' ? 'Bring the work side forward' : 'Bring the life side forward'}
          >
            <span aria-hidden="true">{picked === 'life' ? 'Work' : 'Life'}</span>
          </button>
        )}
        <Lines item={active} box={area} redraw={redraw} wait={1500} />
      </main>

      {(m.email || m.contact.length > 0) && (
        <footer className={s.foot}>
          <div className={`${s.paper} ${s.even}`} />
          <h2 className={s.sr}>Contact</h2>
          {m.email && (
            <a className={s.email} href={`mailto:${m.email}`} aria-label={m.email} style={{ '--em': Math.max(m.email.length * 0.58, 6) }}>
              <Split className={s.mail}>
                <span>{m.email}</span>
              </Split>
            </a>
          )}
          {m.contact.length > 0 && (
            <ul className={s.links}>
              {m.contact.map((c, i) => (
                <li key={i}>
                  <a href={c.href} data-ground={i % 2 ? 'life' : 'work'}>
                    <b>{c.label}</b>
                    <span>{c.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </footer>
      )}
    </div>
  )
}
