import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { build, LOOKS_LIKE } from './content'
import { createEngine } from './engine'
import { POSES } from './figure'
import { fonts } from './fonts'
import { drawShape } from './outline'
import Paper from './Paper'
import { createPlan, ORDER, VARIANTS } from './plan'
import { Icon, Mark, neutralShape, Puppet } from './Puppet'
import { CAST, measure, OBJECTS, PLACES, wordTree } from './shapes'
import s from './shadow.module.css'

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = ['glow', 'centre', 'shadow', 'wood', 'edge', 'card']
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The words of one page. The same on the caption card, in the list of all captions, and without scripts.
function Words({ page }) {
  const list = page.blocks.filter((b) => b.type === 'li')
  return (
    <>
      {page.blocks.map((b, i) => b.type === 'p' && <p key={i} dir="auto">{b.text}</p>)}
      {list.length > 0 && (
        <ul className={s.points}>
          {list.map((b, i) => (
            <li key={i} dir="auto" data-more={b.more || undefined}>{b.text}</li>
          ))}
        </ul>
      )}
      {page.links && (
        <ul className={s.links}>
          {page.links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                <span>{l.label}</span> <b>{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
      )}
      {page.link && (
        <p>
          <a className={s.link} href={page.link}>{plainUrl(page.link)}</a>
        </p>
      )}
    </>
  )
}

function Heading({ page, as: Tag }) {
  return (
    <>
      <Tag dir="auto" data-long={page.title.length > 56 || undefined}>{page.title}</Tag>
      {page.meta && <p className={s.meta} dir="auto">{page.meta}</p>}
    </>
  )
}

function AllCaptions({ scenes }) {
  return scenes.map((scene, i) => (
    <section key={i}>
      <p className={s.where}>{scene.card}</p>
      {scene.pages.map((page, n) => {
        const again = n > 0 && scene.pages[n - 1].title === page.title && scene.pages[n - 1].meta === page.meta
        return (
          <div key={n} className={s.passage}>
            {!again && <Heading page={page} as="h2" />}
            <Words page={page} />
          </div>
        )
      })}
    </section>
  ))
}

export default function ShadowPuppets({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const slim = useMemo(() => build(resume, settings, true).scenes, [resume, settings])
  const { scenes, rtl } = m
  const variant = VARIANTS.includes(settings?.figure) ? settings.figure : 'coat'
  const lantern = variant === 'lantern'

  const [cur, setCur] = useState(0)
  const [page, setPage] = useState(0)
  const [made, setMade] = useState(true) // is the tableau made
  const [live, setLive] = useState(false)
  const [open, setOpen] = useState(false) // the list of all captions
  const [size, setSize] = useState(null)
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const paper = useRef(null)
  const unit = useRef(null)
  const dialog = useRef(null)
  const body = useRef(null)
  const nodes = useRef({})
  const engine = useRef(null)
  // what the engine and the key handler read between renders
  const now = useRef({ cur: 0, page: 0, made: true })
  now.current = { cur, page, made }

  // The engine asks the plan about scenes by number, and the plan needs the page of the scene being shown.
  const staged = useMemo(() => scenes.map((x) => ({ ...x, page: 0 })), [scenes])
  const small = Boolean(size && size.width < 600)
  useEffect(() => {
    staged.forEach((x, i) => (x.pages = (small ? slim : scenes)[i].pages))
  }, [staged, small, slim, scenes])
  const plan = useMemo(() => createPlan(staged, { rtl, lantern }), [staged, rtl, lantern])

  const take = useCallback((id, what, node) => {
    const n = (nodes.current[id] ||= { parts: {} })
    if (what.startsWith('part:')) n.parts[what.slice(5)] = node
    else n[what] = node
  }, [])

  // How everything stands before scripts run: the first tableau, made and lit.
  const start = useMemo(() => {
    const out = {}
    for (const id of ORDER) {
      if (plan.cast(0).includes(id)) {
        const o = plan.offset(0, id)
        const own = plan.shape(0, id)
        out[id] = {
          style: { left: `calc(50% + var(--u) * ${o.x}${o.wide ? ' * var(--spread)' : ''})`, transform: `translateY(calc(var(--u) * ${-plan.line(id)})) scale(${o.s * o.face}, ${o.s})` },
          pose: POSES[scenes[0].pose],
          d: drawShape(own && own !== 'words' ? own : CAST[id === 'figure' ? 'lantern' : id]),
        }
      } else {
        const [at, d, size] = plan.rest[id]
        out[id] = {
          style: { left: `${(rtl ? 1 - at : at) * 100}%`, transform: `translateY(calc(var(--u) * ${-plan.line(id)})) scale(${size * (1 + d * 0.3)})`, filter: `blur(${d * 9}px)`, opacity: 1 - d * 0.46, color: `color-mix(in srgb, #6d3206 ${d * 78}%, var(--shadow))` },
          pose: POSES.rest,
          d: drawShape(CAST[id]),
        }
      }
    }
    return out
  }, [plan, scenes, rtl])

  // the tree of words is cut to the paper it has to fit
  const skills = scenes.findIndex((x) => x.id === 'skills')
  const tree = useMemo(() => {
    if (skills < 0 || !size) return null
    const { width, unit: u, tall } = size
    const letters = Math.max(width < 600 ? 13 : 14.5, 15 * u) / u
    return { size: letters, ...wordTree(scenes[skills].groups, { width: Math.min((width - 14) / u, 880), top: tall / u - 14, foot: 152, size: letters, least: 12 / u }) }
  }, [scenes, skills, size])

  /* ------------------------------------------------------------ the engine */

  useEffect(() => {
    const flare = () => {
      if (reducedMotion()) return
      paper.current?.querySelector('[data-flare]')?.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.25 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' })
    }
    const neutral = Object.fromEntries(ORDER.map((id) => [id, id === 'figure' ? CAST.lantern : CAST[id]]))
    const e = createEngine({
      nodes: nodes.current,
      plan,
      neutral,
      lantern,
      chair: variant === 'chair',
      reduced: reducedMotion,
      on: {
        set: () => {
          setMade(true)
          flare()
        },
        end: () => setMade(false),
      },
    })
    engine.current = e
    let begun = false
    const look = () => {
      const u = unit.current.getBoundingClientRect().width / 100
      const box = paper.current.getBoundingClientRect()
      const css = getComputedStyle(unit.current)
      const band = parseFloat(css.getPropertyValue('--band'))
      const tags = parseFloat(css.getPropertyValue('--tags'))
      if (!u || !box.width) return
      const next = { width: box.width, unit: u, reach: Math.max(90, (box.height - band) * 0.4), spread: Number(css.getPropertyValue('--spread')) || 1 }
      e.resize(next)
      setSize({ width: box.width, unit: u, tall: box.height - band - tags })
      if (begun) return
      begun = true
      for (const n of Object.values(nodes.current)) if (n.body) n.body.style.left = '0px'
      // the walk belongs to the lighting of the lamp; a page that was slow to wake keeps its first tableau
      e.start(0, !reducedMotion() && performance.now() < 4000)
    }
    look()
    const ro = new ResizeObserver(look)
    ro.observe(paper.current)
    setLive(true)
    return () => {
      ro.disconnect()
      e.stop()
    }
  }, [plan, lantern, variant])

  useEffect(() => {
    if (tree) engine.current?.words(tree.shape)
  }, [tree])

  useEffect(() => {
    const old = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--night')
    return () => {
      document.body.style.background = old
    }
  }, [])

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [cur, page, made])

  /* ------------------------------------------------------ what can be done */

  const turn = (n) => {
    staged[now.current.cur].page = n
    setPage(n)
    engine.current?.page()
  }
  const cue = (i, keep) => {
    staged.forEach((x) => (x.page = 0))
    setCur(i)
    setPage(0)
    setMade(false)
    setSaid('')
    now.current = { cur: i, page: 0, made: false }
    engine.current?.cue(i, keep)
  }
  const show = (i) => {
    cue(i)
    engine.current?.place()
  }
  const next = () => cue((now.current.cur + 1) % scenes.length)

  useEffect(() => {
    const key = (e) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || dialog.current?.open) return
      e.preventDefault()
      next()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // picking up a puppet the present scene has no use for calls for the next scene that has
  const want = (id) => {
    if (plan.cast(now.current.cur).includes(id)) return true
    const i = plan.next(now.current.cur, id)
    if (i < 0) return false
    cue(i, id)
    return true
  }
  const hands = (id) => {
    const at = (e) => {
      const box = paper.current.getBoundingClientRect()
      return [e.clientX - box.left, e.clientY - box.top]
    }
    return {
      onPointerDown: (e) => {
        if (e.button > 0 || !want(id)) return
        e.currentTarget.setPointerCapture(e.pointerId)
        engine.current?.grab(id, ...at(e))
      },
      onPointerMove: (e) => engine.current?.drag(id, ...at(e)),
      onPointerUp: () => engine.current?.release(id),
      onPointerCancel: () => engine.current?.release(id),
    }
  }
  const onGripKey = (id) => (e) => {
    const move = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
    if (!move && e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (e.ctrlKey || e.metaKey || e.altKey || !want(id)) return
    if (!move) {
      engine.current.drop(id)
      return setSaid(`The ${called(id)} is on its mark.`)
    }
    engine.current.nudge(id, ...move)
    const { dx, dy } = engine.current.where(id)
    const parts = [Math.abs(dx) > 4 && `${Math.round(Math.abs(dx))} to the ${dx < 0 ? 'left' : 'right'} of its mark`, dy > 4 && `${Math.round(dy)} away from the paper`].filter(Boolean)
    setSaid(`The ${called(id)} is ${parts.join(', ') || 'on its mark'}.`)
  }

  /* --------------------------------------------------------------- drawing */

  const scene = (small ? slim : scenes)[Math.min(cur, scenes.length - 1)]
  const text = scene.pages[Math.min(page, scene.pages.length - 1)]
  const more = page < scene.pages.length - 1
  const cast = plan.cast(cur)
  const called = (id) => (id === 'figure' && lantern ? 'lantern' : id)
  const both = [...cast].reverse().map((id) => `the ${called(id)}`).join(' and ')
  const iconOf = (x) => PLACES[x.icon] || OBJECTS[x.icon] || (x.icon === 'figure' ? neutralShape('figure', variant) : CAST[x.icon])
  const usable = (id) => scenes.some((_, i) => plan.cast(i).includes(id))

  const main = !made
    ? { label: 'Set the scene', act: () => engine.current?.place() }
    : more
      ? { label: 'Read on', act: () => turn(page + 1) }
      : scenes.length > 1 && { label: cur < scenes.length - 1 ? 'Next scene' : 'From the start', act: next }

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const letters = measure(m.name, 1) * (m.pierced ? 1.2 : 1.12)

  return (
    <div ref={root} className={`${s.root} ${fonts}`} data-live={live} data-rtl={rtl} style={style}>
      <div className={s.frame} data-rows={scenes.length > 8 ? 2 : 1}>
        <span className={s.rails} aria-hidden="true"><i /><i /><i /><i /></span>

        <header className={s.strip}>
          <h1 className={m.pierced ? s.name : `${s.name} ${s.painted}`} style={{ '--letters': letters.toFixed(2) }} dir={rtl ? 'rtl' : 'ltr'}>
            {m.name}
          </h1>
          {m.line && <p className={s.line} dir="auto">{m.line}</p>}
        </header>

        <nav className={s.cards} aria-label="Scenes" dir={rtl ? 'rtl' : 'ltr'}>
          <ol style={{ '--cards': scenes.length, '--row': scenes.length > 8 ? Math.ceil(scenes.length / 2) : scenes.length }}>
            {scenes.map((x, i) => (
              <li key={i}>
                <button type="button" className={s.card} aria-current={i === cur ? 'true' : undefined} onClick={() => show(i)}>
                  <Icon shape={iconOf(x)} />
                  <span dir="auto">{x.card}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <main className={s.stage}>
          <div ref={paper} className={s.paper} role="group" aria-label="The puppets">
            <Paper />
            <i ref={unit} className={s.unit} />
            <div className={s.marks} data-shown={live && !made} aria-hidden="true">
              {cast.map((id) => {
                const o = plan.offset(cur, id)
                return (
                  <Mark
                    key={id}
                    shape={neutralShape(id, variant)}
                    style={{ left: `calc(50% + var(--u) * ${o.x}${o.wide ? ' * var(--spread)' : ''})`, transform: `translateY(calc(var(--u) * ${-plan.line(id)})) scale(${o.s * o.face}, ${o.s})` }}
                  />
                )
              })}
            </div>
            {ORDER.map((id) => (
              <Puppet key={id} id={id} start={start[id]} front={cast.includes(id)} variant={variant} take={take} hands={usable(id) ? hands(id) : undefined} tree={id === 'tree' && tree ? { ...tree, open: made && scene.id === 'skills' } : null} />
            ))}
            <div className={s.ground} aria-hidden="true">
              <svg viewBox="0 0 1200 60" preserveAspectRatio="none">
                <path d="M0 6 C90 2 160 8 260 6 C380 3 470 9 600 7 C740 5 830 9 950 6 C1050 3 1120 8 1200 5 L1200 60 L0 60Z" />
              </svg>
            </div>
            <div className={s.grips}>
              {ORDER.filter(usable).map((id) => (
                <button
                  key={id}
                  type="button"
                  ref={(n) => take(id, 'grip', n)}
                  className={s.grip}
                  data-cast={cast.includes(id)}
                  data-wanted={cast.includes(id) && !made}
                  aria-label={`Handle of the ${called(id)}`}
                  aria-describedby="sp-how"
                  onKeyDown={onGripKey(id)}
                  onClick={(e) => e.detail === 0 && onGripKey(id)({ key: 'Enter', preventDefault() {} })}
                  {...hands(id)}
                >
                  <i />
                </button>
              ))}
            </div>
            <p id="sp-how" className={s.sr}>Arrow keys move the puppet, Enter puts it on its mark, N goes to the next scene.</p>
          </div>

          <section className={s.caption} aria-label="Caption" dir={rtl ? 'rtl' : undefined}>
            <div className={s.words} aria-live="polite">
              <div key={`${cur}-${page}-${made}`} className={s.fresh}>
                {made ? (
                  <>
                    <div className={s.head}>
                      <Heading page={text} as="h2" />
                      <p className={s.sr}>
                        {scene.scene}
                        {scene.id === 'projects' && ` Now it is ${LOOKS_LIKE[text.kind]}.`}
                      </p>
                    </div>
                    <div className={s.body} ref={body} tabIndex={-1}>
                      <Words page={text} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className={s.head}>
                      <h2 dir="auto">{scene.card}</h2>
                      <p className={s.meta} dir="ltr">Scene {cur + 1} of {scenes.length}</p>
                    </div>
                    <div className={s.body}>
                      <p className={s.hint} dir="ltr">
                        Bring {both} to the dotted {cast.length > 1 ? 'marks' : 'mark'} by the wooden {cast.length > 1 ? 'handles' : 'handle'}. Pull a handle up to draw a puppet away from the paper, down to press it close.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className={s.controls}>
              {made && scene.pages.length > 1 && (
                <div className={s.pager}>
                  <button type="button" onClick={() => turn(page - 1)} disabled={page === 0} aria-label="Page back"><i data-dir="back" /></button>
                  <span aria-label={`Page ${page + 1} of ${scene.pages.length}`}>{page + 1}/{scene.pages.length}</span>
                  <button type="button" onClick={() => turn(page + 1)} disabled={!more} aria-label="Page on"><i /></button>
                </div>
              )}
              {main && <button type="button" className={s.main} onClick={main.act}>{main.label}</button>}
              <button type="button" className={s.all} onClick={() => setOpen(true)}>All captions</button>
            </div>
          </section>
          <p className={s.sr} role="status">{said}</p>
        </main>
      </div>

      {open && (
        <dialog ref={dialog} className={s.dialog} aria-label="All captions" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div className={s.pages}>
            <button type="button" className={s.close} onClick={() => dialog.current.close()}>Close</button>
            <AllCaptions scenes={scenes} />
          </div>
        </dialog>
      )}
      <noscript>
        <div className={`${s.pages} ${s.printed}`}>
          <AllCaptions scenes={scenes} />
        </div>
      </noscript>
    </div>
  )
}
