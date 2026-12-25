import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { script } from './script'
import { useReel } from './useReel'
import { Drawn, GLASS, INNER, LIGHT } from './Sets'
import { Bay, Thing, Tool } from './Props'
import Lettering from './Lettering'
import s from './film-noir.module.css'

const HEX = /^#[0-9a-f]{6}$/i
const LONG = 120 // words a typed card shows before it is folded

// Which part of a wide set a narrow screen sees: 0 is its left edge, 1 its right.
const FOCUS = { door: 0.5, last: 0.65, stairs: 0.25, platform: 0.12, quay: 0.13, lift: 0.4, roof: 0.2, cafe: 0.3, viaduct: 0.26, window: 0.26 }

// ---- the light ----------------------------------------------------------

function Light({ kind, id }) {
  return (
    <div className={s.light} aria-hidden="true">
      <div className={s.sway}>
        {kind === 'car' ? (
          <div className={s.cone} />
        ) : (
          <div className={s.beam}>
            <svg viewBox="0 0 1600 2720" preserveAspectRatio="none" focusable="false">
              <defs>
                <linearGradient id={`${id}-slat`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#08080a" stopOpacity="0" />
                  <stop offset="0.22" stopColor="#08080a" stopOpacity="0.84" />
                  <stop offset="0.78" stopColor="#08080a" stopOpacity="0.84" />
                  <stop offset="1" stopColor="#08080a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${id}-edge-a`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="360" y2="0">
                  <stop offset="0" stopColor="#08080a" stopOpacity="0.84" />
                  <stop offset="0.82" stopColor="#08080a" stopOpacity="0.84" />
                  <stop offset="1" stopColor="#08080a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${id}-edge-b`} gradientUnits="userSpaceOnUse" x1="1240" y1="0" x2="1600" y2="0">
                  <stop offset="0" stopColor="#08080a" stopOpacity="0" />
                  <stop offset="0.18" stopColor="#08080a" stopOpacity="0.84" />
                  <stop offset="1" stopColor="#08080a" stopOpacity="0.84" />
                </linearGradient>
              </defs>
              {/* the dark on either side reaches well past the set, in one piece, so no seam can show */}
              <rect x="-4800" width="5160" height="2720" fill={`url(#${id}-edge-a)`} />
              <rect x="1240" width="5160" height="2720" fill={`url(#${id}-edge-b)`} />
              <rect x="776" width="48" height="2720" fill="#08080a" opacity="0.8" />
              {Array.from({ length: 41 }, (_, i) => (
                <rect key={i} x="330" y={i * 68 - 20} width="940" height="42" fill={`url(#${id}-slat)`} />
              ))}
            </svg>
          </div>
        )}
      </div>
    </div>
  )
}

// ---- cards --------------------------------------------------------------

const count = (rows) => rows.flatMap((r) => r.value).join(' ').split(/\s+/).length

function TypedCard({ card, on = true, heading: H = 'h3', beat }) {
  const [open, setOpen] = useState(false)
  const [tight, setTight] = useState(false)
  const box = useRef(null)
  // folded when it is long, or when the screen is too low for it
  const long = tight || count(card.rows) > LONG
  useEffect(() => {
    const el = box.current
    const rows = el.querySelector('[data-scrolls]')
    const look = () => {
      const room = parseFloat(getComputedStyle(el).maxHeight)
      setTight(rows.scrollHeight + el.offsetHeight - rows.clientHeight > room + 1)
    }
    const watch = new ResizeObserver(look)
    watch.observe(el)
    window.addEventListener('resize', look)
    return () => {
      watch.disconnect()
      window.removeEventListener('resize', look)
    }
  }, [])
  return (
    <div ref={box} className={s.card} data-typed="" data-on={on || undefined} data-beat={beat} data-folded={(long && !open) || undefined}>
      <span className={s.pin} aria-hidden="true" />
      <H className={s.tag}>{card.tag}</H>
      <div className={s.rows} data-scrolls="">
        <dl>
          {card.rows.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              {Array.isArray(r.value) ? (
                r.value.map((v, i) => (
                  <dd key={i} className={r.value.length > 1 ? s.point : undefined}>
                    {v}
                  </dd>
                ))
              ) : (
                <dd>{r.href ? <a href={r.href}>{r.value}</a> : r.value}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
      {long && (
        <button type="button" className={s.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Fold the card' : 'Read the rest'}
        </button>
      )}
      {card.link && (
        <p className={s.link}>
          <a href={card.link.href}>{card.link.text}</a>
        </p>
      )}
    </div>
  )
}

function TitleCard({ scene, line, h1 }) {
  const lines = scene.items ? scene.items.map((x) => x.line) : scene.lines
  return (
    <div className={s.title} data-words="">
      {h1 ? (
        <>
          <h1 className={s.sr}>{scene.title}</h1>
          {scene.note && <p className={s.credit}>{scene.note}</p>}
        </>
      ) : (
        <h2 className={s.credit}>
          <b>{scene.title}</b>
          {scene.note && <span>{scene.note}</span>}
        </h2>
      )}
      {lines.length > 0 && (
        <div className={s.lines}>
          {lines.map((text, i) => (
            <p key={i} data-on={i === line || undefined} data-long={text.length > 96 || undefined}>
              {text}
            </p>
          ))}
        </div>
      )}
      {h1 && <p className={s.hint}>Scroll to go in</p>}
    </div>
  )
}

// ---- what stands in a set and carries words ------------------------------

const Frames = ({ pages, page }) =>
  pages.map((list, n) => (
    <ul key={n} className={s.frames} data-on={n === page || undefined} data-beat={n} data-n={list.length}>
      {list.map((e, i) => (
        <li key={i}>
          <b>{e.url ? <a href={e.url}>{e.title}</a> : e.title}</b>
          {e.from && <span>{e.from}</span>}
          {e.when && <small>{e.when}</small>}
          <i aria-hidden="true" />
        </li>
      ))}
    </ul>
  ))

const Desks = ({ pages, page }) => {
  let n = -1
  return pages.map((list, d) => (
    <ul key={d} className={s.tools} data-on={d === page || undefined} data-n={list.length}>
      {list.map((g, i) => {
        n += 1
        return (
          <li key={i}>
            <Tool n={n} />
            <div>
              <h3>{g.name}</h3>
              {g.keywords.length > 0 && <p>{g.keywords.join(', ')}</p>}
            </div>
          </li>
        )
      })}
    </ul>
  ))
}

function Shelf({ items, beat, go, rtl }) {
  return (
    <div className={s.shelf}>
      <div className={s.bays} aria-hidden="true">
        {Array.from({ length: items.length + 7 }, (_, i) => i - 3).map((n) => (
          <div key={n} style={{ '--n': n }}>
            <Bay n={n} />
          </div>
        ))}
      </div>
      <div className={rtl ? `${s.lights} ${s.flip}` : s.lights}>
        <Light id="fn-shelf" />
      </div>
      <svg className={s.lamp} viewBox="0 0 200 700" aria-hidden="true" focusable="false">
        <linearGradient id="fn-lamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ecebe6" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ecebe6" stopOpacity="0" />
        </linearGradient>
        <path d="M66 92h68L250 700H-50z" fill="url(#fn-lamp)" />
        <path d="M97 0h6v40h-6z" fill="#0c0c0d" />
        <path d="M46 92q8-56 54-56t54 56z" fill="var(--brass)" />
      </svg>
      <ol className={s.bays}>
        {items.map((x, i) => (
          <li key={i} style={{ '--n': i }} data-on={i === beat || undefined}>
            <button type="button" data-beat={i} aria-current={i === beat ? 'true' : undefined} onClick={() => go(i)}>
              <Thing n={i} />
              <span>
                <b>{x.name}</b>
                {x.when && <small>{x.when}</small>}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Drawers({ items, beat, go }) {
  const columns = Math.ceil(items.length / 4)
  const blanks = columns * 4 - items.length
  return (
    <div className={s.cabinet} style={{ '--col': Math.max(0, Math.min(Math.floor(beat / 4), columns - 2)) }} data-one={columns === 1 || undefined}>
      <ol>
        {items.map((x, i) => (
          <li key={i} data-on={i === beat || undefined}>
            <button type="button" data-beat={i} aria-current={i === beat ? 'true' : undefined} onClick={() => go(i)}>
              <span>
                <b>{x.name}</b>
                <small>{[`Case ${x.no}`, x.when].filter(Boolean).join(', ')}</small>
              </span>
              <i aria-hidden="true" />
            </button>
          </li>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <li key={`b${i}`} className={s.blank} aria-hidden="true">
            <i />
          </li>
        ))}
      </ol>
    </div>
  )
}

const Calling = ({ name, label, links }) => (
  <div className={s.calling}>
    <p className={s.who}>{name}</p>
    {label && <p className={s.what}>{label}</p>}
    {links.length > 0 && (
      <ul data-scrolls="">
        {links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <small>{l.label}</small> <span>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    )}
  </div>
)

// ---- a scene ------------------------------------------------------------

function Scene({ scene, beat, node, rtl, go }) {
  const { set, kind } = scene
  const id = `fn${scene.no}`
  const flip = Boolean(scene.left) !== rtl
  const focus = FOCUS[set] ?? 0.28
  const share = (list) => (list?.length ? Math.min(list.length - 1, Math.floor((beat * list.length) / scene.beats)) : 0)
  const move = flip ? `${s.layer} ${s.flip}` : s.layer
  const jump = (i) => go(scene.no - 1, i)
  return (
    <section
      id={scene.id}
      ref={node}
      className={s.scene}
      data-kind={kind}
      data-set={set}
      data-first={scene.no === 1 || undefined}
      data-left={scene.left || undefined}
      data-card={scene.card ? '' : undefined}
      aria-label={kind === 'door' ? scene.title : [scene.title, scene.name].filter(Boolean).join(', ')}
      style={{ '--fx': flip ? 1 - focus : focus }}
    >
      <div className={s.art}>
        <div className={s.cover}>
          <Drawn set={set} layer="back" id={`${id}b`} className={move} />
          <Drawn set={set} layer="cast" id={`${id}c`} className={`${move} ${s.cast}`} />
          <div className={rtl ? `${s.lights} ${s.flip}` : s.lights}>
            <Light id={`${id}l`} kind={LIGHT[set]} />
          </div>
          <Drawn set={set} layer="glow" id={`${id}g`} className={`${move} ${s.glow}`} />
          {kind === 'door' && <Lettering id={`${id}n`} name={scene.title} label={scene.label} cx={800} top={GLASS.y} width={GLASS.w} className={`${s.layer} ${s.name}`} />}
          {kind === 'last' && <Lettering id={`${id}n`} name={scene.calling.name} cx={flip ? 1600 - INNER.x - INNER.w / 2 : INNER.x + INNER.w / 2} top={INNER.y + 40} width={INNER.w} mirrored className={`${s.layer} ${s.back}`} />}
          {(set === 'corner' || set === 'window') && (
            <div className={s.rain} aria-hidden="true">
              <i />
            </div>
          )}
          <Drawn set={set} layer="fore" id={`${id}f`} className={move} />
        </div>
        <div className={s.vignette} aria-hidden="true" />
      </div>

      <p className={s.sr}>The drawing: {scene.drawing}</p>
      <TitleCard scene={scene} line={scene.items ? beat : share(scene.lines)} h1={kind === 'door'} />

      {scene.frames?.length > 0 && <Frames pages={scene.frames} page={share(scene.frames)} />}
      {scene.desks?.length > 0 && <Desks pages={scene.desks} page={share(scene.desks)} />}
      {kind === 'records' && <Shelf items={scene.items} beat={beat} go={jump} rtl={rtl} />}
      {kind === 'cabinet' && <Drawers items={scene.items} beat={beat} go={jump} />}
      {scene.card && <TypedCard card={scene.card} beat={scene.beats - 1} />}
      {scene.items?.map((x, i) => <TypedCard key={i} card={x.card} on={i === beat} beat={i} />)}
      {scene.calling && <Calling {...scene.calling} />}
    </section>
  )
}

// ---- the page -----------------------------------------------------------

export default function FilmNoir({ resume, settings }) {
  const reel = useMemo(() => script(resume, settings), [resume, settings])
  const { scenes, length, rtl } = reel
  const { root, track, parts, live, now, go } = useReel(scenes)
  const list = useRef(null)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#0c0c0d'
    return () => {
      document.body.style.background = before
    }
  }, [])

  // focus never lands on something in the dark: the light goes to it
  const onFocus = (e) => {
    const part = e.target.closest('section')
    const i = parts.current.indexOf(part)
    if (!live || i < 0 || !e.target.matches(':focus-visible')) return
    const beat = Number(e.target.closest('[data-beat]')?.dataset.beat ?? scenes[i].beats - 1)
    if (i !== now.scene || beat !== (now.beats[i] ?? 0) || e.target.closest(`.${s.card}`)) go(i, beat, true)
  }
  const pick = (e, i) => {
    if (!live) return
    e.preventDefault()
    list.current?.close()
    go(i)
  }
  const nameOf = (x) => (x.kind === 'door' ? 'The door' : [x.title, x.name].filter(Boolean).join(', '))
  const links = scenes.map((x, i) => (
    <li key={x.id}>
      <a href={`#${x.id}`} aria-current={i === now.scene ? 'true' : undefined} onClick={(e) => pick(e, i)}>
        <b>{x.no}</b> <span>{nameOf(x)}</span>
      </a>
    </li>
  ))

  return (
    <div
      ref={root}
      className={`${fonts} ${s.root}`}
      dir={rtl ? 'rtl' : undefined}
      data-live={live || undefined}
      style={HEX.test(settings?.brass || '') ? { '--brass': settings.brass } : undefined}
    >
      <div ref={track} className={s.track} style={{ '--len': length }}>
        <main className={s.stage} onFocus={onFocus}>
          {scenes.map((x, i) => (
            <Scene key={x.id} scene={x} beat={now.beats[i] ?? 0} node={(el) => void (parts.current[i] = el)} rtl={rtl} go={go} />
          ))}
          {settings?.grain !== false && <div className={s.grain} aria-hidden="true" />}
        </main>
      </div>

      <nav className={s.strip} aria-label="Scenes" style={{ '--n': scenes.length }}>
        <ol>{links}</ol>
      </nav>
      <button type="button" className={s.index} dir="ltr" aria-haspopup="dialog" onClick={() => list.current?.showModal()}>
        <span className={s.sr}>Scenes. Now at </span>
        {now.scene + 1}
        <small> of {scenes.length}</small>
      </button>
      <dialog ref={list} className={s.list} aria-label="Scenes" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <nav aria-label="All scenes">
          <ol>{links}</ol>
        </nav>
        <form method="dialog">
          <button>Close</button>
        </form>
      </dialog>
    </div>
  )
}
