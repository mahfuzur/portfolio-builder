// What is written on each paper. The same papers fill the windows, the plain list and the printed page.
import { plainUrl } from '../../lib/format'
import { BigName, Photo, Ruler, Still, Token } from './art'
import s from './papers.module.css'

const Text = ({ of }) =>
  of.map((p, i) => (
    <p key={i} dir="auto">
      {p}
    </p>
  ))
const Points = ({ of }) =>
  of?.length > 0 && (
    <ul className={s.points}>
      {of.map((p, i) => (
        <li key={i} dir="auto">
          {p}
        </li>
      ))}
    </ul>
  )
const Out = ({ href, children }) => (
  <a className={s.pill} href={href}>
    <span dir="auto">{children}</span>
  </a>
)

// `H` is the heading level the paper starts at: h2 in a window, h3 under a section in the plain list.
// `flat` leaves out what only makes sense in a window.

function Note({ file, compact, hint, flat, H }) {
  const wide = compact ? 200 : 480
  return (
    <div className={s.note}>
      <Still className={s.banner} solids={compact ? file.solids.slice(0, 4) : file.solids} seed={file.name} w={wide} h={compact ? 46 : 72} sky="night" view={compact ? 3 : 3.4} gap={2.4} />
      <div className={s.noteBody}>
        {file.image && <Photo src={file.image} size={compact ? 48 : 72} />}
        <div className={s.noteText}>
          <H>
            <BigName most={compact ? 5 : 8}>{file.name}</BigName>
          </H>
          {(file.label || file.where) && (
            <p className={s.small} dir="auto">
              {[file.label, file.where].filter(Boolean).join(' / ')}
            </p>
          )}
          {file.line && (
            <p className={s.line} dir="auto">
              {file.line}
            </p>
          )}
        </div>
      </div>
      {!flat && hint && (
        <p className={s.hint}>
          <bdi>{hint}</bdi>
        </p>
      )}
    </div>
  )
}

function Sheet({ file, years, flat, H }) {
  const link = file.url && <Out href={file.url}>{plainUrl(file.url)}</Out>
  return (
    <div className={s.sheet}>
      {file.solids && <Still className={s.plate} solids={file.solids} seed={file.name} w={240} h={76} view={file.solids.length > 3 ? 4.3 : 3.5} gap={2.4} aim={0.86} />}
      <H className={s.head} dir="auto">
        {file.name}
      </H>
      {file.under && (
        <p className={s.under} dir="auto">
          {file.under}
        </p>
      )}
      {(file.when || file.tag) && <p className={s.small}>
          <bdi dir="ltr">{file.tag || file.when}</bdi>
        </p>}
      {!flat && <Ruler years={years} file={file} />}
      <Text of={file.text} />
      <Points of={file.points} />
      {file.keys?.length > 0 && (
        <ul className={s.keys} aria-label="Keywords">
          {file.keys.map(([k, shape], i) => (
            <li key={i}>
              <Token shape={shape} />
              <span dir="auto">{k}</span>
            </li>
          ))}
        </ul>
      )}
      {link && <p className={s.links}>{link}</p>}
    </div>
  )
}

function About({ file, H }) {
  const Sub = H === 'h2' ? 'h3' : 'h4'
  return (
    <div className={s.sheet}>
      <H className={s.head}>{file.title}</H>
      {file.parts.map((p, i) => (
        <section key={i} className={s.part}>
          {p.head && <Sub className={s.sub}>{p.head}</Sub>}
          <Text of={p.text} />
          <Points of={p.points} />
        </section>
      ))}
    </div>
  )
}

function Skills({ file, H }) {
  const Sub = H === 'h2' ? 'h3' : 'h4'
  return (
    <div className={s.skills}>
      <H className={s.hid}>{file.title}</H>
      {file.areas.map((a, i) => (
        <section key={i}>
          <Sub className={s.area}>
            <span dir="auto">{a.name}</span>
            {a.keywords.length > 0 && <small aria-hidden="true">{a.keywords.length}</small>}
          </Sub>
          {a.keywords.length > 0 && (
            <ul>
              {a.keywords.map((k, j) => (
                <li key={j} dir="auto">
                  {k}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}

function Education({ file, H }) {
  const Sub = H === 'h2' ? 'h3' : 'h4'
  return (
    <div className={s.certs}>
      <H className={s.hid}>{file.title}</H>
      {file.papers.map((p, i) => (
        <article key={i} className={s.cert}>
          <div className={s.certIn}>
            <Sub className={s.degree} dir="auto">
              {p.head}
            </Sub>
            {p.under && <p dir="auto">{p.under}</p>}
            <div className={s.certFoot}>
              <span dir="auto">{file.person}</span>
              <Seal />
              <span>
                <bdi dir="ltr">{p.when}</bdi>
              </span>
            </div>
            {p.url && <Out href={p.url}>{plainUrl(p.url)}</Out>}
          </div>
        </article>
      ))}
    </div>
  )
}

function Seal() {
  // a notched wheel, worked out rather than traced
  const cells = []
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 24; x++) {
      const dx = x - 11.5
      const dy = y - 11.5
      const r = Math.hypot(dx, dy)
      const edge = 10.4 + Math.cos(Math.atan2(dy, dx) * 12) * 1.2
      if (r < edge && !(r < 8 && r > 6.6) && !(r < 3.4 && r > 1.6)) cells.push(`M${x} ${y}h1v1h-1z`)
    }
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      <path d={cells.join('')} fill="var(--black)" />
    </svg>
  )
}

function Contact({ file, H }) {
  return (
    <div className={s.sheet}>
      <H className={s.head} dir="auto">
        {file.person}
      </H>
      {(file.label || file.where) && (
        <p className={s.small} dir="auto">
          {[file.label, file.where].filter(Boolean).join(' / ')}
        </p>
      )}
      <ul className={s.cards}>
        {file.links.map(([name, text, href], i) => (
          <li key={i}>
            <a className={s.card} href={href}>
              <b dir="auto">{name}</b>
              <span dir="ltr">{text}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Paper({ file, H = 'h2', ...rest }) {
  if (file.kind === 'note') return <Note file={file} H={H} {...rest} />
  if (file.kind === 'about') return <About file={file} H={H} />
  if (file.kind === 'skills') return <Skills file={file} H={H} />
  if (file.kind === 'education') return <Education file={file} H={H} />
  if (file.kind === 'contact') return <Contact file={file} H={H} />
  return <Sheet file={file} H={H} {...rest} />
}
