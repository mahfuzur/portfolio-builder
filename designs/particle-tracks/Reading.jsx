// The card of one event: what the entry says, and the track key that explains the shapes on the film.
import { plainUrl } from '../../lib/format'
import { glyph } from './tracks'
import s from './particle-tracks.module.css'

export function Glyph({ kind }) {
  const g = glyph(kind)
  const dash = g.beat ? `0 ${g.gap} 0 ${g.gap} 0 ${g.gap} 0 ${g.gap * 2.6}` : `0 ${g.gap}`
  return (
    <svg className={s.glyph} viewBox="0 0 44 28" aria-hidden="true">
      <path d={g.d} strokeWidth={g.dot} strokeDasharray={dash} />
    </svg>
  )
}

export function KindButton({ kind, means, lit, onLight }) {
  return (
    <button type="button" className={s.kind} aria-pressed={lit === kind.id} onClick={() => onLight(lit === kind.id ? null : kind.id)}>
      <Glyph kind={kind.id} />
      <span>
        <b>{kind.shape}</b>
        <i dir="auto">{means || kind.means}</i>
      </span>
    </button>
  )
}

const Outcome = ({ t }) => (
  <li>
    <span className={s.no}>{t.n || '·'}</span>
    <span dir="auto">{t.text}</span>
  </li>
)

export default function Reading({ e, m, lit, onLight, onClose, onGo, headId }) {
  const keyed = m.kinds.length > 0
  const go = (o) => (
    <button key={o.id} type="button" className={s.go} onClick={() => onGo(o.id)}>
      <span dir="auto">{o.title}</span>
      <span aria-hidden="true">→</span>
    </button>
  )
  const mine = m.kinds.filter((k) => e.outcomes.some((t) => t.kind === k.id))
  const v = m.kinds.find((k) => k.id === 'v')
  const hasV = e.type !== 'job' || e.children.length > 0
  // what a V says, and no more than the dates or the settings say
  const why =
    e.type === 'job'
      ? 'dated in the same years'
      : e.parent
        ? e.said
          ? 'this project, which belongs with'
          : 'this project, in the years at'
        : e.type === 'side'
          ? 'a side project'
          : e.when
            ? 'a project apart from the jobs'
            : 'a project without dates'
  const related = e.type === 'job' ? e.children : e.parent ? [e.parent] : []
  const drawn = e.outcomes.some((t) => t.n)
  return (
    <>
      <div className={s.cardTop}>
        <p dir="ltr">
          Event {e.id + 1}
          {e.when && ` · ${e.when}`}
        </p>
        <button type="button" className={s.close} onClick={onClose} aria-label={`Close ${e.title}`}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 4.5L16 16M15.5 4L4.5 16" />
          </svg>
        </button>
      </div>
      <h2 id={headId} dir="auto">
        {e.title}
      </h2>
      {e.role && (
        <p className={s.role} dir="auto">
          {e.role}
        </p>
      )}
      {e.text && (
        <p className={s.lines} dir="auto">
          {e.text}
        </p>
      )}
      {e.url && (
        <p>
          <a className={s.link} href={e.url}>
            {plainUrl(e.url)}
          </a>
        </p>
      )}
      {keyed && (drawn || hasV) && (
        <div className={s.key}>
          <h3>
            Track key <span>choose one to light it along the whole film</span>
          </h3>
          {mine.map((k) => (
            <div key={k.id}>
              <KindButton kind={k} lit={lit} onLight={onLight} />
              <ul>
                {e.outcomes
                  .filter((t) => t.kind === k.id)
                  .map((t, i) => (
                    <Outcome key={i} t={t} />
                  ))}
              </ul>
            </div>
          ))}
          {hasV && v && (
            <div>
              <KindButton kind={v} means={why} lit={lit} onLight={onLight} />
              {related.map(go)}
            </div>
          )}
        </div>
      )}
      {!keyed && drawn && (
        <ul className={s.plainList}>
          {e.outcomes.map((t, i) => (
            <Outcome key={i} t={t} />
          ))}
        </ul>
      )}
      {!keyed && related.length > 0 && (
        <div className={s.key}>
          <h3>{e.type === 'job' ? 'Projects from the same years' : 'In the years at'}</h3>
          {related.map(go)}
        </div>
      )}
      {!drawn && <p className={s.faintNote} dir="auto">{e.outcomes.length || hasV ? 'The faint tracks are unnamed.' : 'Nothing more is recorded here. The faint tracks are unnamed.'}</p>}
    </>
  )
}
