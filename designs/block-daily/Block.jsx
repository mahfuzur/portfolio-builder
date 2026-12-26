// The blocks a page is built from. Each one is a rectangle of flat colour; the page plan says where it stands.
import { isLatin } from './model'
import s from './block.module.css'

const TONES = {
  lead: (sec) => sec.paint,
  accent: (sec) => sec.accent,
}

const script = (text) => (isLatin(text) ? undefined : 'other')

// A headline is not split inside a word, unless the word is so long that it would keep the headline small.
const breakable = (text) =>
  text.split(/([^\s\p{Pd}]{17,})/u).map((part, i) =>
    i % 2 ? (
      <span key={i} className={s.long}>
        {part}
      </span>
    ) : (
      part
    )
  )

// A plate holds one block in its place. Coloured plates lie over the keylines, white ones under them.
export function Plate({ id, place, paint, white, lead, open, onOpen, words, label, className = '', children }) {
  const style = { ...place, '--bg': white ? 'var(--paper)' : paint.bg, '--fg': white ? 'var(--ink)' : paint.fg }
  return (
    <article
      className={`${s.block} ${lead ? s.lead : ''} ${white ? s.white : ''} ${className}`}
      style={style}
      data-block={id}
      data-open={open ? '' : undefined}
    >
      {children}
      {onOpen && (
        <button type="button" className={s.more} data-more aria-expanded={open} onClick={() => onOpen(open ? null : id)}>
          {open ? words.close : words.open}
          <span className={s.sr}>: {label}</span>
        </button>
      )}
    </article>
  )
}

const Url = ({ link }) =>
  link && (
    <a className={s.url} href={link.href} data-item>
      {link.text}
    </a>
  )

function Body({ story }) {
  return (
    <>
      {story.deck && (
        <p className={s.deck} data-item>
          {story.deck}
        </p>
      )}
      {story.body.map((p, i) => (
        <p key={i} className={s.stand} data-item="text">
          {p}
        </p>
      ))}
      {story.points?.length > 0 && (
        <ul className={s.points}>
          {story.points.map((t, i) => (
            <li key={i} data-item>
              {t}
            </li>
          ))}
        </ul>
      )}
      {story.tags?.length > 0 && (
        <p className={s.tags} data-item>
          {story.tags.join(' / ')}
        </p>
      )}
      <Url link={story.link} />
    </>
  )
}

export function Story({ story, section, place, open, onOpen, words, device }) {
  const paint = TONES[story.tone]?.(section)
  const plate = { id: story.key, place, paint, white: !paint, lead: story.lead, className: story.equal ? s.equal : '', open, onOpen, words, label: story.title }

  if (story.kind === 'words')
    return (
      <Plate {...plate}>
        <div className={s.in} data-in>
          <h3 className={story.kicker ? s.family : s.sr}>{story.title}</h3>
          <ul className={`${s.head} ${s.list}`} data-from={story.lead ? 1 : 2} data-step={story.lead ? 2 : 3}>
            {story.list.map((w, i) => (
              <li key={i} data-script={script(w)}>
                {breakable(w)}
              </li>
            ))}
          </ul>
        </div>
      </Plate>
    )

  const isName = story.kind === 'name'
  const Head = isName ? 'h1' : section.key === 'profile' ? 'h2' : 'h3'
  return (
    <Plate {...plate}>
      {device && <span className={`${s.device} ${s[device]}`} style={{ '--shape': section.accent.bg }} data-device aria-hidden="true" />}
      <div className={`${s.in} ${device ? s.besideDevice : ''}`} data-in>
        {story.kicker && <p className={s.kicker}>{story.kicker}</p>}
        <Head
          className={`${s.head} ${isName ? s.name : ''}`}
          data-from={story.lead ? 0 : 2}
          data-step={story.lead ? 1 : 3}
          data-name={isName ? '' : undefined}
          data-script={script(story.title)}
        >
          {isName
            ? story.title.split(/\s+/).map((w, i) => (
                <span key={i} className={s.word}>
                  {breakable(w)}{' '}
                </span>
              ))
            : breakable(story.title)}
        </Head>
        <div className={s.flow}>
          <Body story={story} />
        </div>
      </div>
    </Plate>
  )
}

// the yellow strip: short sentences
export const Strip = ({ facts, paint, ...rest }) => (
  <Plate {...rest} id="s" paint={paint} label={rest.words.short} className={s.strip}>
    <div className={s.in} data-in>
      <h2 className={s.kicker}>{rest.words.short}</h2>
      <ul className={`${s.head} ${s.facts}`} data-from="3" data-step="4">
        {facts.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </div>
  </Plate>
)

// the black block, on every page
export const Index = ({ name, links, Heading = 'h3', ...rest }) => (
  <Plate {...rest} id="X" paint={{ bg: 'var(--ink)', fg: 'var(--paper)' }} label={name} className={s.index}>
    <div className={s.in} data-in>
      <Heading className={s.kicker}>{name}</Heading>
      <ul className={`${s.head} ${s.links}`} data-from="2" data-step="4">
        {links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <b>{l.label}</b>
              <span>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </Plate>
)

// the stories past the seventh, as a list of headlines that opens into short reports
export function More({ stories, open, ...rest }) {
  const { words } = rest
  return (
    <Plate {...rest} id="M" white open={open} label={words.count.replace('{n}', stories.length)} className={s.rest}>
      <div className={s.in} data-in>
        <p className={s.kicker}>{words.more}</p>
        <h3 className={s.head} data-from="3" data-step="3">
          {words.count.replace('{n}', stories.length)}
        </h3>
        <ul className={s.flow}>
          {stories.map((x) => (
            <li key={x.key} data-item>
              <h4>
                {x.kicker && <span>{x.kicker}</span>} {x.title}
              </h4>
              <div className={s.report} data-report>
                {x.kind === 'words' ? x.list.join(', ') !== x.title && <p className={s.stand}>{x.list.join(', ')}</p> : <Body story={x} />}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Plate>
  )
}

export function Ornament({ kind, section, initial, place }) {
  return (
    <div className={`${s.block} ${s.ornament}`} style={{ ...place, '--bg': section.accent.bg, '--fg': section.accent.fg, '--shape': section.paint.bg }} aria-hidden="true">
      {kind === 'initial' ? (
        <span className={s.initial} data-script={script(initial)}>
          {initial}
        </span>
      ) : (
        <span className={s.quarters} />
      )}
    </div>
  )
}
