// One opening of the folder: the mounted specimen, the notes facing it, and the pencil lines between them.
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { grow } from './grow'
import { Art, Tags, Touch } from './Plant'
import s from './herbarium.module.css'

// the sheet as it is drawn during the build, before a browser can say how large it is
const DRAFT = { W: 560, H: 740, label: { x: 262, y: 560, w: 276, h: 160 }, stamp: { x: 24, y: 24, w: 88, h: 88 } }

// The collection stamp: the person's name round the edge, the number of the sheet inside.
// Letters that join or stack cannot be set round a ring; those stamps carry only the number.
function Stamp({ sheet, name, innerRef }) {
  const ring = name.length <= 30 && /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\s.,'’-]+$/u.test(name)
  const id = `ring-${sheet.key}`
  const arc = Math.min(198, name.length * 13.5) // the ring is 223 round: the dot needs its place
  return (
    <svg ref={innerRef} className={s.stamp} viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="47" />
      <circle r={ring ? 30 : 42} />
      {ring && (
        <>
          <path id={id} d="M0 35.500A35.500 35.500 0 1 1 .01 35.500" fill="none" stroke="none" />
          <text className={s.ring} textLength={arc} lengthAdjust="spacingAndGlyphs">
            <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
              {name.toUpperCase()}
            </textPath>
          </text>
          <circle className={s.star} cy="38.500" r="2" />
        </>
      )}
      <text className={s.sheetNo} y="-9">
        sheet
      </text>
      <text className={s.no} y="14">
        {sheet.no}
      </text>
    </svg>
  )
}

function Note({ part, sheet, open, looking, refs, onLook, onTurn, first }) {
  return (
    <li ref={(el) => (el ? refs.current.set(part.id, el) : refs.current.delete(part.id))} className={s.note} data-open={open ? '' : undefined} data-looking={looking ? '' : undefined} onPointerEnter={(e) => open && e.pointerType === 'mouse' && onLook(part.id)}>
      {!part.plain && (
        <span className={s.head} data-head="">
          {part.head}
        </span>
      )}
      <span id={`${sheet.key}-${part.id}`} className={s.words} data-head={part.plain ? '' : undefined}>
        {part.to ? (
          <>
            {part.text} has a sheet of its own.{' '}
            <a href={`#${part.to}`} onClick={(e) => onTurn(e, part.to)}>
              Turn to it
            </a>
          </>
        ) : part.title ? (
          <>
            <b>{part.title}</b>
            {part.text !== part.title && <span>{part.text.slice(part.text.startsWith(part.title) ? part.title.length + 2 : 0)}</span>}
          </>
        ) : (
          <bdi>{part.text}</bdi>
        )}
      </span>
    </li>
  )
}

