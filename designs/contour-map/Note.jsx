import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import { isRtl } from './story'
import s from './map.module.css'

const way = (text) => (isRtl(text) ? 'rtl' : undefined)

// the signs of the map, as they stand on the sheet and at the head of a note
export function Sign({ kind, turn = 0, seen = true }) {
  return (
    <svg className={s.sign} viewBox="-14 -14 28 28" aria-hidden="true" focusable="false">
      {kind === 'summit' && (
        <>
          <circle r="11.5" cy=".6" className={s.under} />
          <path d="M0-8.5 8.6 6.6H-8.6Z" className={seen ? s.solid : s.hollow} />
          {!seen && <circle cy="1.9" r="1.5" className={s.solid} />}
        </>
      )}
      {kind === 'hut' && <path d="M-6.2-6.2H6.2V6.2H-6.2Z" className={seen ? s.solid : s.hollow} />}
      {kind === 'pass' && (
        <g transform={`rotate(${((turn * 180) / Math.PI).toFixed(1)})`}>
          <circle r="11" className={s.under} />
          <path d="M-7.5-8.5C-3.4-4-3.4 4-7.5 8.5M7.5-8.5C3.4-4 3.4 4 7.5 8.5" className={s.stroke} />
        </g>
      )}
      {kind === 'tarn' && <path d="M-9-3.5q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0M-9 3.5q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0" className={`${s.stroke} ${s.blue}`} />}
      {kind === 'common' && <circle r="3.6" className={seen ? s.solid : s.hollow} />}
      {kind === 'view' && <circle r="12" className={s.under} />}
      {kind === 'view' && <path d="M-10.5 5H-5M10.5 5H5M-8.6-3.6-3.9-.4M8.6-3.6 3.9-.4M-3.6-9.2-1.8-3.4M3.6-9.2 1.8-3.4M-2.4 5a2.4 2.4 0 0 1 4.8 0" className={`${s.stroke} ${s.blue}`} />}
    </svg>
  )
}

export function Contact({ list }) {
  const mail = list.find((c) => c[0] === 'email')
  const rest = list.filter((c) => c !== mail)
  if (!list.length) return null
  return (
    <p className={s.contact}>
      <span>{mail ? 'Corrections to this sheet may be sent to ' : 'Corrections to this sheet may be sent by way of '}</span>
      {mail && <a href={mail[2]}>{mail[1]}</a>}
      {rest.map(([, text, href], i) => (
        <a key={i} href={href}>
          {text}
        </a>
      ))}
    </p>
  )
}

// everything one stop has to say, without its heading. On the plain page the summits of one
// mountain follow each other, so what is true of the whole mountain is said once.
export function Body({ stop, contact, plain }) {
  const lettered = stop.letters?.length > 0 && (stop.kind === 'pass' || stop.j === 0)
  return (
    <>
      {stop.facts.length > 0 && (
        <p className={s.facts} dir={way(stop.facts[0])}>
          {stop.facts.map((t, i) => (
            <Fragment key={i}>
              {i > 0 && ', '}
              <bdi>{i ? t : t.replace(/^(off|on|in) /, (w) => w[0].toUpperCase() + w.slice(1))}</bdi>
            </Fragment>
          ))}
        </p>
      )}
      {stop.lead && (
        <p className={s.lead} dir={way(stop.lead)}>
          {stop.lead}
        </p>
      )}
      {stop.sides && (
        <dl className={s.sides}>
          {stop.sides.map(([name, text], i) => (
            <div key={i}>
              <dt dir={way(name)}>{name}</dt>
              {text && <dd dir={way(text)}>{text}</dd>}
            </div>
          ))}
        </dl>
      )}
      {!(plain && stop.j > 0) && stop.text.map((t, i) => (
        <p key={i} dir={way(t)}>
          {t}
        </p>
      ))}
      {stop.parts?.map(([head, list], i) => (
        <div key={i} className={s.part}>
          {head && <h4>{head}</h4>}
          {list.map((t, n) => (
            <p key={n} dir={way(t)}>
              {t}
            </p>
          ))}
        </div>
      ))}
      {stop.side && (
        <div className={s.part}>
          <h4>On the side</h4>
          <p dir={way(stop.side.name)}>
            {stop.side.url ? <a href={stop.side.url}>{stop.side.name}</a> : <b>{stop.side.name}</b>}
            {stop.side.description && `: ${stop.side.description}`}
          </p>
        </div>
      )}
      {stop.groups && (
        <dl className={s.groups}>
          {stop.groups.map(([name, text], i) => (
            <div key={i}>
              <dt dir={way(name)}>{name}</dt>
              {text && <dd dir={way(text)}>{text}</dd>}
            </div>
          ))}
        </dl>
      )}
      {stop.list?.length > 0 && (
        <>
          {stop.listTitle && <h4>{stop.listTitle}</h4>}
          <ul className={s.list}>
            {stop.list.map((t, i) => (
              <li key={i} dir={way(t)}>
                {t}
              </li>
            ))}
          </ul>
        </>
      )}
      {lettered && (
        <p className={s.small} dir={way(stop.letters[0])}>
          <b>{stop.lettersTitle || 'Lettered on this slope'}:</b> {stop.letters.join(', ')}
        </p>
      )}
      {stop.tags?.length > 0 && (
        <p className={s.small} dir={way(stop.tags[0])}>
          {stop.tags.join(', ')}
        </p>
      )}
      {stop.url && (
        <p className={s.small}>
          <a href={stop.url}>{plainUrl(stop.url)}</a>
        </p>
      )}
      {contact && <Contact list={contact} />}
    </>
  )
}
