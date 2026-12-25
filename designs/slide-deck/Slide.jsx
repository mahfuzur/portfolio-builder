// One slide. The same component draws the slide on the stage and its thumbnail in the overview:
// everything inside is measured in the width of the card, so a thumbnail is the slide, only smaller.
import { useLayoutEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import { Career, Chart, Overlap } from './Diagrams'
import { longest, units } from './model'
import s from './slide-deck.module.css'

// links on the slide itself; in a thumbnail, which is a button, only their words
const Link = ({ thumb, href, children, ...rest }) => (thumb ? <span {...rest}>{children}</span> : <a href={href} {...rest}>{children}</a>)

export default function Slide({ slide, n, marks, name, shown, now, thumb, onGo, onRestart }) {
  const body = useRef(null)

  // Type sizes are chosen from the length of the words. If a slide still runs over, everything on it steps down.
  // On a phone the card grows instead, because its text may not go below 16px.
  useLayoutEffect(() => {
    const el = body.current
    if (!el) return
    const card = el.parentElement
    let gone = false
    let width = 0
    const fit = () => {
      if (gone || !el.clientWidth) return
      width = card.clientWidth
      let k = 1
      card.style.setProperty('--fit', '1')
      while (k > 0.5 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
        k -= 0.05
        card.style.setProperty('--fit', k.toFixed(2))
      }
    }
    fit()
    const watch = new ResizeObserver(() => card.clientWidth !== width && fit())
    watch.observe(card)
    document.fonts?.ready.then(fit)
    return () => {
      gone = true
      watch.disconnect()
    }
  }, [slide, now])

  const Title = thumb ? 'p' : slide.kind === 'title' ? 'h1' : 'h2'
  const id = thumb ? undefined : `slide-${n}-title`
  const size = (t) => ({ '--u': Math.max(1, longest(t)).toFixed(2) })
  const long = units(slide.title)
  const heading = (
    <Title id={id} className={s.title} data-long={long > 44 ? 3 : long > 26 ? 2 : long > 15 ? 1 : 0} style={size(slide.title)} dir="auto">
      {slide.title}
    </Title>
  )

  const last = slide.points.length - 1
  const points = (as = s.slots) =>
    slide.points.length > 0 &&
    (last === 0 ? (
      <p className={s.single} dir="auto">
        {slide.points[0]}
      </p>
    ) : (
      <ol className={as} data-n={slide.points.length}>
        {slide.points.map((p, i) => (
          <li key={i} data-on={i < shown || undefined} data-now={i === shown - 1 || undefined}>
            <b aria-hidden="true">{i + 1}</b>
            <span dir="auto">{p}</span>
          </li>
        ))}
      </ol>
    ))

  const facts = [
    slide.aside && <span key="a">{slide.aside}</span>,
    slide.place && (
      <span key="p" dir="auto">
        {slide.kind === 'job' && slide.url ? <Link thumb={thumb} href={slide.url}>{slide.place}</Link> : slide.place}
      </span>
    ),
    slide.when && <span key="w">{slide.when}</span>,
    slide.kind === 'project' && slide.url && (
      <Link key="u" thumb={thumb} href={slide.url} dir="ltr">
        {plainUrl(slide.url)}
      </Link>
    ),
  ].filter(Boolean)
  const factLine = facts.length > 0 && <div className={s.facts}>{facts}</div>

  const inside = {
    title: () => (
      <>
        <Title id={id} className={s.name} data-tight={Math.max(...slide.lines.map(units)) > 13 || undefined} style={{ '--u': Math.max(...slide.lines.map(units)).toFixed(2) }} dir="auto">
          {slide.lines.map((l, i) => (
            <span key={i} style={{ '--i': i }}>
              {l}
              {i < slide.lines.length - 1 && ' '}
            </span>
          ))}
        </Title>
        <div className={s.under}>
          {slide.label && (
            <p className={s.label} dir="auto">
              <mark>{slide.label}</mark>
            </p>
          )}
          {slide.line && (
            <p className={s.sentence} dir="auto">
              {slide.line}
            </p>
          )}
          {slide.where && (
            <p className={s.where} dir="auto">
              {slide.where}
            </p>
          )}
        </div>
      </>
    ),
    agenda: () => (
      <>
        {heading}
        <ol className={s.agenda} style={{ '--rows': slide.items.length }}>
          {slide.items.map((x) => {
            const row = (
              <>
                <b>{x.n}</b>
                <span dir="auto">{x.name}</span>
                <i aria-hidden="true">
                  {Array.from({ length: x.size }, (_, i) => (
                    <u key={i} />
                  ))}
                </i>
              </>
            )
            return (
              <li key={x.key}>
                {thumb ? (
                  <div>{row}</div>
                ) : (
                  <a href={`#slide-${x.n}`} aria-label={`Slide ${x.n}: ${x.name}`} onClick={(e) => onGo && (e.preventDefault(), onGo(x.n - 1))}>
                    {row}
                  </a>
                )}
              </li>
            )
          })}
        </ol>
      </>
    ),
    who: () => (
      <>
        {heading}
        {points(s.pillars)}
      </>
    ),
    how: () => (
      <>
        {heading}
        {points(s.stairs)}
      </>
    ),
    job: () => (
      <>
        <div className={s.head}>
          {heading}
          {factLine}
        </div>
        {points()}
        {slide.line && <Career line={slide.line} now={now} />}
      </>
    ),
    project: () => (
      <>
        <div className={s.head}>
          {heading}
          {factLine}
        </div>
        {points()}
        {slide.tags.length > 0 && <Overlap tags={slide.tags} />}
      </>
    ),
    older: () => (
      <>
        {heading}
        <ul className={s.older} data-many={slide.items.length > 4 || undefined}>
          {slide.items.map((x, i) => (
            <li key={i}>
              <b dir="auto">{x.name}</b>
              {(x.by || x.when) && (
                <span>
                  {x.by && <bdi>{x.by}</bdi>}
                  {x.by && x.when && ', '}
                  {x.when}
                </span>
              )}
            </li>
          ))}
        </ul>
        {slide.more > 0 && <p className={s.more}>and {slide.more} more in the notes</p>}
      </>
    ),
    chart: () => (
      <>
        {heading}
        <Chart rows={slide.rows} every={slide.every} now={now} on={shown > 0} />
      </>
    ),
    list: () => (
      <>
        {heading}
        <ul className={s.groups} data-n={slide.rows.length}>
          {slide.rows.map((r, i) => (
            <li key={i} dir="auto">
              <b>{r.name}</b>
              {r.keywords.slice(0, 5).map((k, j) => (
                <span key={j}>{k}</span>
              ))}
            </li>
          ))}
        </ul>
      </>
    ),
    study: () => (
      <>
        {heading}
        <ol className={s.study} data-n={slide.items.length}>
          {slide.items.map((e, i) => (
            <li key={i}>
              <p className={s.years} data-two={(e.from && e.to && e.from !== e.to) || undefined}>
                {e.from && e.from !== e.to && <span>{e.from}</span>}
                {e.to && <span>{e.to}</span>}
              </p>
              <b dir="auto">{e.title}</b>
              {e.by && <span dir="auto">{e.url ? <Link thumb={thumb} href={e.url}>{e.by}</Link> : e.by}</span>}
            </li>
          ))}
        </ol>
      </>
    ),
    thanks: () => (
      <>
        {heading}
        {slide.next && (
          <p className={s.next}>
            <mark>Next</mark> <bdi>{slide.next}</bdi>
          </p>
        )}
        {slide.links.length > 0 && (
          <ul className={s.links} data-many={slide.links.length > 4 || undefined}>
            {slide.links.map((l, i) => (
              <li key={i}>
                <Link thumb={thumb} href={l.href}>
                  <span dir="auto">{l.name}</span>
                  <b dir="ltr">{l.text}</b>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {onRestart && !thumb && (
          <button type="button" className={s.again} onClick={onRestart}>
            Start again
          </button>
        )}
      </>
    ),
  }[slide.kind]

  return (
    <div
      className={s.card}
      data-kind={slide.kind}
      data-single={slide.points.length === 1 || undefined}
      data-empty={slide.points.length === 0 || undefined}
      data-drawn={slide.tags?.length || slide.line ? '' : undefined}
      data-still={thumb || undefined}
    >
      <div className={s.band} aria-hidden="true">
        <ol>
          {marks.map((first, i) => (
            <li key={i} data-first={first || undefined} data-state={i + 1 === n ? 'here' : i + 1 < n ? 'past' : undefined} />
          ))}
        </ol>
        <span>{n}</span>
      </div>
      <div className={s.body} ref={body}>
        {inside()}
      </div>
      <div className={s.foot} aria-hidden="true">
        <bdi>{name}</bdi>
        <bdi>{slide.secName}</bdi>
      </div>
    </div>
  )
}
