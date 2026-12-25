// The side rack: one small module for each course, pulled out from the edge of the desk.
import s from './rack.module.css'

export default function Rack({ m, box }) {
  return (
    <dialog ref={box} className={s.rack} aria-labelledby="md-rack" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className={s.frame}>
        <div className={s.head}>
          <h2 id="md-rack">Education rack</h2>
          <button type="button" onClick={() => box.current.close()}>
            Close
          </button>
        </div>
        <ul>
          {m.schools.map((e, i) => (
            <li key={i} className={s.unit}>
              <i className={s.lamp} aria-hidden="true" />
              <h3>{e.name}</h3>
              {(e.degree || e.when) && (
                <p>
                  {e.degree && <span>{e.degree}</span>}
                  {e.when && <span>{e.when}</span>}
                </p>
              )}
              {e.url && <a href={e.url}>Visit the school’s site</a>}
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  )
}
