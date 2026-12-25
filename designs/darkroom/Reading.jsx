// What lies on the bench at reading size: a print with its two sides, a bottle's label,
// the framed print, the box label or the folder. A native dialog, so Escape and the keyboard work.
import { useEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { Picture } from './Print'
import s from './darkroom.module.css'

const Link = ({ url }) =>
  url && (
    <p className={s.link}>
      <a href={url} dir="ltr">
        {plainUrl(url)}
      </a>
    </p>
  )

export const hasBack = (x) => x.parts.length + x.points.length + x.tags.length > 0

export default function Reading({ m, open, dens, read, onOpen, onClose, onDevelop }) {
  const box = useRef(null)
  const back = useRef(null)
  const [side, setSide] = useState('face')
  const [last, setLast] = useState(open)
  const shown = open || last // the old content stays while the bench fades out

  useEffect(() => {
    const el = box.current
    if (open) {
      setLast(open)
      setSide('face')
      if (!el.open) el.showModal()
      el.scrollTop = 0
    } else if (el.open) el.close()
  }, [open])

  if (!shown) return <dialog ref={box} className={s.reading} />

  const x = shown.type === 'print' ? shown.sheet : null
  const inFolder = x && m.folder.includes(x)
  const pool = x ? (inFolder ? m.folder : m.sheets.filter((q) => !m.folder.includes(q) && (dens[q.id] || 0) >= read)) : []
  const i = x ? pool.indexOf(x) : -1
  const d = x ? (inFolder ? 1 : dens[x.id] || 0) : 1
  const step = (by) => onOpen({ type: 'print', sheet: pool[(i + by + pool.length) % pool.length] })
  const turn = () => {
    setSide(side === 'face' ? 'back' : 'face')
    if (back.current) back.current.scrollTop = 0
  }

  return (
    <dialog
      ref={box}
      className={s.reading}
      aria-labelledby="dk-title"
      onClose={onClose}
      onClick={(e) => (e.target === e.currentTarget || e.target.dataset.desk !== undefined) && onClose()}
      onKeyDown={(e) => {
        if (pool.length > 1 && !e.target.closest('[data-side="back"]') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step((e.key === 'ArrowRight') === (m.dir === 'ltr') ? 1 : -1)
      }}
    >
      <div className={s.desk} data-desk="">
        {x && (
          <article key={x.id} className={s.big} data-kind={x.kind} data-wide={x.wide ? '' : undefined} style={{ '--dk-d': d }}>
            <div className={s.side} data-hidden={side !== 'face' ? '' : undefined} inert={side !== 'face'}>
              <div className={s.pic}>
                <Picture sheet={x} />
                <span className={s.dodge} />
                <h2 id="dk-title" className={s.title} style={{ '--fs': Math.min(x.size, x.kind === 'name' ? 29 : x.wide ? 8.4 : 12) }} dir="auto">
                  {x.title}
                </h2>
              </div>
              <div className={s.border}>
                <p className={s.written} dir="auto">
                  {x.kind === 'name' ? x.sub : x.pencil}
                </p>
                {(x.note || (x.kind === 'name' && x.pencil !== x.sub && x.pencil)) && (
                  <p className={s.words} dir="auto">
                    {x.note || x.pencil}
                  </p>
                )}
                {!hasBack(x) && <Link url={x.url} />}
              </div>
            </div>
            {hasBack(x) && (
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              <div className={`${s.side} ${s.back}`} data-side="back" data-hidden={side === 'face' ? '' : undefined} inert={side === 'face'} ref={back} tabIndex={0} role="region" aria-label={`Back of the print: ${x.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.ghost} src={x.pic} alt="" />
                <p className={s.written} dir="auto">
                  {x.kind === 'name' ? x.title : [x.title, x.pencil].filter(Boolean).join(', ')}
                </p>
                <Body x={x} />
              </div>
            )}
          </article>
        )}

        {shown.type === 'bottle' && (
          <article className={`${s.card} ${s.bottled}`}>
            <h2 id="dk-title" dir="auto">
              {shown.bottle.name}
            </h2>
            {shown.bottle.keywords.length > 0 && (
              <ul>
                {shown.bottle.keywords.map((k, n) => (
                  <li key={n} dir="auto">
                    {k}
                  </li>
                ))}
              </ul>
            )}
          </article>
        )}

        {shown.type === 'frame' && (
          <article className={`${s.card} ${s.framed}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.frame} alt="" />
            <h2 id="dk-title">Education</h2>
            {m.schools.map((e, n) => (
              <div key={n}>
                <h3 dir="auto">{e.title}</h3>
                <p dir="auto">{[e.sub, e.when].filter(Boolean).join(', ')}</p>
                <Link url={e.url} />
              </div>
            ))}
          </article>
        )}

        {shown.type === 'contact' && (
          <article className={s.card}>
            <h2 id="dk-title">Contact</h2>
            <ul className={s.rows}>
              {m.contact.map((c, n) => (
                <li key={n}>
                  <a href={c.href}>
                    <b>{c.name}</b> <span dir="ltr">{c.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        )}

        {shown.type === 'folder' && (
          <article className={s.card}>
            <h2 id="dk-title">In the folder</h2>
            <ul className={s.rows}>
              {m.folder.map((q) => (
                <li key={q.id}>
                  <button type="button" onClick={() => onOpen({ type: 'print', sheet: q })}>
                    <b dir="auto">{q.title}</b> <span dir="auto">{q.pencil}</span>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        )}

        <div className={s.acts}>
          {x && hasBack(x) && (
            <button type="button" className={s.main} onClick={turn}>
              {side === 'face' ? 'Turn it over' : 'Back to the picture'}
            </button>
          )}
          {x && d < 0.995 && (
            <button type="button" onClick={(e) => onDevelop(x, e.detail === 0)}>
              Develop it further
            </button>
          )}
          {pool.length > 1 && (
            <>
              <button type="button" onClick={() => step(-1)}>
                Previous
              </button>
              <button type="button" onClick={() => step(1)}>
                Next
              </button>
            </>
          )}
          {inFolder && (
            <button type="button" onClick={() => onOpen({ type: 'folder' })}>
              All in the folder
            </button>
          )}
          <button type="button" onClick={onClose}>
            {shown.type === 'print' && !inFolder ? 'Hang it back up' : 'Put it back'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function Body({ x, links }) {
  return (
    <>
      {x.parts.map((p, n) => (
        <div key={n}>
          {p.head && <h3>{p.head}</h3>}
          {p.paras.map((t, k) => (
            <p key={k} dir="auto">
              {t}
            </p>
          ))}
        </div>
      ))}
      {x.points.length > 0 && (
        <ul>
          {x.points.map((t, n) => (
            <li key={n} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {x.tags.length > 0 && (
        <p className={s.tags} dir="auto">
          {x.tags.join(', ')}
        </p>
      )}
      {x.url && (
        <p className={s.link}>
          <a href={x.url} dir="ltr" {...links}>
            {plainUrl(x.url)}
          </a>
        </p>
      )}
    </>
  )
}
