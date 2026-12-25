import { FIGURES, MARKS } from './figures'
import c from './card.module.css'

const FILL = { ink: 'var(--ink)', paper: 'var(--ivory)', color: 'var(--own)' }

export function Mark({ suit, filled = true, className }) {
  const color = suit.dark ? 'var(--ink)' : 'var(--vermilion-deep)'
  return (
    <svg className={className} viewBox="-10.5 -10.5 21 21" aria-hidden="true">
      <path d={MARKS[suit.mark]} fill={filled ? color : 'none'} stroke={color} strokeWidth={filled ? 0 : 1.6} />
    </svg>
  )
}

// The Craft is built from the person's own marks, as many as there are groups, nine at most.
function CraftFigure({ suits }) {
  const shown = suits.slice(0, 9)
  const cols = shown.length < 2 ? 1 : shown.length < 5 ? 2 : 3
  const rows = Math.ceil(shown.length / cols)
  const step = 112 / Math.max(cols, rows)
  return shown.map((s, i) => {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, shown.length - row * cols)
    const x = ((i % cols) - (inRow - 1) / 2) * step
    const y = (row - (rows - 1) / 2) * step
    return <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(step / 23).toFixed(2)})`} d={MARKS[s.mark]} fill={i % 3 === 1 ? 'var(--own)' : 'var(--ink)'} />
  })
}

export function Figure({ name, suits = [], className }) {
  return (
    <svg className={className} viewBox={name === 'person' ? '-60 -28 120 56' : '-62 -62 124 124'} aria-hidden="true">
      {name === 'craft' ? <CraftFigure suits={suits} /> : FIGURES[name].map((l, i) => <path key={i} d={l.d} fill={FILL[l.fill]} />)}
    </svg>
  )
}

const own = (color) => ({ '--own': `var(--${color})` })

// A title goes on one line when it is short enough to be read there, and on two when it is
// longer; its longest word has to fit across the card either way. Capitals of Cinzel are
// about four fifths as wide as they are high, and letters of wide scripts a whole size.
const width = (text) => [...text].reduce((n, ch) => n + (/[\u2e80-\ud7af\uff00-\uffef]/.test(ch) ? 1 : /[iIlj.,' ]/.test(ch) ? 0.42 : /[mwMW]/.test(ch) ? 1.02 : 0.79), 0)
const longest = (text) => Math.max(...text.split(/[\s-]+/).map(width), 0.5)
const fit = (text, room) => {
  const one = room / width(text)
  return `${Math.min(1.08, one >= 0.8 ? one : Math.min(0.92, room / longest(text))).toFixed(2)}em`
}

function Border({ suits, filled }) {
  const shown = suits.slice(0, 9)
  return (
    <svg className={c.border} viewBox="0 0 150 240" aria-hidden="true">
      <rect x="6" y="6" width="138" height="228" fill="none" stroke="var(--ink)" strokeWidth="2" />
      <rect x="17" y="17" width="116" height="206" fill="none" stroke="var(--ink)" strokeWidth=".8" />
      <path d="M6 6l11 11M144 6l-11 11M6 234l11-11M144 234l-11-11" stroke="var(--ink)" strokeWidth=".8" />
      {[11.5, 138.5].map((x) =>
        shown.map((s, i) => {
          const color = s.dark ? 'var(--ink)' : 'var(--vermilion-deep)'
          const on = filled.includes(i)
          return (
            <path
              key={`${x}-${i}`}
              transform={`translate(${x} ${120 + (i - (shown.length - 1) / 2) * 17}) scale(.4)`}
              d={MARKS[s.mark]}
              fill={on ? color : 'none'}
              stroke={color}
              strokeWidth={on ? 0 : 2}
            />
          )
        })
      )}
    </svg>
  )
}

export function Face({ card, suits }) {
  return (
    <div className={c.face} style={own(card.color)}>
      <Border suits={suits} filled={card.suits} />
      <span className={c.number}>{card.number}</span>
      <span className={c.title} dir="auto" style={{ fontSize: fit(card.title, 7.7) }}>
        {card.title}
      </span>
      <span className={c.unit}>{card.unit}</span>
      <Figure name={card.figure} suits={suits} className={c.figure} />
      <span className={c.words} dir="auto">
        {card.words.slice(0, 3).join(', ')}
      </span>
    </div>
  )
}

// How many lines the person's sentence may take, once the name has had its own.
function linesLeft(name, size) {
  let lines = 1
  let row = 0
  for (const word of name.split(/\s+|(?<=-)/)) {
    const w = width(word) * size
    if (row && row + w > 7.4) {
      lines += 1
      row = 0
    }
    row += w + 0.42 * size
  }
  return Math.max(1, Math.min(7, Math.floor((13.4 - 3.3 - lines * size * 1.08 - 1.5) / 0.99)))
}

// The person's own card. `as` is the heading level its name has on the page.
export function PersonFace({ person, suits, as: Name = 'p' }) {
  const size = Math.min(1.62, 7.3 / longest(person.title))
  return (
    <div className={`${c.face} ${c.person}`} style={own('vermilion')}>
      <Border suits={suits} filled={suits.map((s, i) => i)} />
      <Figure name="person" className={c.emblem} />
      <Name className={c.name} dir="auto" style={{ fontSize: `${size.toFixed(2)}em` }}>
        {person.title}
      </Name>
      {(person.line || person.label) && (
        <p className={c.line} dir="auto" style={{ WebkitLineClamp: linesLeft(person.title, size) }}>
          {person.line || person.label}
        </p>
      )}
    </div>
  )
}

export const Lattice = ({ children }) => (
  <div className={c.lattice}>
    <i />
    {children}
  </div>
)

const without = (text, quote) => (quote && !quote.cut ? text.replace(quote.text, '').trim() : text)

// What an entry says besides the sentence already quoted from it.
function Story({ entry }) {
  const paras = entry.paras.map((p) => without(p, entry.quote)).filter(Boolean)
  const points = entry.points.filter((p) => !entry.quote || entry.quote.cut || p !== entry.quote.text)
  return (
    <>
      {paras.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {points.length > 0 && (
        <ul className={c.points}>
          {points.map((p, i) => (
            <li key={i} dir="auto">
              {p}
            </li>
          ))}
        </ul>
      )}
      {entry.keywords.length > 0 && (
        <p className={c.keywords} dir="auto">
          {entry.keywords.join(' · ')}
        </p>
      )}
    </>
  )
}

const Named = ({ name, url }) =>
  url ? (
    <a className={c.link} href={url}>
      {name}
    </a>
  ) : (
    name
  )

// "Baker, 2016–2021", with the years kept in one piece
const Facts = ({ sub, when }) => (
  <>
    {sub}
    {sub && when && ', '}
    {when && <span className={c.when}>{when}</span>}
  </>
)

const Marked = ({ q }) => (
  <>
    {q.before}
    <mark>{q.word}</mark>
    {q.after}
  </>
)

function Entry({ entry, m, full, go, H }) {
  const { t, byKey, suits } = m
  const q = entry.quote
  const inTitle = q && q.text === entry.sub // the word stands in the job title, which is printed anyway
  return (
    <li className={c.entry}>
      <H className={c.entryName} dir="auto">
        <Named name={entry.name} url={entry.url} />
      </H>
      {(entry.sub || entry.when) && (
        <p className={c.facts} dir="auto">
          <Facts sub={inTitle ? <Marked q={q} /> : entry.sub} when={entry.when} />
        </p>
      )}
      {q && !inTitle && (
        <blockquote dir="auto">
          <Marked q={q} />
        </blockquote>
      )}
      {full ? !entry.first && <Story entry={entry} /> : !q && <Story entry={entry} />}
      {full && entry.first && (
        <p className={c.told}>
          <a className={c.link} href={`#card-${entry.first}`}>
            {t.told.replace('{card}', byKey[entry.first].title)}
          </a>
        </p>
      )}
      {!full && entry.on.length > 0 && (
        <p className={c.also}>
          <span>{t.also}</span>
          {entry.on.map((k) => (
            <button key={k} type="button" onClick={() => go(k)} style={own(byKey[k].color)} aria-label={byKey[k].title} title={byKey[k].title}>
              <Figure name={byKey[k].figure} suits={suits} />
              <span>{byKey[k].title}</span>
            </button>
          ))}
        </p>
      )}
      {!full && q && entry.more && (
        <details className={c.whole}>
          <summary>{t.whole}</summary>
          <Story entry={entry} />
        </details>
      )}
    </li>
  )
}

