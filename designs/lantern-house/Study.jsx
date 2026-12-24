import { Maybe, Note, Title } from './bits'
import { OBJECTS } from './drawings'
import css from './lantern.module.css'

// A project's account: what it was, what is worth knowing, when, and where to see it.
function Account({ p, level: H = 'h3' }) {
  const facts = [p.when, ...(p.keywords || [])].filter(Boolean)
  return (
    <>
      <H dir="auto">
        <Maybe url={p.url}>{p.name}</Maybe>
      </H>
      {p.description && <p dir="auto">{p.description}</p>}
      {p.highlights?.length > 0 && (
        <ul className={css.points}>
          {p.highlights.map((t, i) => (
            <li key={i} data-read dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {facts.length > 0 && <p className={css.facts}>{facts.map((t, i) => [i ? ' · ' : null, <bdi key={i}>{t}</bdi>])}</p>}
    </>
  )
}

// Projects are small things on shelves. Each one opens as the flame comes near it.
export default function Study({ room, how, shelves, drawer, side, remarks }) {
  return (
    <section id={room[0]} className={`${css.scene} ${css.study}`} data-glow="0.55" data-fog="0.8">
      <div className={css.studyHead}>
        <Title room={room} />
        {how.length > 0 && (
          <div className={css.how}>
            {how.map((t, i) => (
              <p key={i} dir="auto">
                {t}
              </p>
            ))}
          </div>
        )}
      </div>

      {shelves.length > 0 && (
        <ul className={css.shelves} data-count={Math.min(3, shelves.length)}>
          {shelves.map((p, i) => (
            <li key={i} className={css.item} data-opens data-near="false">
              <div className={css.stand} aria-hidden="true">
                <svg viewBox="0 0 120 120" className={css.object} style={{ marginInlineStart: `${[4, 34, 16, 46, 10, 28][i % 6]}%` }}>
                  {OBJECTS[p.object]}
                </svg>
                <i data-stop />
              </div>
              <div className={css.account}>
                <Account p={p} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {drawer.length > 0 && (
        <div className={css.drawer}>
          <div className={css.drawerFront} aria-hidden="true" />
          <h3>And in the drawer</h3>
          <ul>
            {drawer.map((p, i) => (
              <li key={i}>
                <Account p={p} level="h4" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {side && (
        <div className={css.side} data-opens data-near="false">
          <svg viewBox="0 0 120 120" className={css.object} aria-hidden="true">
            <path className={css.fill} d="M18 112C18 40 38 16 60 16s42 24 42 96z" />
            <path d="M10 112h100v6H10zM60 16V9M36 62c3-14 8-22 15-27" />
            <circle cx="60" cy="6" r="3.600" />
            <path className={css.sparkFlame} d="M60 60c11 14 14 24 9 33-4 7-14 7-18 0-5-9 2-19 9-33Z" />
            <path d="M46 112v-6h28v6" />
          </svg>
          <div>
            <p className={css.when}>Kept under glass, a side project</p>
            <h3 dir="auto">
              <Maybe url={side.url}>{side.name}</Maybe>
            </h3>
            {side.description && <p dir="auto">{side.description}</p>}
          </div>
          <i data-stop />
        </div>
      )}
      {remarks && shelves.length > 0 && <Note className={css.noteStudy} lines={['Hold the light still. Things open.', 'Somebody dusted in here.', 'Put it back where you found it.', 'It did not do that a moment ago.']} />}
    </section>
  )
}
