import { useEffect, useRef } from 'react'
import { draw, wipe } from './pictures'
import { setLines } from './type'
import { host } from '../../lib/format'
import s from './cover-story.module.css'

// The box a headline may fill, as parts of the window: [width, height, most lines].
// A spread's headline is wider than its page, so it always crosses the gutter.
const BOXES = {
  spread: { cover: [1, 0.65, 3], feature: [0.58, 0.42, 4], bare: [0.6, 0.6, 4], letter: [0.58, 0.24, 3], small: [0.52, 0.17, 2], back: [0.62, 0.62, 7] },
  tablet: { cover: [1, 0.6, 3], feature: [0.88, 0.25, 4], bare: [0.9, 0.34, 4], letter: [0.88, 0.115, 2], small: [0.88, 0.085, 2], back: [0.88, 0.42, 7] },
  phone: { cover: [1, 0.56, 3], feature: [0.9, 0.2, 4], bare: [0.9, 0.32, 4], letter: [0.9, 0.1, 2], small: [0.9, 0.085, 2], back: [0.9, 0.4, 7] },
}
// The name runs off the page: this much of its longest line is cut, half at each edge. The stylesheet repeats the half.
const BLEED = 0.18
// Scripts with marks above and below the line need more room between lines.
const TALL = /[\u0590-\u08ff\u0900-\u0eff\ufb1d-\ufdff\ufe70-\ufefc]/
const LEADING = { cover: 0.77, others: 0.88 }

