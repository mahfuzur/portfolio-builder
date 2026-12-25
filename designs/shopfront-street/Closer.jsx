// What one sees with one's nose to the glass: a window (or a stall, or a board) that fills the view, every word in
// full. Before the scripts run, the same cards stand one under another below the street.
import { Good } from './goods'
import { COURSES, paintsOf, shadeFor } from './buildings'
import { IN_WINDOW } from './model'
import { v } from './paint'
import Letters from './Letters'
import s from './closer.module.css'

const Out = ({ link, children }) =>
  link ? (
    <a className={s.link} href={link.href}>
      {children || `Visit ${link.text}`}
    </a>
  ) : null

const Texts = ({ items }) => items.map((t, i) => <p key={i} dir="auto">{t}</p>)

function Goods({ points, n }) {
  return (
    <ul className={s.goods} data-many={points.length > 3 || undefined}>
      {points.map((t, i) => (
        <li key={i}>
          <span className={s.thing}>
            <Good n={i + n} k={n} />
          </span>
          <p className={s.ticket} dir="auto">
            {t}
          </p>
        </li>
      ))}
    </ul>
  )
}
const Plain = ({ n }) => (
  <div className={s.plain} aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <Good key={i} n={n + i * 2 + 1} k={n} />
    ))}
  </div>
)

function Shop({ d, n }) {
  const shown = d.points.slice(0, IN_WINDOW)
  const rest = d.points.slice(IN_WINDOW)
  const about = d.text.length > 0 || rest.length > 0 || d.link || d.tags?.length > 0 || d.role || d.when || d.sub
  return (
    <div className={s.display}>
      {about && (
        <div className={s.card}>
          {(d.role || d.side) && <p className={s.role} dir="auto">{d.role || 'Side project'}</p>}
          {(d.when || (!d.role && !d.side && d.sub)) && <p className={s.when}>{d.when || d.sub}</p>}
          <Texts items={d.text} />
          {d.tags?.length > 0 && (
            <ul className={s.tags}>
              {d.tags.map((t, i) => (
                <li key={i} dir="auto">{t}</li>
              ))}
            </ul>
          )}
          {rest.length > 0 && (
            <ul className={s.rest}>
              {rest.map((t, i) => (
                <li key={i} dir="auto">{t}</li>
              ))}
            </ul>
          )}
          <Out link={d.link} />
        </div>
      )}
      {shown.length ? <Goods points={shown} n={n} /> : <Plain n={n} />}
    </div>
  )
}

const JAR = ['gold', 'green', 'brick', 'navy', 'gold-l', 'green-l', 'brick-l']
const LID = ['brick', 'cream', 'gold', 'cream', 'green', 'gold', 'navy']
const Store = ({ d }) => (
  <div className={s.shelves}>
    {d.shelves.map((g, i) => (
      <section key={i} className={s.shelf}>
        {g.name && <h4 dir="auto">{g.name}</h4>}
        <ul>
          {g.jars.map((j, k) => {
            const c = (k * 2 + i * 3) % JAR.length
            return (
              <li key={k} className={s.jar} style={{ '--in': v(JAR[c]), '--lid': v(LID[c]) }}>
                <span dir="auto">{j}</span>
              </li>
            )
          })}
        </ul>
      </section>
    ))}
  </div>
)

const School = ({ d }) => (
  <ul className={s.papers}>
    {d.papers.map((p, i) => (
      <li key={i}>
        <p className={s.from} dir="auto">{p.from}</p>
        {p.title && <p className={s.award} dir="auto">{p.title}</p>}
        {p.when && <p className={s.when}>{p.when}</p>}
        <Out link={p.link} />
      </li>
    ))}
  </ul>
)

const About = ({ d }) => (
  <div className={s.bills}>
    {d.sub && (
      <p className={s.strip}>
        {d.label && <span dir="auto">{d.label}</span>}
        {d.where && <small dir="auto">{d.where}</small>}
      </p>
    )}
    {d.bills.map(([h, t], i) => (
      <section key={i} className={s.bill} data-lead={h ? undefined : true}>
        {h && <h4>{h}</h4>}
        <Texts items={t} />
      </section>
    ))}
  </div>
)

const Next = ({ d }) => (
  <div className={s.wash}>
    <Texts items={d.text} />
  </div>
)

const Contact = ({ d }) => (
  <ul className={s.cards}>
    {d.links.map((l, i) => (
      <li key={i}>
        <a href={l.href}>
          <span>{l.label}</span>
          <b dir="auto">{l.text}</b>
        </a>
      </li>
    ))}
  </ul>
)

const INSIDE = { job: Shop, stall: Shop, skills: Store, education: School, about: About, next: Next, contact: Contact }
const WOOD = { skills: ['brick', 'cream', 'green', 'cream'], education: ['stone', 'navy', 'green', 'cream'], about: ['navy', 'cream', 'brick', 'cream'], next: ['gold', 'navy', 'cream-d', 'gold'], contact: ['green', 'cream', 'brick', 'cream'] }
const STALL = [['brick', 'cream', 'brick', 'cream'], ['navy', 'cream', 'gold', 'cream'], ['green', 'cream', 'green', 'gold-l']]

export default function Closer({ d, n, live, open, onBack, onNext, next, refTo }) {
  const Inside = INSIDE[d.kind]
  let wood
  if (d.kind === 'job') {
    const p = paintsOf(d.n)
    wood = [p.wood, p.letter, p.a, p.b]
  } else wood = d.kind === 'stall' ? STALL[n % STALL.length] : WOOD[d.kind]
  const titleId = `${d.id}-title`
  return (
    <article
      id={d.id}
      ref={refTo}
      className={s.closer}
      data-kind={d.kind}
      data-live={live || undefined}
      data-open={open || undefined}
      role={live ? 'dialog' : undefined}
      aria-modal={live ? 'true' : undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{ '--wood': v(wood[0]), '--letter': v(wood[1]), '--shade': v(shadeFor(wood[1], wood[0])), '--courses': d.kind === 'about' ? COURSES : undefined, '--a': v(wood[2]), '--b': v(wood[3]) }}
    >
      <header className={s.board}>
        <h3 id={titleId} style={{ '--n': Math.min(40, Math.max(8, d.title.length)) }}>
          <Letters text={d.title} />
        </h3>
      </header>
      <div className={s.awning} aria-hidden="true" />
      <div className={s.glass}>
        <svg className={s.lamp} viewBox="0 0 120 96" aria-hidden="true" focusable="false">
          <path d="M60 0v40" stroke={v('ink')} strokeWidth="3" />
          <path d="M48 40h24l30 34H18z" fill={v('wood')} stroke={v('ink')} strokeWidth="2.500" strokeLinejoin="round" />
          <path d="M44 74a16 14 0 0 0 32 0z" fill={v('paper')} stroke={v('ink')} strokeWidth="2.500" />
          <path d="M52 46h12" stroke="#fff" strokeOpacity=".3" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className={s.inside}>
          <Inside d={d} n={n} />
        </div>
      </div>
      {live && (
        <footer className={s.foot}>
          <button type="button" onClick={onBack}>
            Step back
          </button>
          {next && (
            <button type="button" className={s.next} onClick={onNext}>
              <span>Walk on: </span>
              <b dir="auto">{next}</b>
            </button>
          )}
        </footer>
      )}
    </article>
  )
}
