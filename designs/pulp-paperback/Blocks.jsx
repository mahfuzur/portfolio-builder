import { createContext, useContext } from 'react'
import s from './blocks.module.css'

// What a link needs to know about the book around it. In the plain document this is empty.
export const BookContext = createContext({ inBook: false, focus: null, go: null })

// Every link is printed twice: once in the document, where the keyboard and screen readers meet it,
// and once on the page. When the first has the focus, the second wears the ring.
export function Ref({ twin, href, to, children, className }) {
  const { inBook, focus, go } = useContext(BookContext)
  const onClick = to && go ? (e) => go(to, e) : undefined
  return (
    <a className={className} href={href} data-twin={inBook ? undefined : twin} data-ring={(inBook && focus === twin) || undefined} tabIndex={inBook ? -1 : undefined} onClick={onClick}>
      {children}
    </a>
  )
}

const Ornament = ({ className }) => (
  <svg className={className} viewBox="0 0 60 12" aria-hidden="true" focusable="false">
    <path d="M30 1.2 34.6 6 30 10.8 25.4 6ZM21 6l-2.2-2L16 6l2.8 2ZM39 6l2.2-2L44 6l-2.8 2ZM13 5.5H2v1h11ZM47 5.5h11v1H47Z" />
  </svg>
)

const Rule = () => (
  <svg className={s.rule} viewBox="0 0 240 14" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    <path d="M0 6.6h92v.9H0ZM148 6.6h92v.9h-92ZM98 7c5-7 12-7 16-1 1 2-1 4-3 3 1 5-8 5-13-2ZM142 7c-5-7-12-7-16-1-1 2 1 4 3 3-1 5 8 5 13-2ZM120 2.5 123.5 7 120 11.5 116.5 7Z" />
  </svg>
)

// a chapter's first few words are set in capitals: whole words, about a dozen letters
function leadIn(text) {
  let n = 0
  for (const w of text.matchAll(/\S+/gu)) {
    if (n && w.index + w[0].length > 24) break
    n = w.index + w[0].length
    if (n >= 12) break
  }
  return n > 30 ? 0 : n
}

const Note = ({ b }) => (
  <p className={s.note}>
    <b>{b.name}</b>
    {b.schools.map((e, i) => (
      <span key={i}>
        {i === 0 ? ' studied ' : ', and '}
        {e.what && `${e.what} at `}
        {e.at}
        {e.when && `, ${e.when}`}
      </span>
    ))}
    {b.schools.length > 0 && '.'}
    {b.where && `${b.schools.length ? ' ' : ', '}${b.where}.`}
  </p>
)

// One block, the same in the document, in the measuring column and on a page.
// pageOf gives the number a contents line prints; heads tells whether headings are real ones.
export function Block({ b, pageOf, doc }) {
  const H = doc ? 'h2' : 'p'
  const Sub = doc ? 'h3' : 'p'
  if (b.t === 'p' && b.first) {
    const n = leadIn(b.text)
    return (
      <p className={s.p} data-first>
        <span className={s.lead}>{b.text.slice(0, n)}</span>
        {b.text.slice(n)}
      </p>
    )
  }
  if (b.t === 'p' || b.t === 'ip' || b.t === 'type') return <p className={s[b.t]} data-first={b.first || b.t === 'type' || undefined}>{b.text}</p>
  if (b.t === 'opener')
    return (
      <header className={s.opener}>
        <p className={s.numeral}>{b.no}</p>
        <H className={s.title} data-long={b.title.length > 34 || undefined}>{b.title}</H>
        {b.sub && <p className={s.sub}>{b.sub}</p>}
      </header>
    )
  if (b.t === 'inter')
    return (
      <header className={s.inter}>
        <Rule />
        <H className={s.interTitle}>{b.title}</H>
        {b.sub && <p className={s.sub}>{b.sub}</p>}
      </header>
    )
  if (b.t === 'link')
    return (
      <p className={s.link}>
        <Ref twin={b.key} href={b.href}>
          {b.text}
        </Ref>
      </p>
    )
  if (b.t === 'words') return <p className={s.keywords}>{b.text}</p>
  if (b.t === 'tail') return <Ornament className={s.tail} />
  if (b.t === 'conthead') return <H className={s.head}>Contents</H>
  if (b.t === 'toc')
    return (
      <p className={s.toc} data-aside={b.aside || undefined} data-plain={!b.no || undefined}>
        <Ref twin={b.key} href={`#${b.ref}`} to={b.ref}>
          <span className={s.no}>{b.no || ''}</span>
          <span className={s.name}>{b.name}</span>
          <i className={s.dots} aria-hidden="true" />
          <span className={s.at} aria-hidden="true">
            {b.back ? '' : pageOf?.(b.ref) || ''}
          </span>
        </Ref>
      </p>
    )
  if (b.t === 'alsohead')
    return (
      <header className={s.also}>
        <H className={s.alsoBy}>
          <i>{b.title}</i> <span>{b.name}</span>
        </H>
      </header>
    )
  if (b.t === 'family') return <Sub className={s.family} data-bare={b.bare || undefined}>{b.text}</Sub>
  if (b.t === 'work') return <p className={s.work}>{b.text}</p>
  if (b.t === 'authorhead') return <H className={s.head}>About the author</H>
  if (b.t === 'typehead') return <H className={s.head}>A note on the type</H>
  if (b.t === 'note') return <Note b={b} />
  if (b.t === 'hint') return <p className={s.hint} dir="ltr">{b.text}</p>
  return null
}