export function Headline({ as: Tag = 'h2', id, text, role, view, number, focusRef, high }) {
  const [w, most, max] = BOXES[view.mode][role]
  const h = Math.min(most, high || 1)
  const leading = TALL.test(text) ? 1.12 : role === 'cover' ? LEADING.cover : LEADING.others
  const { lines, em } = setLines(text, { ratio: (w * view.w) / (h * view.h), max, leading, bleed: role === 'cover' ? BLEED : 0, width: view.width })
  const style = { '--em': em.toFixed(3), '--n': lines.length, '--lead': leading }
  const size = Math.min((w * view.w) / em, (h * view.h) / (lines.length * leading), 0.34 * view.h)
  // on a left page: whether it reaches the gutter from the margin, or has to be pushed there
  const reaches = em * size > (w - 0.09) * view.w
  if (view.live) Object.assign(style, { '--hw': `${Math.round(w * view.w)}px`, '--hh': `${Math.round(h * view.h)}px` })
  return (
    <Tag id={id} ref={focusRef} tabIndex={-1} data-reaches={reaches ? '' : undefined} className={role === 'cover' ? s.name : s.headline} style={style}>
      <span className={s.unseen}>{number} </span>
      {lines.map((l, i) => (
        <span key={i} className={s.line} data-line="">
          {l}
          {i < lines.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  )
}

export function Picture({ spec, near, view, look, className = '' }) {
  const ref = useRef(null)
  const key = JSON.stringify(spec)
  useEffect(() => {
    const c = ref.current
    if (!near || !view.live) return
    const at = c.getBoundingClientRect()
    const lines = [...c.closest('section').querySelectorAll('[data-line]')].map((el) => {
      const r = el.getBoundingClientRect()
      return [r.left - at.left - 14, r.top - at.top, r.right - at.left + 14, r.bottom - at.top]
    })
    draw(c, JSON.parse(key), { ...look, lines, family: getComputedStyle(c).fontFamily })
    return () => wipe(c)
  }, [near, key, look, view.live, view.w, view.h, view.fonts])
  return (
    <div className={`${s.pic} ${className}`} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}

// The size at which so many characters fill an area.
const fill = (chars, area, min, max) => Math.round(Math.min(max, Math.max(min, Math.sqrt(area / (chars * 0.62)))))

function Block({ x, spread }) {
  const at = { 'data-b': x.b, 'data-start': x.start }
  switch (x.t) {
    case 'h':
      return <h3 {...at} className={s.crosshead}>{x.text}</h3>
    case 'p':
      return <p {...at} className={x.start ? s.runOn : undefined}>{x.text}</p>
    case 'li':
      return <p {...at} className={`${s.note} ${x.start ? s.runOn : ''}`}>{x.text}</p>
    case 'sign':
      return (
        <p {...at} className={s.sign}>
          <span>{x.name}</span>
          {x.label && <small>{x.label}</small>}
        </p>
      )
    case 'entry':
      return (
        <a {...at} className={s.entry} href={`#${x.to}`}>
          <span className={s.entryNo}>{spread.pageOf(x.to)}</span>
          <span className={s.entryTitle}>{x.title}</span>
          <small>{[x.section, x.when].filter(Boolean).join(', ')}</small>
        </a>
      )
    case 'school':
      return <School {...at} x={x} />
    case 'job':
      return (
        <div {...at} className={s.job}>
          <bdi className={s.jobWhen}>{x.when}</bdi>
          <div>
            <h3>{x.url ? <a href={x.url}>{x.name}</a> : x.name}</h3>
            {x.position && <p>{x.position}</p>}
            {x.summary && <p className={s.jobText}>{x.summary}</p>}
          </div>
        </div>
      )
    case 'skill': {
      // the group's label stays on one line with the first word after it
      const [first, ...rest] = x.text.split(' ')
      return (
        <span {...at} className={`${s.skill} ${s[`w${x.weight}`]}`}>
          {x.label ? (
            <>
              <span className={s.held}>
                <small>{x.label}</small> {first}
              </span>{' '}
              {rest.join(' ')}
            </>
          ) : (
            x.text
          )}{' '}
        </span>
      )
    }
    default:
      return null
  }
}

function School({ x, ...rest }) {
  const first = x.study || x.school
  return (
    <div {...rest} className={s.school}>
      <strong>{x.url ? <a href={x.url}>{first}</a> : first}</strong>
      <span>{[x.study && x.school, x.when].filter(Boolean).join(', ')}</span>
    </div>
  )
}

const Blocks = ({ spread, className = '', style }) => (
  <div className={`${s.body} ${className}`} style={style} data-body="">
    {spread.blocks.map((x) => (
      <Block key={x.b} x={x} spread={spread} />
    ))}
  </div>
)

const Runner = ({ issue, spread }) => (
  <p className={s.runner}>
    <span>{spread.story.section}{spread.k > 0 && ', continued'}</span>
    <span>{issue.name}</span>
  </p>
)

function Caption({ spread }) {
  const { caption, link } = spread.story
  if (spread.k > 0 || (!caption.length && !link)) return null
  return (
    <div className={s.caption}>
      {caption.map((c, i) => (
        <bdi key={i}>{c}</bdi>
      ))}
      {link && <a href={link}>{host(link)}</a>}
    </div>
  )
}

function Cover({ issue, spread, view, head, dateline, picture }) {
  const { teasers } = spread.story
  return (
    <>
      {picture}
      <div className={s.strip}>
        <p className={s.stripName}>
          <strong>{issue.name}</strong>
          {issue.label && <span>{issue.label}</span>}
        </p>
        <p className={s.stripIssue}>
          <strong>{dateline.number}</strong>
          <span>{dateline.season}</span>
        </p>
        {issue.opening && <p className={s.stripLine}>{issue.opening}</p>}
      </div>
      <div className={s.masthead}>
        <Headline {...head} as="h1" role="cover" text={issue.name} view={view} />
      </div>
      {teasers.length > 0 && (
        <ul className={s.teasers}>
          {teasers.map((t) => (
            <li key={t.to}>
              <a href={`#${t.to}`}>
                <strong>{t.title}</strong>
                <small>
                  {t.line && <span>{t.line}</span>}
                  <span>{spread.pageOf(t.to)}</span>
                </small>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Contents({ issue, spread, view, head, picture }) {
  const { story, k, blocks } = spread
  // the rows share the height there is; past a point they take two columns instead
  const count = story.blocks.length
  const [top, least, most] = { spread: [0.17, 34, 72], tablet: [0.3, 48, 90], phone: [0.29, 48, 70] }[view.mode]
  const room = (view.h * (1 - top) - 190 - (story.schools.length ? 34 + 52 * story.schools.length : 0)) / count
  const tight = view.mode !== 'phone' && room < least
  const row = Math.round(Math.min(most, Math.max(least, tight ? 38 : room)))
  return (
    <>
      {picture}
      <div className={s.leaf} />
      <div className={s.text}>
        <Runner issue={issue} spread={spread} />
        <Headline {...head} role="small" text={k ? 'Contents, continued' : 'Contents'} view={view} />
        <Blocks spread={{ ...spread, blocks }} className={`${s.entries} ${tight ? s.tight : ''}`} style={{ '--row': `${row}px` }} />
        {k === 0 && story.schools.length > 0 && (
          <div className={s.schools}>
            <h3>Education</h3>
            <div>
              {story.schools.map((x, i) => (
                <School key={i} x={x} />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function Story({ issue, spread, view, head, picture }) {
  const { story, k, blocks } = spread
  const bare = !story.blocks.length
  const quote = k === 0 && story.quote
  const role = k ? 'small' : story.kind === 'letter' ? 'letter' : story.kind === 'previously' ? 'small' : bare ? 'bare' : 'feature'
  // the quote may fill the plain part of its page
  const area = { spread: [0.4, 0.42], tablet: [0.86, 0.26], phone: [0.88, 0.25] }[view.mode]
  const size = quote && view.live ? fill(quote.length, area[0] * view.w * area[1] * view.h, 19, view.mode === 'spread' ? 74 : 64) : undefined
  return (
    <>
      {picture}
      {quote && (
        <blockquote className={s.quote} style={size && { fontSize: size }}>
          <p data-line="">{quote}</p>
        </blockquote>
      )}
      <div className={s.leaf} />
      <div className={`${s.text} ${bare ? s.bare : ''}`}>
        <Runner issue={issue} spread={spread} />
        <Headline {...head} role={role} text={k ? `${story.title}, continued` : story.title} view={view} />
        {(story.stand && k === 0) && <p className={s.stand}>{story.stand}</p>}
        <div className={s.cols}>
          <Caption spread={spread} />
          {blocks.length > 0 && <Blocks spread={spread} className={story.kind === 'previously' ? s.jobs : ''} />}
        </div>
      </div>
    </>
  )
}

function Portfolio({ spread, head, picture }) {
  const { story, k, blocks } = spread
  const { number, focusRef, id } = head
  const long = story.title.length > 34 ? s.titleLong : ''
  return (
    <>
      {picture}
      <div className={s.panel} data-on={spread.spec.reverse ? 'ink' : 'paper'}>
        <p className={s.runner}>
          <span>{story.section}{k > 0 && ', continued'}</span>
        </p>
        <h2 id={id} ref={focusRef} tabIndex={-1} className={`${s.title} ${long}`}>
          <span className={s.unseen}>{number} </span>
          {story.title}
          {k > 0 && ', continued'}
        </h2>
        {blocks.length > 0 && <Blocks spread={spread} />}
        <Caption spread={spread} />
      </div>
    </>
  )
}

const SMALLEST = 21
function Index({ issue, spread, view, head }) {
  const { story, blocks, k } = spread
  const chars = story.blocks.reduce((n, b) => n + b.text.length + 3 + b.label.length * 0.4, 0)
  const [aw, ah] = { spread: [0.92, 0.5], tablet: [0.88, 0.62], phone: [0.88, 0.68] }[view.mode]
  const size = view.live ? Math.max(SMALLEST, fill(chars * 0.86, aw * view.w * ah * view.h, SMALLEST, Math.min(104, view.w * 0.1)) * spread.shrink) : undefined
  return (
    <div className={s.index}>
      <Runner issue={issue} spread={spread} />
      <Headline {...head} role={k ? 'small' : 'letter'} text={k ? 'Index, continued' : 'Index'} view={view} />
      <Blocks spread={{ ...spread, blocks }} className={s.skills} style={size && { fontSize: size }} />
    </div>
  )
}

// A shop barcode whose bars are the letters of the name.
function Barcode({ text, number }) {
  const bars = []
  let x = 0
  for (const ch of [...text].slice(0, 40)) {
    const c = ch.codePointAt(0)
    for (let i = 0; i < 3; i++) {
      const w = 1 + ((c >> (i * 2)) & 3) * 0.7
      bars.push(<rect key={x} x={x} y="0" width={w} height="48" />)
      x += w + 1 + ((c >> i) & 1)
    }
  }
  return (
    <div className={s.barcode} aria-hidden="true">
      <svg viewBox={`0 0 ${x} 48`} preserveAspectRatio="none">{bars}</svg>
      <span>{number}</span>
    </div>
  )
}

function Back({ issue, spread, view, head, dateline, picture }) {
  const { story } = spread
  // the line on the back takes the height that the links and the colophon leave
  const rows = story.links.length > 5 && view.mode !== 'phone' ? Math.ceil(story.links.length / 2) : story.links.length
  const foot = view.mode === 'spread' ? Math.max(rows * 47, rows ? 158 : 70) + 116 : rows * 50 + (view.mode === 'phone' ? 230 : 210)
  const high = view.live ? Math.max(0.16, (view.h - foot - 100) / view.h) : undefined
  return (
    <>
      {picture}
      <div className={s.backText}>
        {story.kicker && <p className={s.kicker}>{story.kicker}</p>}
        <Headline {...head} role="back" high={high} text={story.title} view={view} />
        <div className={`${s.foot} ${rows ? '' : s.alone}`}>
          {story.links.length > 0 && (
            <ul className={`${s.links} ${rows < story.links.length ? s.linksTwo : ''}`}>
              {story.links.map((l, i) => (
                <li key={i}>
                  <a href={l.href}>
                    <small>{l.what}</small>
                    <span>{l.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className={s.colophon} dir="ltr">
            <p>
              {issue.name}. {[dateline.number, dateline.season].filter(Boolean).join(', ')}. {spread.total} pages, set in DM Serif Display and Work Sans. Each picture is drawn from the words of its own headline: a disc or a slab for every word, a bar for every letter, a step for each letter of the longest word.
            </p>
            <Barcode text={issue.name} number={`${dateline.number} ${dateline.season}`} />
          </div>
        </div>
      </div>
    </>
  )
}

export const SPREADS = { cover: Cover, contents: Contents, letter: Story, feature: Story, previously: Story, portfolio: Portfolio, index: Index, back: Back }
