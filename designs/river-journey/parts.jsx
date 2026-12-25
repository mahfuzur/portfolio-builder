import { Fragment } from 'react'
import { width } from './course'
import { plain } from './model'
import s from './river.module.css'

// A label in spaced small capitals. A script without capitals is set in the visitor's own face, unspaced.
export const Label = ({ children }) => (
  <span className={s.label} data-plain={plain(children) ? '' : undefined}>
    {children}
  </span>
)

export const Link = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
)

export const Paragraphs = ({ of }) => of.map((t, i) => <p key={i}>{t}</p>)

const Points = ({ of }) =>
  of.length > 0 && (
    <ul className={s.points}>
      {of.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

// Years run from left to right in every script.
const When = ({ children }) => (
  <span className={s.when}>
    <bdi dir="ltr">{children}</bdi>
  </span>
)

// How far the résumé ties a project to a job. The page's sentence and the name in it may run in different directions.
function Claim({ words, name }) {
  const [a, ...b] = words.split('{name}')
  return (
    <bdi>
      {a}
      {b.length > 0 && <bdi>{name}</bdi>}
      {b.join('')}
    </bdi>
  )
}

// A side stream: the gap it runs through, and the project on the bank below it.
export function Stream({ of, words, n, level = 4 }) {
  const H = `h${level}`
  return (
    <article className={s.stream}>
      <div className={s.gap} data-stream="" data-name={of.title} data-n={n} aria-hidden="true" />
      <div data-keep="">
        <p className={s.meet}>
          <Label>{words.stream}</Label>
          {of.when && <When>{of.when}</When>}
        </p>
        <H className={s.project}>{of.url ? <Link href={of.url}>{of.title}</Link> : of.title}</H>
        <Paragraphs of={of.text} />
        <Points of={of.points} />
        {of.tags.length > 0 && <p className={s.tags}>{of.tags.join(' · ')}</p>}
        {of.claim && (
          <p className={s.claim}>
            <Claim words={of.claim[0]} name={of.claim[1]} />
          </p>
        )}
      </div>
    </article>
  )
}

// A job with its landing stage, or a place of study with its footbridge.
export function Entry({ of, words, n }) {
  const job = of.kind === 'job'
  return (
    <article className={s.entry} data-kind={of.kind}>
      <div data-keep="">
        <h3 className={s.place} data-stage={job ? '' : undefined} data-bridge={job ? undefined : ''}>
          {of.url ? (
            <Link href={of.url}>
              <Label>{of.title}</Label>
            </Link>
          ) : (
            <Label>{of.title}</Label>
          )}
        </h3>
        {(of.position || of.when) && (
          <p className={s.facts}>
            {of.position && <span className={s.position}>{of.position}</span>}
            {of.when && <When>{of.when}</When>}
          </p>
        )}
        <Paragraphs of={of.text} />
        <Points of={of.points} />
      </div>
      {of.streams.map((x, i) => (
        <Stream key={i} of={x} words={words} n={`${n}-${i}`} />
      ))}
    </article>
  )
}

/* ---------- the river before any script runs, and for good when scripts are off ---------- */

const line = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`

// One bend, stretched by the browser to the height of its words. The sums are those of course.js.
export function Band({ f0, f1, side, first }) {
  const COL = 760
  const edge = COL * 0.44
  const cx = (h) => edge - 38 - h
  const [h0, h1] = [width(f0, COL) / 2, width(f1, COL) / 2]
  const [l, r] = [[], []]
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const h = h0 + (h1 - h0) * t
    const x = cx(h) - 22 * (1 - Math.cos(t * Math.PI * 2))
    l.push([x - h, t * 100])
    r.push([x + h, t * 100])
  }
  const [a, b] = [[], []]
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const x = COL - cx(h0) + (2 * cx(h0) - COL) * t * t * (3 - 2 * t)
    const lean = 1 + 1.1 * Math.sin(t * Math.PI)
    a.push([x - h0 * lean, t * 100])
    b.push([x + h0 * lean, t * 100])
  }
  const [n0, n1] = [width(f0, 0, true) / 2, width(f1, 0, true) / 2]
  return (
    <div className={s.band} data-side={side} aria-hidden="true">
      {!first && (
        <svg className={s.cross} viewBox={`0 0 ${COL} 100`} preserveAspectRatio="none">
          <path d={`${line(a)}L${line(b.reverse()).slice(1)}Z`} />
        </svg>
      )}
      <svg className={s.along} viewBox={`0 0 ${COL} 100`} preserveAspectRatio="none">
        <path d={`${line(l)}L${line(r.reverse()).slice(1)}Z`} />
      </svg>
      <svg className={s.strip} viewBox="0 0 90 100" preserveAspectRatio="none">
        <path d={`M${43 - n0} 0C${50 - n0} 30 ${36 - n1} 70 ${43 - n1} 100H${43 + n1}C${36 + n1} 70 ${50 + n0} 30 ${43 + n0} 0Z`} />
      </svg>
    </div>
  )
}

// The last reach and the mouths, for a river that ends in more than one.
export function Fan({ f, side, n }) {
  const from = 760 * 0.44 - 38 - width(f, 760) / 2
  // the band of a bend at the start of the line is mirrored, and the groups below are not
  const to = (i) => (side === 'start' ? 760 - (760 * i) / n - 17 : (760 * i) / n + 17)
  const mouths = Array.from({ length: n }, (_, i) => `M380 50C380 76 ${to(i)} 66 ${to(i)} 100`)
  return (
    <div className={s.band} data-side={side} aria-hidden="true">
      <svg className={s.mouths} viewBox="0 0 760 100" preserveAspectRatio="none">
        <path d={`M${from} 0C${from} 30 380 22 380 52`} style={{ strokeWidth: width(f, 760) }} />
        <path d={mouths.join('')} style={{ strokeWidth: 18 }} />
      </svg>
      <svg className={s.strip} viewBox="0 0 90 100" preserveAspectRatio="none">
        <path d={`M${43 - width(f, 0, true) / 2} 0L36 100H50L${43 + width(f, 0, true) / 2} 0Z`} />
      </svg>
    </div>
  )
}

// An address that may be broken after a slash, a dot or an @, but not in the middle of a word.
const Address = ({ children }) =>
  children.split(/(?<=[/@.])/).map((t, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {t}
    </Fragment>
  ))

export const Quay = ({ list, title }) => (
  <div className={s.quay} data-quay="">
    <svg className={s.light} viewBox="0 0 80 132" width="80" height="132" aria-hidden="true">
      <ellipse cx="40" cy="106" rx="34" ry="22" data-fill="stone" />
      <ellipse cx="40" cy="102" rx="27" ry="16" data-fill="land" />
      <path d="M24 100L31 34H49L56 100Q40 110 24 100Z" data-fill="land" />
      <path d="M26 82L28.600 58H51.400L54 82Q40 89 26 82Z" data-fill="river" />
      <path d="M46 105L42.500 34M51 103L46.500 34M37 104V92Q40 87 43 92V105" data-fill="none" />
      <path d="M26 34H54L52 28H28Z" data-fill="stone" />
      <path d="M32 28V14H48V28ZM40 14V28" data-fill="lamp" />
      <path d="M29 14Q40 -2 51 14Z" data-fill="deep" />
    </svg>
    <h2 id="contact-title" className={s.title}>
      <Label>{title}</Label>
    </h2>
    <ul>
      {list.map((x, i) => (
        <li key={i}>
          <a href={x.href}>
            <Label>{x.label}</Label>
            <bdi>
              <Address>{x.text}</Address>
            </bdi>
          </a>
        </li>
      ))}
    </ul>
  </div>
)
