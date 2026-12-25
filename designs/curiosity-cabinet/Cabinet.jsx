// The cabinet and what stands in it. Drawn once for the page and, on a wide screen, a second time
// under the magnifier (`copy`), where it is only a picture.
import { memo } from 'react'
import { CURIOS } from './curios'
import { Fern, Rack, Scroll, Tags } from './fittings'
import { RISER, ROW, OBJ } from './layout'
import s from './cabinet.module.css'

const pos = (x, y, w, h) => ({ left: x, top: y, width: w, height: h })
const long = (t) => [...t].length
const slant = (id) => ((id.length * 37 + id.charCodeAt(id.length - 1) * 13) % 7) / 4 - 0.75

/* ---------- the calling card ---------- */

const em = (t) => [...t].reduce((n, c) => n + (c.codePointAt(0) > 0x2e80 ? 1 : /[A-Zmw]/.test(c) ? 0.66 : /[iltjf' .]/.test(c) ? 0.29 : 0.47), 0)

// The largest size at which the name fits the card, on as many lines as that takes
function nameSize(name, width, height) {
  const parts = name.split(/(?<=-)|\s+/)
  for (let size = 196; size > 40; size -= 4) {
    let lines = 1
    let used = 0
    let fits = true
    for (const p of parts) {
      const w = em(p) * size
      if (w > width) fits = false
      if (used && used + 0.25 * size + w > width) {
        lines++
        used = w
      } else used += (used ? 0.25 * size : 0) + w
    }
    if (fits && lines * size * 1.02 <= height) return size
  }
  return 40
}

function Card({ item }) {
  const { title, line, where } = item
  const more = (line ? (long(line) > 44 ? 150 : 84) : 0) + (where ? 62 : 0)
  return (
    <>
      <span className={s.fern}><Fern /></span>
      <div className={s.card}>
        <h1 className={s.name} dir="auto" style={{ '--fit': `${nameSize(title, 900, 498 - more)}px` }}>{title}</h1>
        {line && <p className={s.line} dir="auto" data-long={long(line) > 80 || undefined}>{line}</p>}
        {where && <p className={s.where} dir="auto">{where}</p>}
      </div>
    </>
  )
}

/* ---------- notes ---------- */

export const Note = ({ note, open }) => (
  <>
    {note.paras.map((p, i) => <p key={i} dir="auto" data-lead={(i === 0 && long(p) <= 240) || undefined}>{p}</p>)}
    {note.points.length > 0 && (
      <ul className={s.points}>
        {note.points.map((p, i) => <li key={i} dir="auto">{p}</li>)}
      </ul>
    )}
    {note.words.length > 0 && (
      <ul className={s.words} dir="auto">
        {note.words.map((w, i) => <li key={i} dir="auto">{w}</li>)}
      </ul>
    )}
    {note.links.map((l) => (
      <p key={l.href}>
        <a href={l.href} tabIndex={open ? undefined : -1}>{l.text}</a>
      </p>
    ))}
  </>
)

const Links = ({ links, open }) => (
  <ul className={s.taglist}>
    {links.map((l, i) => (
      <li key={i}>
        <a href={l.href} tabIndex={open ? undefined : -1}>
          <span dir="auto">{l.name}</span>
          <b dir="auto">{l.text}</b>
        </a>
      </li>
    ))}
  </ul>
)

const Lines = ({ lines }) =>
  lines.map((t, i) => (
    <span key={i}>
      {i > 0 && ' · '}
      <bdi>{t}</bdi>
    </span>
  ))

const Rest = ({ items, open }) => (
  <ol className={s.rest}>
    {items.map((x) => (
      <li key={x.id} dir="auto">
        <h3>{x.title || x.vials?.join(', ')}</h3>
        {x.lines.length > 0 && <p className={s.sub}><Lines lines={x.lines} /></p>}
        {x.note && <Note note={x.note} open={open} />}
      </li>
    ))}
  </ol>
)

/* ---------- one kept object ---------- */

const Drawing = ({ item }) => {
  if (item.kind === 'tags') return <Tags names={item.links.map((l) => l.name)} />
  const Curio = CURIOS[item.curio]
  return (
    <svg viewBox="0 0 440 440" aria-hidden="true" focusable="false">
      <ellipse cx="226" cy="432" rx="170" ry="13" fill="#0d0805" opacity="0.6" />
      {item.kind === 'rack' ? <Rack vials={item.vials} hues={item.hues} /> : item.kind === 'scroll' ? <Scroll seed={item.seed} /> : <Curio />}
    </svg>
  )
}

const Label = ({ item }) => {
  if (item.kind === 'rack' && !item.title) return null
  const lines = item.lines || []
  const n = long(item.title)
  return (
    <span className={s.label} data-size={n > 46 ? 'xs' : n > 24 ? 's' : undefined} style={{ '--slant': `${slant(item.id)}deg` }}>
      <span className={s.title} dir="auto">{item.title}</span>
      {lines.length > 0 && (
        <span className={s.sub} dir="auto">
          <Lines lines={lines} />
        </span>
      )}
    </span>
  )
}

// `view` says which object is open and where its note goes; the copy has none
function Thing({ item, spot, view, act, copy }) {
  const { kind, id } = item
  const open = view?.open === id
  const near = view?.at === id
  const noted = Boolean(item.note || kind === 'tags' || kind === 'drawer')
  const f = open ? view.frame : null
  const sheet = f?.sheet
  const Li = copy ? 'div' : 'li'
  const Btn = copy ? 'div' : 'button'
  const name = kind === 'card' ? `${item.title}: the calling card` : kind === 'rack' ? item.title || item.vials.join(', ') : undefined
  return (
    <Li className={s.spot} data-kind={kind} data-open={open || undefined} data-near={near || undefined} data-id={id} style={{ '--x': `${spot.x}px`, '--y': `${spot.y}px`, '--w': `${spot.w}px` }}>
      {kind === 'card' && <Card item={item} />}
      <Btn className={s.thing} {...(!copy && { type: 'button', id: `see-${id}`, 'data-thing': id, 'aria-label': name, 'aria-expanded': noted ? open : undefined, onFocus: () => act.focus(id) })}>
        {kind === 'drawer' ? (
          <span className={s.front} style={{ height: spot.h }}>
            <i /><i />
            <span className={s.label}>
              <span className={s.title} dir="auto">{item.title}</span>
              <span className={s.sub}>{item.items.length} more</span>
            </span>
          </span>
        ) : (
          <>
            {kind !== 'card' && <span className={s.drawing}><Drawing item={item} /></span>}
            {kind === 'tags' ? <span className={s.unseen}>{item.title}</span> : kind !== 'card' && <Label item={item} />}
          </>
        )}
      </Btn>
      {!copy && noted && (
        <div
          className={s.note}
          data-open={open || undefined}
          data-side={f?.side || undefined}
          style={sheet && { '--nx': `${(sheet.x - f.ox) / f.s}px`, '--ny': `${(sheet.y - f.oy) / f.s}px`, '--nw': `${sheet.w}px`, '--nh': `${sheet.h}px`, '--nk': 1 / f.s }}
        >
          <div className={s.sheet} data-sheet="" tabIndex={open ? 0 : undefined} role={open ? 'group' : undefined} aria-label={open ? item.title || 'Note' : undefined}>
            {kind === 'tags' ? <Links links={item.links} open={open} /> : kind === 'drawer' ? <Rest items={item.items} open={open} /> : <Note note={item.note} open={open} />}
          </div>
        </div>
      )}
    </Li>
  )
}

/* ---------- the woodwork ---------- */

const Woodwork = memo(function Woodwork({ a }) {
  const { W, H, frame: f } = a
  const inX = f.stile
  const inW = W - 2 * f.stile
  const rows = Array.from({ length: a.rows }, (_, r) => f.top + r * ROW)
  return (
    <div className={s.wood} aria-hidden="true">
      <div className={s.floor} style={{ top: H - 40 }} />
      <div className={s.shadow} style={pos(-120, H - 70, W + 240, 120)} />
      <div className={s.back} style={pos(inX, f.top, inW, a.bottom - f.top)} />
      {rows.map((y) => (
        <div key={y} className={s.bay} style={pos(inX, y, inW, ROW)}>
          <div className={s.under} />
          <div className={s.riser} style={{ top: ROW - 58 - RISER, height: RISER }} />
          <div className={s.board} />
        </div>
      ))}
      {a.dividers.map((d) => <div key={`${d.x}-${d.y}`} className={s.divider} style={pos(d.x - 17, d.y, 34, d.h)} />)}
    </div>
  )
})

const Door = memo(function Door({ a }) {
  const { W, H, frame: f } = a
  return (
    <div className={s.wood} aria-hidden="true">
      <div className={s.bead} style={pos(f.stile, f.top, W - 2 * f.stile, a.bottom - f.top)} />
      <div className={s.stile} style={pos(0, f.top - 20, f.stile, H - f.top - f.base + 40)} />
      <div className={s.stile} data-right="" style={pos(W - f.stile, f.top - 20, f.stile, H - f.top - f.base + 40)} />
      {[0.12, 0.86].map((k) => <div key={k} className={s.hinge} style={pos(f.stile - 34, f.top + (a.bottom - f.top) * k, 26, 120)} />)}
      <div className={s.cornice} style={pos(-64, 0, W + 128, f.top)} />
      {a.floor > a.bottom && <div className={s.chest} style={pos(f.stile - 2, a.bottom, W - 2 * f.stile + 4, a.floor - a.bottom + 10)} />}
      <div className={s.plinth} style={pos(-40, a.floor, W + 80, f.base)} />
    </div>
  )
})

/* ---------- all of it ---------- */

export const Cabinet = memo(function Cabinet({ m, a, view, act, copy, refs = {}, beam }) {
  const Sec = copy ? 'div' : 'section'
  const Ul = copy ? 'div' : 'ul'
  const Plate = copy ? 'div' : 'h2'
  const glass = pos(a.frame.stile, a.frame.top, a.W - 2 * a.frame.stile, a.bottom - a.frame.top)
  const plate = (p, first) => {
    const Tag = first ? Plate : 'div'
    return (
      <Tag key={p.key} className={s.plate} aria-hidden={first ? undefined : true} data-extra={first ? undefined : ''} style={{ '--x': `${p.x}px`, '--y': `${p.y}px` }}>
        <span dir="auto">{p.title}</span>
      </Tag>
    )
  }
  return (
    <>
      <Woodwork a={a} />
      {m.sections.map((sec) => {
        const plates = a.plates.filter((p) => p.sec === sec.id)
        const drawer = sec.rest.length ? { id: `drawer-${sec.id}`, kind: 'drawer', title: sec.title, items: sec.rest } : null
        return (
          <Sec key={sec.id} className={s.section} aria-labelledby={copy ? undefined : `plate-${sec.id}`} data-sec={sec.id}>
            <div id={copy ? undefined : `plate-${sec.id}`}>{plate(plates[0], true)}</div>
            {plates.slice(1).map((p) => plate(p, false))}
            <Ul className={s.items}>
              {[...sec.items, ...(drawer ? [drawer] : [])].map((item) => (
                <Thing key={item.id} item={item} spot={a.spots[item.id]} view={view} act={act} copy={copy} />
              ))}
            </Ul>
          </Sec>
        )
      })}
      <div className={s.glass} style={{ ...glass, '--left': `${a.frame.stile}px` }} aria-hidden="true">
        {beam && !copy && <div className={s.dark} ref={refs.dark} style={{ width: a.W * 3, '--bw': `${Math.max(a.W * 0.2, 640)}px` }} />}
        {copy && beam && <div className={s.dusk} />}
        <div className={s.shine} ref={refs.shine}><i /><i /></div>
        <div className={s.ripple} />
      </div>
      <Door a={a} />
      {m.contact && a.lock && (
        <Sec className={s.section} data-sec="contact" aria-labelledby={copy ? undefined : 'plate-contact'}>
          <div id={copy ? undefined : 'plate-contact'}>{plate({ key: 'contact', title: m.contact.title, x: a.lock.x, y: a.lock.y - 58 }, true)}</div>
          <Ul className={s.items}>
            <Thing item={m.contact} spot={a.spots.contact} view={view} act={act} copy={copy} />
          </Ul>
        </Sec>
      )}
      {beam && !copy && <div className={s.light} ref={refs.light} aria-hidden="true" style={{ width: a.W * 3, height: a.H + 5400, '--bw': `${Math.max(a.W * 0.2, 640)}px` }} />}
    </>
  )
})
