// The words of every room, page and slip. The open room and the plain list for visitors without scripts share them.
import { plainUrl } from '../../lib/format'
import r from './room.module.css'

const Paras = ({ text }) =>
  text.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

const Out = ({ url, children }) =>
  url ? (
    <a href={url} className={r.out}>
      {children || plainUrl(url)}
    </a>
  ) : (
    children || null
  )

function Cases({ groups }) {
  let n = 0
  return groups.map((g, i) => (
    <section key={i} className={r.shelf}>
      {g.keywords.length > 0 && <h3 dir="auto">{g.name}</h3>}
      <ul>
        {(g.keywords.length ? g.keywords : [g.name]).map((k, j) => (
          <li key={j}>
            <span className={r.case} data-kind={n++ % 5}>
              <span className={r.label} dir="auto">
                {k}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  ))
}

export function RoomText({ room, headingId, Heading = 'h2', headRef, doors }) {
  const { url } = room
  return (
    <>
      <div className={r.title}>
        <span className={room.no ? r.no : `${r.no} ${r.word}`}>
          <span className={r.sr}>Room </span>
          {room.no || 'Luggage'}
        </span>
        <div>
          <Heading id={headingId} ref={headRef} tabIndex={headRef ? -1 : undefined} dir="auto">
            {room.title}
          </Heading>
          {(room.sub || room.when) && (
            <p className={r.sub}>
              {room.sub && (
                <bdi>
                  <Out url={room.kind === 'project' ? '' : url}>{room.sub}</Out>
                </bdi>
              )}
              {room.sub && room.when && <span className={r.dot}>·</span>}
              {room.when && <span className={r.when} dir="ltr">{room.when}</span>}
            </p>
          )}
        </div>
      </div>
      {room.kind === 'luggage' && <Cases groups={room.groups} />}
      {room.list?.length > 0 && (
        <ul className={r.schools}>
          {room.list.map((e, i) => (
            <li key={i}>
              <h3 dir="auto">{e.title}</h3>
              {(e.sub || e.when || e.url) && (
                <p className={r.sub}>
                  {(e.sub || e.url) && (
                    <bdi>
                      <Out url={e.url}>{e.sub}</Out>
                    </bdi>
                  )}
                  {(e.sub || e.url) && e.when && <span className={r.dot}>·</span>}
                  {e.when && <span className={r.when} dir="ltr">{e.when}</span>}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {room.text.length > 0 && (
        <div className={r.lead}>
          <Paras text={room.text} />
        </div>
      )}
      {room.points.length > 0 && (
        <ul className={r.points}>
          {room.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {room.tags.length > 0 && (
        <ul className={r.tags} aria-label="Keywords">
          {room.tags.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {url && (!room.sub || room.kind === 'project') && (
        <p className={r.link}>
          <Out url={url} />
        </p>
      )}
      {doors}
    </>
  )
}

export function RegisterText({ m, headingId, headRef }) {
  return (
    <>
      <h2 id={headingId} ref={headRef} tabIndex={headRef ? -1 : undefined} className={m.plain ? `${r.sign} ${r.printed}` : r.sign} dir="auto">
        {m.name}
      </h2>
      {m.under && (
        <p className={r.under} dir="auto">
          {m.under}
        </p>
      )}
      {m.about.map((p, i) => (
        <section key={i} className={p.head ? r.entry : `${r.entry} ${r.first}`}>
          {p.head && <h3>{p.head}</h3>}
          <div>
            <Paras text={p.text} />
          </div>
        </section>
      ))}
    </>
  )
}

export function SlipText({ m, headingId, headRef }) {
  return (
    <>
      <h2 id={headingId} ref={headRef} tabIndex={headRef ? -1 : undefined} className={r.slipHead}>
        Message slip
      </h2>
      <p className={r.to}>
        <span>For</span> <bdi>{m.name}</bdi>
      </p>
      <dl className={r.ways}>
        {m.contact.map((c, i) => (
          <div key={i}>
            <dt>{c.name}</dt>
            <dd>
              <a href={c.href}>
                <bdi>{c.text}</bdi>
              </a>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
