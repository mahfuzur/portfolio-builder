import { Still } from './Finder'
import s from './print.module.css'

// The words of one frame. On a print, and again in the plain list for visitors without scripts.
export function Words({ frame, as: Title, id }) {
  return (
    <div className={s.copy}>
      <Title id={id} dir="auto">
        {frame.title}
      </Title>
      {frame.meta && (
        <p className={s.meta} dir="auto">
          {frame.meta}
        </p>
      )}
      {frame.body.map((b, i) => {
        if (b.h) return <h3 key={i}>{b.h}</h3>
        if (b.p)
          return (
            <p key={i} dir="auto">
              {b.p}
            </p>
          )
        if (b.list)
          return (
            <ul key={i} className={s.list}>
              {b.list.map((t, k) => (
                <li key={k} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )
        return (
          <dl key={i} className={s.groups}>
            {b.groups.map((g, k) => (
              <div key={k}>
                <dt dir="auto">{g.name}</dt>
                {g.keywords.length > 0 && <dd dir="auto">{g.keywords.join(', ')}</dd>}
              </div>
            ))}
          </dl>
        )
      })}
      {frame.links.length > 0 && (
        <ul className={frame.links[0].label ? `${s.links} ${s.named}` : s.links}>
          {frame.links.map((l, i) => (
            <li key={i}>
              {l.label && <span dir="auto">{l.label}</span>}
              <a href={l.href} dir="auto">
                {l.text}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Print({ frame, subject, slot, subjects, layerSteps, rtl, wide, total, leaving, boxRef, textRef, onClose, onNext }) {
  return (
    <div ref={boxRef} className={s.print} data-leaving={leaving || undefined} role="dialog" aria-labelledby="vf-print" tabIndex={-1}>
      <div className={s.picture}>
        <Still slot={slot} subjects={subjects} layerSteps={layerSteps} rtl={rtl} wide={wide} id="vf-print-soft" />
      </div>
      {/* takes focus so that arrow keys can scroll a long text */}
      <div ref={textRef} className={s.text} tabIndex={0} role="group" aria-labelledby="vf-print">
        <Words frame={frame} as="h2" id="vf-print" />
      </div>
      <div className={s.foot}>
        <span className={s.no}>
          <b>Frame </b>
          {frame.no} of {total}
          <span className={s.what}>, {subject.thing.toLowerCase()}</span>
        </span>
        {onNext && (
          <button type="button" onClick={onNext}>
            Next frame
          </button>
        )}
        <button type="button" onClick={onClose}>
          Put it away
        </button>
      </div>
    </div>
  )
}