// The text side of a role or section card. `full` prints every entry whole where it first
// appears; otherwise what is not quoted waits behind "In full".
export function Back({ card, m, full, go, level = 2 }) {
  const { t, suits } = m
  const H = `h${level}`
  const Sub = `h${level + 1}`
  return (
    <div className={c.back} style={own(card.color)}>
      <header>
        <H className={c.heading} dir="auto">
          {card.title}
        </H>
        <p dir="auto">{card.lines.join(' ')}</p>
      </header>

      {card.entries && (
        <ul className={c.entries}>
          {card.entries.map((e) => (
            <Entry key={e.id} entry={e} m={m} full={full} go={go} H={Sub} />
          ))}
        </ul>
      )}

      {card.items && (
        <ul className={c.entries}>
          {card.items.map((e, i) => (
            <li key={i} className={c.entry}>
              <Sub className={c.entryName} dir="auto">
                <Named name={e.name} url={e.url} />
              </Sub>
              {(e.sub || e.when) && (
                <p className={c.facts} dir="auto">
                  <Facts sub={e.sub} when={e.when} />
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {card.sets && (
        <ul className={c.entries}>
          {card.sets.map((s, i) => (
            <li key={i} className={`${c.entry} ${c.set}`}>
              <Mark suit={s} />
              <Sub className={c.entryName} dir="auto">
                {s.name}
              </Sub>
              {s.keywords.length > 0 && <p dir="auto">{s.keywords.join(', ')}</p>}
            </li>
          ))}
        </ul>
      )}

      {card.links && (
        <ul className={`${c.entries} ${c.links}`}>
          {card.links.map((l, i) => (
            <li key={i} className={c.entry}>
              <a href={l.href}>
                <span dir="auto">{l.label}</span>
                <b dir="auto">{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
      )}

      {card.entries && card.suits.length > 0 && (
        <p className={c.named}>
          <span>{t.names}</span>
          {card.suits.map((i) => (
            <span key={i} className={c.suit} dir="auto">
              <Mark suit={suits[i]} />
              {suits[i].name}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

export function PersonBack({ person, level = 2 }) {
  const H = `h${level}`
  const Sub = `h${level + 1}`
  const facts = [person.label, person.where].filter(Boolean)
  return (
    <div className={`${c.back} ${c.personBack}`} style={own('vermilion')}>
      <header>
        <H className={c.heading} dir="auto">
          {person.title}
        </H>
        {facts.length > 0 && <p dir="auto">{facts.join(', ')}</p>}
      </header>
      {person.summary.map((p, i) => (
        <p key={i} className={c.lead} dir="auto">
          {p}
        </p>
      ))}
      {person.notes.length > 0 && (
        <div className={c.notes}>
          {person.notes.map(([title, paras], i) => (
            <section key={i}>
              <Sub className={c.entryName}>{title}</Sub>
              {paras.map((p, k) => (
                <p key={k} dir="auto">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
