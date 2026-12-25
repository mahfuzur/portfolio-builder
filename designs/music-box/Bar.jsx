// One bar of the band: its holes, and the words printed beside them.
import { memo, useRef } from 'react'
import { dots, lineY, radius } from './layout'
import s from './band.module.css'

function Blocks({ blocks }) {
  const out = []
  for (const [i, b] of blocks.entries()) {
    if (b.kind === 'link') {
      if (i === 0 || blocks[i - 1].kind !== 'link')
        out.push(
          <ul key={i} className={s.links}>
            {blocks.slice(i).map((l, n) => (
              <li key={n}>
                <a href={l.href}>
                  <span dir="auto">{l.label}</span> <b dir="auto">{l.text}</b>
                </a>
              </li>
            ))}
          </ul>,
        )
    } else out.push(
      <p key={i} dir="auto" className={b.kind === 'li' ? s.point : b.kind === 'keys' ? s.keys : undefined}>
        {b.text}
      </p>,
    )
  }
  return out
}

const Linked = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)

function Earlier({ list, what, years }) {
  const box = useRef(null)
  return (
    <>
      <p className={s.many}>
        <bdi>{`${list.length} earlier ${what}${years ? `, ${years}` : ''}.`}</bdi>
      </p>
      <button type="button" className={s.open} onClick={() => box.current.showModal()}>
        Read the list
      </button>
      <dialog ref={box} className={s.sheet} aria-label={`Earlier ${what}`} onClick={(e) => e.target === box.current && box.current.close()}>
        <div>
          <button type="button" className={s.shut} onClick={() => box.current.close()}>
            Close
          </button>
          <ul>
            {list.map((x, i) => (
              <li key={i}>
                <h3 dir="auto">
                  <Linked href={x.url}>{x.title}</Linked>
                </h3>
                {(x.sub || x.years) && (
                  <p className={s.sub} dir="auto">
                    {x.sub && <Linked href={x.subUrl}>{x.sub}</Linked>}
                    {x.sub && x.years && ', '}
                    <bdi dir="ltr">{x.years}</bdi>
                  </p>
                )}
                <Blocks blocks={x.blocks || []} />
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}

export default memo(function Bar({ bar, place, g, rtl, facts }) {
  const r = radius(g)
  const w = Math.round(place.width)
  const at = place.holes.map((h) => [rtl ? h.x : w - h.x, lineY(g, h.pitch)])
  const stair = bar.kind === 'stair'
  const span = (list) => {
    const seen = list.map((x) => x.years).filter(Boolean).flatMap((y) => y.match(/\d{4}/g) || []).sort()
    return seen.length ? (seen[0] === seen[seen.length - 1] ? seen[0] : `${seen[0]}–${seen[seen.length - 1]}`) : ''
  }
  // the title of a flight of skills stands over the low steps
  const free = stair && !g.phone ? Math.max(1, place.holes.filter((h) => lineY(g, h.pitch) > g.m + 84).length) : 0
  const long = bar.title.length > 90 ? 2 : bar.title.length > 34 ? 1 : 0
  const goes = bar.turn > 0 && !stair
  // the drawing is cut to the holes, so that with scripts off it can stand beside the text
  const from = Math.max(0, Math.min(...at.map((q) => q[0]), w) - 14)
  const to = Math.min(w, Math.max(...at.map((q) => q[0]), 0) + 14)
  return (
    <li id={bar.key} className={s.bar} data-kind={bar.kind || 'note'} data-part={bar.part} data-k={place.k} style={{ insetInlineEnd: place.u, width: w }}>
      {at.length > 0 && (
        <svg className={s.holes} style={{ left: from }} width={to - from} height={g.H} viewBox={`${from} 0 ${to - from} ${g.H}`} aria-hidden="true">
          <path d={dots(at, r + 0.6, 0.6, 0.9)} className={s.lip} />
          <path d={dots(at, r)} className={s.hole} />
          <path d={dots(at, Math.round(r * 6.2) / 10, r * 0.2, r * 0.26)} className={s.deep} />
        </svg>
      )}
      <article data-text className={bar.kind === 'label' ? `${s.text} ${s.label}` : s.text} data-long={long || undefined} style={{ width: place.text }}>
        <div className={s.top} style={free ? { width: Math.max(200, free * g.step - 10) } : undefined}>
          {bar.kicker && (
            <p className={s.kicker}>
              <bdi>{bar.kicker}</bdi>
            </p>
          )}
          <h2 dir="auto">
            <Linked href={goes ? '' : bar.url}>{bar.title}</Linked>
            {bar.turn > 0 && <small> {stair ? 'more' : 'continued'}</small>}
          </h2>
          {bar.sub && !goes && (
            <p className={s.sub} dir="auto">
              <Linked href={bar.subUrl}>{bar.sub}</Linked>
            </p>
          )}
          {bar.years && !goes && <p className={s.years}>
              <bdi dir="ltr">{bar.years}</bdi>
            </p>}
        </div>
        {stair && (
          <ul className={s.steps}>
            {bar.steps.map((step, i) => (
              <li key={i} dir="auto" style={g.phone ? undefined : { insetInlineEnd: i * g.step, width: g.step, top: lineY(g, place.holes[i].pitch) + r + 3 }}>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        )}
        {bar.earlier ? <Earlier list={bar.earlier} what={bar.what} years={span(bar.earlier)} /> : <Blocks blocks={bar.blocks} />}
        {facts && <p className={s.facts}>
            <bdi>{facts}</bdi>
          </p>}
      </article>
    </li>
  )
})
