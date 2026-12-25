import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { Labels } from './Card'
import s from './kanban.module.css'

const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const PAGE = 940 // the height one printed page leaves at 700px wide, on A4 and on Letter
const first = (text) => text.match(/^.*?[.!?。！？](?=\s|$)/s)?.[0] || text

// How much of each card the page has room for: 0 all of it, 1 without labels and links,
// 2 one sentence each, 3 one line each.
function Entry({ card, level, colorOf }) {
  const text = [...(card.face || []), ...card.story.text]
  const points = [...card.story.points]
  return (
    <li className={s.entry} data-kind={card.kind}>
      <p className={s.entryWhen}>{card.when || (card.id === 'about' ? '' : card.tag)}</p>
      <div>
        <h2>
          {card.title}
          {card.sub && <span> {card.sub}</span>}
        </h2>
        {level < 2 && text.map((t, i) => <p key={i}>{t}</p>)}
        {level === 2 && text[0] && <p>{first(text[0])}</p>}
        {level < 2 && points.length > 0 && (
          <ul className={s.points}>
            {points.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
        {level === 0 &&
          (card.more || []).map(([title, list]) => (
            <p key={title}>
              <b>{title}.</b> {list.join(' ')}
            </p>
          ))}
        {level === 0 && card.story.url && (
          <p>
            <a href={card.story.url}>{plainUrl(card.story.url)}</a>
          </p>
        )}
        {level === 0 && <Labels labels={card.labels} colorOf={colorOf} />}
      </div>
    </li>
  )
}

function Sheet({ m, cards, level, colorOf, titleRef }) {
  const role = [m.label, m.where].filter(Boolean).join(', ')
  const Name = titleRef ? 'h1' : 'p'
  return (
    <>
      <header className={s.sheetHead}>
        <Name className={s.sheetName} ref={titleRef} tabIndex={titleRef ? -1 : undefined}>
          {m.name}
        </Name>
        {role && <p className={s.sheetRole}>{role}</p>}
        {m.links.length > 0 && (
          <ul className={s.sheetLinks}>
            {m.links.slice(0, cards.some((c) => c.id === 'contact') ? undefined : 5).map((l, i) => (
              <li key={i}>
                <a href={l.href}>{plainUrl(l.href.replace(/^mailto:/, ''))}</a>
              </li>
            ))}
          </ul>
        )}
      </header>
      <ol className={s.entries} data-level={level}>
        {/* the links are at the head of the sheet already */}
        {cards
          .filter((c) => c.id !== 'contact')
          .map((c) => (
            <Entry key={c.id} card={c} level={level} colorOf={colorOf} />
          ))}
      </ol>
    </>
  )
}

export default function Summary({ m, cards, link, colorOf, onClose }) {
  const [level, setLevel] = useState(0)
  const [copied, setCopied] = useState('')
  const measure = useRef(null)
  const title = useRef(null)
  const field = useRef(null)

  // step down until everything fits on one page
  useEarly(() => {
    if (level < 3 && measure.current.scrollHeight > PAGE) setLevel(level + 1)
  }, [level, cards])

  useEffect(() => {
    window.scrollTo(0, 0)
    if (window.self === window.top) title.current?.focus({ preventScroll: true })
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Copied')
    } catch {
      field.current?.select()
      setCopied('Press Ctrl or Cmd and C to copy')
    }
  }

  return (
    <div className={s.summary}>
      <div className={s.bar}>
        <button type="button" className={s.plain} onClick={onClose}>
          Back to the board
        </button>
        <div className={s.share}>
          <input ref={field} readOnly dir="ltr" value={link} aria-label="Link to this summary" onFocus={(e) => e.target.select()} />
          <button type="button" className={s.plain} onClick={copy}>
            Copy link
          </button>
          <button type="button" className={s.solid} onClick={() => window.print()}>
            Print
          </button>
        </div>
        <p className={s.note} role="status">
          {copied || (level === 0 ? `${cards.length} ${cards.length === 1 ? 'card' : 'cards'} picked from the board, on one page.` : `${cards.length} cards picked from the board, shortened to fit one page.`)}
        </p>
      </div>
      <main className={s.sheet}>
        <Sheet m={m} cards={cards} level={level} colorOf={colorOf} titleRef={title} />
      </main>
      <div className={s.measure} aria-hidden="true" inert>
        <div ref={measure}>
          <Sheet m={m} cards={cards} level={level} colorOf={colorOf} />
        </div>
      </div>
    </div>
  )
}
