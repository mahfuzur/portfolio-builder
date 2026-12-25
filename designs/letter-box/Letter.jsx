// What is inside an envelope: a letter, the printed circular, or the face of the reply envelope.
import { plainUrl } from '../../lib/format'
import { Stamp } from './Pieces'
import s from './letterbox.module.css'

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

export function Letter({ row, name }) {
  const { letter: l } = row
  const last = l.sheets.length - 1
  return l.sheets.map((body, n) => (
    <div key={n} className={s.sheet} data-sheet={n} data-kind={row.kind}>
      {n === 0 ? (
        <header className={s.place} data-short={l.title || l.when ? undefined : ''}>
          <h2 dir="auto">{l.url && !l.seen ? <Out href={l.url}>{l.place}</Out> : l.place}</h2>
          {l.title && <p dir="auto">{l.title}</p>}
          {l.when && <p dir="ltr">{l.when}</p>}
        </header>
      ) : (
        <p className={s.folio}>Sheet {n + 1}</p>
      )}
      {n === 0 && <p className={s.dear} dir="ltr">Dear reader,</p>}
      {n === 0 && l.lead && (
        <p className={s.lead} dir="auto">
          {l.lead}
        </p>
      )}
      {body.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {n < last ? (
        <p className={s.over}>continued on the next sheet</p>
      ) : (
        <>
          {l.seen && (
            <p dir="ltr">
              You can see it at <Out href={l.seen}>{plainUrl(l.seen)}</Out>.
            </p>
          )}
          <div className={s.sign}>
            <p dir="ltr">Yours,</p>
            <p className={s.signature} dir="auto">
              {name}
            </p>
          </div>
          {l.ps && (
            <p className={s.ps} dir="auto">
              <abbr title="Postscript">P.S.</abbr> {l.ps}
            </p>
          )}
          {l.enclosed?.length > 0 && (
            <div className={s.enclosed}>
              <h3 dir="ltr">Enclosed:</h3>
              <ul>
                {l.enclosed.map((k, i) => (
                  <li key={i} dir="auto">
                    {k}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  ))
}

export function Circular({ row, name }) {
  return (
    <div className={s.sheet} data-sheet="0" data-kind="circular">
      <header className={s.masthead}>
        <h2>{row.about}</h2>
        <p dir="auto">{name}</p>
      </header>
      <div className={s.lists} data-many={row.skills.length > 1 ? '' : undefined}>
        {row.skills.map((k, i) => (
          <section key={i}>
            <h3 dir="auto">{k.name}</h3>
            {k.keywords.length > 0 && (
              <ul>
                {k.keywords.map((w, j) => (
                  <li key={j} dir="auto">
                    {w}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

export function Reply({ row, name }) {
  return (
    <div className={s.replyFace}>
      <div className={s.sender} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <address className={s.address}>
        <h2 dir="auto">{name}</h2>
        {row.lines.map((l, i) => {
          const mail = l.url.startsWith('mailto:')
          return (
            <p key={i}>
              <a data-stop={i === 0 ? '' : undefined} href={l.url} {...(!mail && { target: '_blank', rel: 'noreferrer' })} dir="ltr" aria-label={`${l.label}: ${l.text}`}>
                {l.text}
              </a>
              {l.named && <small dir="auto">{l.label}</small>}
            </p>
          )
        })}
        {row.where && (
          <p className={s.town} dir="auto">
            {row.where}
          </p>
        )}
      </address>
      <Stamp seed={row.seed + 7} className={s.bigStamp} />
    </div>
  )
}