export function Sheet({ sheet, name, live, growing, flip, touch, opened, all, looking, onLook, onAll, onTurn, next }) {
  const spread = useRef(null)
  const plot = useRef(null)
  const label = useRef(null)
  const stamp = useRef(null)
  const refs = useRef(new Map())
  const [box, setBox] = useState(DRAFT)
  const [lines, setLines] = useState({ w: 0, h: 0, list: [] })

  const isOpen = useCallback((id) => all || !live || opened.has(id), [all, live, opened])

  // the drawing is fitted to the sheet it lies on, clear of the label and the stamp
  useLayoutEffect(() => {
    const el = plot.current
    const fit = () => {
      const p = el.getBoundingClientRect()
      if (p.width < 50) return
      const rel = (node) => {
        const r = node?.getBoundingClientRect()
        return r && r.width ? { x: Math.round(r.left - p.left), y: Math.round(r.top - p.top), w: Math.round(r.width), h: Math.round(r.height) } : null
      }
      const now = { W: Math.round(p.width), H: Math.round(p.height), label: rel(label.current), stamp: rel(stamp.current) }
      setBox((old) => (JSON.stringify(old) === JSON.stringify(now) ? old : now))
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    if (label.current) watch.observe(label.current)
    return () => watch.disconnect()
  }, [live])

  const art = useMemo(() => grow(sheet, { ...box, flip }), [sheet, box, flip])

  // a hairline from the tip of every open part to its note
  useLayoutEffect(() => {
    if (!live) return
    const el = spread.current
    const measure = () => {
      const o = el.getBoundingClientRect()
      const p = plot.current.getBoundingClientRect()
      const list = []
      for (const part of art.parts) {
        const li = refs.current.get(part.id)
        if (!li || !(all ? looking === part.id : opened.has(part.id))) continue
        const n = li.getBoundingClientRect()
        const h = li.querySelector('[data-head]').getBoundingClientRect()
        const x = p.left - o.left + (art.flip ? art.W - part.tip.x : part.tip.x)
        const y = p.top - o.top + part.tip.y
        const ny = h.top - o.top + Math.min(h.height / 2, 13)
        const nx = art.flip ? n.right - o.left + 7 : n.left - o.left - 7
        const out = art.flip ? 1 : -1
        const below = n.top > p.bottom - 4
        // side by side the line crosses the gutter; one above the other it runs down the margin
        const edge = nx + out * 9
        const d = below ? `M${x} ${y}L${edge} ${p.bottom - o.top - 12}V${ny - 6}Q${edge} ${ny} ${nx} ${ny}` : `M${x} ${y}L${nx + out * 22} ${ny}H${nx}`
        list.push({ id: part.id, d, x, y })
      }
      setLines({ w: o.width, h: o.height, list })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    refs.current.forEach((li) => watch.observe(li))
    return () => watch.disconnect()
  }, [art, live, opened, all, looking])

  // on a small screen the note is on the sheet below: bring it into view
  const look = useCallback(
    (id, press) => {
      onLook(id)
      const li = refs.current.get(id)
      if (!press || !li) return
      const r = li.getBoundingClientRect()
      if (r.bottom > window.innerHeight - 76) {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollBy({ top: r.bottom - window.innerHeight + 92, behavior: calm ? 'auto' : 'smooth' })
      }
    },
    [onLook]
  )

  const Title = sheet.type === 'sprig' ? 'h1' : 'h2'
  const pencil = sheet.type === 'reserved'
  const kinds = sheet.parts.some((p) => p.kind === 'leaf') ? 'leaf' : sheet.parts.some((p) => p.kind === 'flower') ? 'flower' : 'root'
  const some = all || sheet.parts.some((p) => opened.has(p.id))
  const note = (p) => <Note key={p.id} part={p} sheet={sheet} open={isOpen(p.id)} looking={looking === p.id} refs={refs} onLook={onLook} onTurn={onTurn} />

  return (
    <section ref={spread} id={sheet.key} className={s.spread} data-type={sheet.type} tabIndex={-1} aria-label={`${sheet.tab}: ${sheet.full}`}>
      <div className={s.plate}>
        <div ref={plot} className={s.plot}>
          <Art art={art} id={sheet.key} isOpen={isOpen} growing={growing} pencil={pencil} />
          <Tags art={art} />
          {live && !pencil && <Touch art={art} sheet={sheet} isOpen={isOpen} onLook={look} touch={touch} />}
        </div>
        <Stamp sheet={sheet} name={name} innerRef={stamp} />
        <div className={s.foot}>
          {!pencil && (
            <button type="button" className={s.all} onClick={onAll} aria-pressed={all}>
              {all ? 'fold all' : 'open all'}
            </button>
          )}
          <div ref={label} className={s.label}>
            <Title className={s.title}>{sheet.title}</Title>
            {sheet.fields.length > 0 && (
              <dl>
                {sheet.fields.map(([k, v]) => (
                  <div key={k + v} data-bare={k ? undefined : ''}>
                    <dt>{k ? <bdi>{k}</bdi> : <span className={s.sr}>Note</span>}</dt>
                    <dd>
                      <bdi>{v}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {sheet.remark && (
              <div className={s.remark}>
                <p>
                  <bdi>{pencil ? 'Not yet collected' : 'Collector’s remarks'}</bdi>
                </p>
                <p>{sheet.remark}</p>
              </div>
            )}
            {pencil && !sheet.remark && <p className={s.blank}>
                <bdi>This sheet is kept for the next specimen.</bdi>
              </p>}
          </div>
        </div>
      </div>

      <div className={s.facing}>
        {pencil ? (
          <div className={s.slip}>
            <h3 className={s.caption}>{sheet.caption}</h3>
            <p>Write to {name}:</p>
            <dl>
              {sheet.contact.map((c, i) => (
                <div key={i}>
                  <dt>{c.name}</dt>
                  <dd>
                    <a href={c.href}>{c.text}</a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <>
            {sheet.typed?.length > 0 && (
              <div className={s.typed}>
                {sheet.typed.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
              </div>
            )}
            {sheet.caption && (
              <h3 className={s.caption}>
                <bdi>{sheet.caption}</bdi>
              </h3>
            )}
            <p className={s.hint} data-gone={some ? '' : undefined} aria-hidden="true">
              <bdi>
                {touch ? 'Touch' : 'Look closely at'} a {kinds}: its note is written {touch ? 'on this sheet' : 'here'}.
              </bdi>
            </p>
            {sheet.type === 'leaves' ? (
              <div className={s.rows}>
                {sheet.rows.map((g, r) => (
                  <div key={r}>
                    {g.name && <h4>{g.name}</h4>}
                    <ul>{sheet.parts.filter((p) => p.row === r).map(note)}</ul>
                  </div>
                ))}
              </div>
            ) : (
              <ul className={s.notes}>{sheet.parts.map(note)}</ul>
            )}
            {sheet.further.length > 0 && (
              <div className={s.further}>
                <h4>Further notes</h4>
                <ul>
                  {sheet.further.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {sheet.links.length > 0 && (
              <p className={s.links}>
                {sheet.links.map((l, i) => (
                  <a key={i} href={l.href} aria-label={`${l.name}: ${plainUrl(l.href)}`}>
                    {plainUrl(l.href)}
                  </a>
                ))}
              </p>
            )}
          </>
        )}
        {next && (
          <a className={s.next} href={`#${next.key}`} onClick={(e) => onTurn(e, next.key, true)}>
            <span>
              <i>{next.section === sheet.section ? 'Next sheet' : next.tab}</i> {next.type === 'reserved' ? next.caption : next.title === next.tab ? '' : next.full}
            </span>
            <svg viewBox="0 0 20 12" aria-hidden="true">
              <path d="M1 6H18M13 1.500 18 6l-5 4.500" />
            </svg>
          </a>
        )}
      </div>

      {live && (
        <svg className={s.lines} viewBox={`0 0 ${lines.w || 1} ${lines.h || 1}`} aria-hidden="true">
          {lines.list.map((l) => (
            <g key={l.id} data-looking={looking === l.id ? '' : undefined}>
              <path d={l.d} pathLength="1" />
              <circle cx={l.x} cy={l.y} r="2" />
            </g>
          ))}
        </svg>
      )}
    </section>
  )
}
