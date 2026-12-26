// What is printed on a sheet, and the reverse of it that carries the rest.
import { useLayoutEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import s from './origami.module.css'

const pct = (v) => `${v * 10}%`

// how many lines of plain text a region holds on a phone, less the ones a name and a date take
const room = ({ box, lines }) => Math.max(1, Math.floor((box.h * 35.8) / 20.6) - 2 * (lines.length - 1))

function Part({ part, id, more, extra, children }) {
  const { box } = part
  const kinds = [part.row && s.row, part.diamond && s.diamond, part.low && s.low, part.end && s.end, part.middle && s.middle, part.floor && s.floor, part.top && s.upper]
  return (
    <div
      data-region
      data-id={id}
      data-min="15"
      data-big={part.big}
      data-more={id ? (more ? 'yes' : 'no') : undefined}
      data-extra={extra ? 'yes' : undefined}
      className={[s.region, ...kinds].filter(Boolean).join(' ')}
      style={{ insetInlineStart: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h), '--lines': room(part) }}
    >
      {children}
    </div>
  )
}

function Line({ kind, text, head }) {
  if (kind === 'list')
    return (
      <ul className={s.list}>
        {text.map((k, i) => (
          <li key={i} data-trim dir="auto">{k}</li>
        ))}
      </ul>
    )
  const Tag = kind === 'name' ? head : 'p'
  return <Tag className={s[kind]} data-trim dir="auto">{text}</Tag>
}

// One thing the sheet says. When its reverse holds more, its regions turn the sheet over.
export function Entry({ entry, more, onTurn, head }) {
  return entry.parts.map((part, i) => {
    const lines = part.lines.filter((l) => l[1]?.length).map(([kind, text], k) => <Line key={k} kind={kind} text={text} head={head} />)
    return (
      <Part part={part} id={entry.back ? entry.id : undefined} more={more && i === entry.parts.length - 1} extra={entry.more} key={i}>
        {part.diamond && (
          <>
            <i className={s.slopeA} aria-hidden="true" />
            <i className={s.slopeB} aria-hidden="true" />
          </>
        )}
        {entry.href ? <a className={s.link} href={entry.href}>{lines}</a> : <div data-body className={s.body}>{lines}</div>}
        {more && (
          <button type="button" className={s.turn} data-off data-entry={entry.id} tabIndex={i ? -1 : 0} aria-hidden={i > 0} onClick={onTurn} aria-label={`Turn the sheet over: ${entry.back.title}`} />
        )}
      </Part>
    )
  })
}

export function Back({ back, head: Head }) {
  return (
    <>
      <Head className={s.backTitle} dir="auto">{back.title}</Head>
      {back.sub && <p className={s.backSub} dir="auto">{back.sub}</p>}
      {back.text?.map((t, i) => <p key={i} dir="auto">{t}</p>)}
      {back.points?.length > 0 && (
        <ul className={s.points}>
          {back.points.map((t, i) => <li key={i} dir="auto">{t}</li>)}
        </ul>
      )}
      {back.tags?.length > 0 && <p className={s.tags} dir="auto">{back.tags.join(' · ')}</p>}
      {back.url && <p><a className={s.out} href={back.url}>{plainUrl(back.url)}</a></p>}
    </>
  )
}

// The coloured face, once the sheet is turned over. The writing shrinks to 15px, then scrolls.
export function Reverse({ back, onBack, head }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    let size = parseFloat(getComputedStyle(el).fontSize)
    while (el.scrollHeight > el.clientHeight + 1 && size > 15) el.style.fontSize = `${(size = Math.max(15, size - 0.5))}px`
    if (el.scrollHeight > el.clientHeight + 1) el.dataset.long = 'yes'
  }, [back])
  const press = (ev) => {
    if (!ev.target.closest('a') && !String(window.getSelection())) onBack()
  }
  return (
    <div className={s.reverse} role="group" aria-label={`Reverse of the sheet: ${back.title}`} onClick={press}>
      <div ref={ref} className={s.scroll} data-scroll tabIndex={0}>
        <Back back={back} head={head} />
      </div>
    </div>
  )
}

// Everything the sheets carry, as plain text under each of them. Only for a page without scripts.
export function Overleaf({ entries, head }) {
  return (
    <div className={s.overleaf}>
      {entries.map((e) => (
        <section key={e.id}>
          {e.back ? <Back back={e.back} head={head} /> : e.href ? <p>{e.parts[0].lines[0][1]}: <a className={s.out} href={e.href}>{e.parts[0].lines[1][1]}</a></p> : <p>{e.parts[0].lines[0][1]}</p>}
        </section>
      ))}
    </div>
  )
}

export function Creases({ model, ink }) {
  return (
    <svg className={s.creases} viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke={ink} strokeOpacity="0.3">
      {model.creases.map((c, i) => (
        <path key={i} d={`M${(c.p[0] * 100).toFixed(2)} ${(c.p[1] * 100).toFixed(2)}L${(c.q[0] * 100).toFixed(2)} ${(c.q[1] * 100).toFixed(2)}`} strokeDasharray={c.valley ? '6 4' : '9 3 1.5 3'} vectorEffect="non-scaling-stroke" strokeWidth="0.9" />
      ))}
    </svg>
  )
}
