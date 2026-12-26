// What a shape says. Every face is always in the page; the one that is level is the one that is shown.
import { memo } from 'react'
import { plainUrl } from '../../lib/format'
import { dirOf } from './content'
import s from './bauhaus.module.css'

const Text = ({ b, full }) => (
  <>
    {b.text}
    {b.rest && (
      <>
        {!full && b.text && <span aria-hidden="true">…</span>}
        <span className={full ? undefined : s.rest}> {b.rest}</span>
      </>
    )}
  </>
)

function Face({ f, full, as: Head }) {
  const paras = f.blocks.filter((b) => b.kind === 'p')
  const points = f.blocks.filter((b) => b.kind === 'li')
  const quiet = (b) => (!full && !b.text ? s.rest : undefined)
  return (
    <>
      <Head dir={dirOf(f.head)}>{f.head}</Head>
      {f.sub && (
        <p className={s.sub} dir={dirOf(f.sub)}>
          {f.sub}
        </p>
      )}
      {f.link && (
        <p className={s.address}>
          <a href={f.link}>{f.address}</a>
        </p>
      )}
      {paras.map((b, i) => (
        <p key={i} className={quiet(b)} dir={dirOf(b.text || b.rest)}>
          <Text b={b} full={full} />
        </p>
      ))}
      {points.length > 0 && (
        <ul className={`${s.points} ${!full && points.every((b) => !b.text) ? s.rest : ''}`}>
          {points.map((b, i) => (
            <li key={i} className={quiet(b)} dir={dirOf(b.text || b.rest)}>
              <Text b={b} full={full} />
            </li>
          ))}
        </ul>
      )}
      {f.tags.length > 0 && (
        <p className={s.tags} dir={dirOf(f.tags[0])}>
          {f.tags.join(', ')}
        </p>
      )}
      {f.list.length > 0 && (
        <ul className={f.plain ? s.plain : s.list}>
          {f.list.map((l, i) => (
            <li key={i} dir={dirOf(l.title)}>
              {l.href ? <a href={l.href}>{l.title}</a> : <span>{l.title}</span>}
              {l.sub && <small>{l.sub}</small>}
              {l.text && <span className={full ? s.note : s.rest}>{l.text}</span>}
            </li>
          ))}
        </ul>
      )}
      {f.href && (
        <p className={s.address}>
          <a href={f.href}>{plainUrl(f.href)}</a>
        </p>
      )}
    </>
  )
}

function Panel({ shape, face, full, spot, panelRef, on }) {
  const n = shape.faces.length
  const open = face !== null
  return (
    <section ref={open ? panelRef : undefined} id={`bh-panel-${shape.id}`} className={s.panel} style={open ? (spot ? { left: spot.x, top: spot.y } : { visibility: 'hidden' }) : undefined} data-open={open ? '' : undefined} aria-label={shape.name}>
      {shape.section && <h2 className={s.section}>{shape.section}</h2>}
      {shape.faces.map((f, i) => (
        <article key={i} data-on={i === face ? '' : undefined} onFocus={() => i !== face && on.point(shape.id, i)}>
          {/* the first circle has no section heading over it, so its faces stand right under the name */}
          <Face f={f} full={full && i === face} as={shape.id === 'about' ? 'h2' : 'h3'} />
        </article>
      ))}
      {open && (n > 1 || shape.faces[face].more) && (
        <div className={s.foot}>
          {n > 1 && (
            <button type="button" onClick={() => on.step(shape.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 14a8 8 0 1 1 3.2 5.2" />
                <path d="M1 10.5l3 4 4-3" />
              </svg>
              turn it
            </button>
          )}
          {shape.faces[face].more && (
            <button type="button" aria-expanded={full} onClick={on.more}>
              {full ? 'less' : 'read on'}
            </button>
          )}
          {n > 1 && (
            <span>
              {face + 1} of {n}
            </span>
          )}
        </div>
      )}
    </section>
  )
}

export default memo(Panel)
