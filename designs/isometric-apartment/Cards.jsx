import { plainUrl } from '../../lib/format'
import { CASES, NOTEBOOKS, PER_CASE } from './model'
import { paintOf } from './room'
import s from './isometric-apartment.module.css'

// Links in a card that is closed can be read but not tabbed to.
const Out = ({ href, tab, children, ...rest }) => (
  <a href={href} tabIndex={tab} {...rest}>
    {children}
  </a>
)

const Points = ({ list }) => list?.length > 0 && <ul className={s.points}>{list.map((t, i) => <li key={i}>{t}</li>)}</ul>
const Tags = ({ list }) => list?.length > 0 && <ul className={s.tags}>{list.map((t, i) => <li key={i}>{t}</li>)}</ul>
const Text = ({ list }) => list?.map((t, i) => <p key={i}>{t}</p>)

// the colour of the thing in the room, beside its name
const Chip = ({ model, i }) => <i className={s.chip} style={{ background: paintOf(model.colors, i) }} aria-hidden="true" />

function Entry({ e, tab, bare, chip }) {
  return (
    <>
      {!bare && (
        <h3>
          {chip}
          {e.title}
        </h3>
      )}
      {(e.sub || e.when) && (
        <p className={s.sub}>
          {e.sub && <span>{e.sub}</span>}
          {e.when && <span dir="ltr">{e.when}</span>}
        </p>
      )}
      <Text list={e.text} />
      <Points list={e.points} />
      <Tags list={e.tags} />
      {e.url && (
        <p>
          <Out href={e.url} tab={tab}>{plainUrl(e.url)}</Out>
        </p>
      )}
    </>
  )
}

function About({ section, model, tab }) {
  return (
    <>
      {(model.role || model.where) && (
        <p className={s.sub}>
          {model.role && <span>{model.role}</span>}
          {model.where && <span>{model.where}</span>}
        </p>
      )}
      {section.items.map((n, i) => (
        <div key={i} className={s.entry}>
          {n.title && <h3>{n.title}</h3>}
          {n.link && <p>{n.link.href ? <Out href={n.link.href} tab={tab}>{n.link.text}</Out> : <b>{n.link.text}</b>}</p>}
          <Text list={n.text} />
        </div>
      ))}
    </>
  )
}

// One notebook for each job. Those that no longer fit on the desk are in the drawer.
function Experience({ section, model, tab, plain, drawer, limit }) {
  const { items } = section
  const older = items.slice(limit)
  const list = (jobs, from) =>
    jobs.map((e, i) => (
      <div key={i} className={s.entry} data-item={from + i}>
        <Entry e={e} tab={tab} chip={from + i < NOTEBOOKS && <Chip model={model} i={from + i} />} />
      </div>
    ))
  return (
    <>
      {list(items.slice(0, limit), 0)}
      {older.length > 0 && !plain && (
        <button type="button" className={s.wide} aria-expanded={drawer.isOpen} tabIndex={tab} onClick={drawer.toggle}>
          {drawer.isOpen ? 'Close the drawer' : `Earlier: ${older.length} more in the drawer`}
        </button>
      )}
      {older.length > 0 && <div className={plain || drawer.isOpen ? undefined : s.hidden}>{list(older, limit)}</div>}
    </>
  )
}

// The things on the shelves. One can be taken down at a time.
function Projects({ section, model, tab, plain, held, hold }) {
  const { items } = section
  const chip = (i) => i < CASES * PER_CASE && <Chip model={model} i={i} />
  if (plain)
    return items.map((e, i) => (
      <div key={i} className={s.entry}>
        <Entry e={e} chip={chip(i)} />
      </div>
    ))
  return (
    <>
      <ul className={s.shelf} data-held={held >= 0 || undefined}>
        {items.map((e, i) => (
          <li key={i} className={held >= 0 && held !== i ? s.hidden : undefined}>
            {held === i ? (
              <h3>
                {chip(i)}
                {e.title}
              </h3>
            ) : (
              <h3>
                <button type="button" data-take={i} tabIndex={held >= 0 ? -1 : tab} onClick={() => hold(i, true)}>
                  <span>
                    {chip(i)}
                    {e.title}
                  </span>
                  {e.when && <small dir="ltr">{e.when}</small>}
                </button>
              </h3>
            )}
            <div className={held === i ? undefined : s.hidden}>
              <Entry e={e} bare tab={held === i ? tab : -1} />
            </div>
          </li>
        ))}
      </ul>
      {held >= 0 && (
        <div className={s.row}>
          <button type="button" className={s.main} data-back tabIndex={tab} onClick={() => hold(-1, true)}>
            Put it back
          </button>
          {items.length > 1 && (
            <button type="button" className={s.quiet} tabIndex={tab} onClick={() => hold((held + 1) % items.length)}>
              Take the next one
            </button>
          )}
        </div>
      )}
    </>
  )
}

function Skills({ section, model }) {
  return section.items.map((e, i) => (
    <div key={i} className={s.entry} data-item={i}>
      {e.title && (
        <h3>
          <Chip model={model} i={i} />
          {e.title}
        </h3>
      )}
      <Tags list={e.tags} />
    </div>
  ))
}

function Education({ section, tab }) {
  return section.items.map((e, i) => (
    <div key={i} className={s.entry} data-item={i}>
      <Entry e={e} tab={tab} />
    </div>
  ))
}

function Contact({ section, tab }) {
  return (
    <ul className={s.contact}>
      {section.items.map((c, i) => (
        <li key={i}>
          <h3>{c.title}</h3>
          {c.href ? <Out href={c.href} tab={tab}>{c.text}</Out> : <p>{c.text}</p>}
        </li>
      ))}
    </ul>
  )
}

const BODIES = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }
export default function CardBody(props) {
  const Body = BODIES[props.section.id]
  return <Body {...props} />
}
