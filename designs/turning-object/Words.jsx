// The words of one side. The same text is the column beside the object and, without it, an ordinary page.
import { plainUrl } from '../../lib/format'
import s from './turning.module.css'

// long addresses may break after a slash, a dot or an @
const Loose = ({ children }) =>
  String(children)
    .split(/(?<=[/@.])/)
    .flatMap((piece, i) => (i ? [<wbr key={i} />, piece] : [piece]))

const Paras = ({ of }) => of.map((p, i) => <p key={i}>{p}</p>)

function About({ side, name }) {
  const { about } = side
  return (
    <>
      <h1 className={about.named ? s.said : s.name}>{name}</h1>
      {about.facts.length > 0 && (
        <p className={s.facts}>
          {about.facts.map((f, i) => (
            <span key={i}>{f}</span>
          ))}
        </p>
      )}
      <div className={s.entries}>
        {about.rest.length > 0 && (
          <div>
            <Paras of={about.rest} />
          </div>
        )}
        {about.also.map(([title, text]) => (
          <div key={title}>
            <h3 className={s.small}>{title}</h3>
            <Paras of={text} />
          </div>
        ))}
      </div>
    </>
  )
}

function Entries({ side, picked, onWarm, onPick }) {
  return (
    <ul className={s.entries}>
      {side.entries.map((e, i) => (
        <li
          key={i}
          data-part={e.part}
          data-picked={(e.part >= 0 && e.part === picked) || undefined}
          onPointerEnter={(ev) => ev.pointerType === 'mouse' && e.part >= 0 && onWarm(e.part)}
          onPointerLeave={(ev) => ev.pointerType === 'mouse' && e.part >= 0 && onWarm(-1)}
        >
          {i === side.earlier && <p className={s.earlier}>Earlier</p>}
          {(e.dates || (side.numbered && e.part >= 0)) && (
            <p className={s.dates}>
              {side.numbered && e.part >= 0 && <span>{i + 1}</span>}
              {e.dates && <span dir="ltr">{e.dates}</span>}
            </p>
          )}
          <h3>
            {side.numbered && e.part >= 0 && onPick ? (
              <button type="button" aria-pressed={e.part === picked} onClick={() => onPick(e.part)}>
                {e.title}
              </button>
            ) : (
              e.title
            )}
          </h3>
          {e.under && <p className={s.under}>{e.under}</p>}
          <Paras of={e.text} />
          {e.points.length > 0 && (
            <ul className={s.points}>
              {e.points.map((p, k) => (
                <li key={k}>{p}</li>
              ))}
            </ul>
          )}
          {e.list?.length > 0 && (
            <ul className={s.list}>
              {e.list.map((w, k) => (
                <li key={k}>{w}</li>
              ))}
            </ul>
          )}
          {e.words?.length > 0 && <p className={s.words}>{e.words.join(', ')}</p>}
          {e.url && (
            <p className={s.link}>
              <a href={e.url}>
                <Loose>{plainUrl(e.url)}</Loose>
              </a>
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function Links({ side }) {
  return (
    <dl className={s.links}>
      {side.links.map((l, i) => (
        <div key={i}>
          <dt>{l.kind}</dt>
          <dd>
            <a href={l.href}>
              <Loose>{l.text}</Loose>
            </a>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function Words({ side, name, picked, onWarm, onPick }) {
  if (side.about) return <About side={side} name={name} />
  return (
    <>
      <h2>{side.title}</h2>
      {side.links ? <Links side={side} /> : <Entries side={side} picked={picked} onWarm={onWarm} onPick={onPick} />}
    </>
  )
}
