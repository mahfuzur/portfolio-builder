import { useEffect, useMemo, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import Clock from './Clock'
import { fonts } from './fonts'
import Mobile from './Mobile'
import { build, palette } from './model'
import Picture, { Brushes, Shape } from './Picture'
import { register } from './register'
import s from './mid.module.css'

const FORMS = ['kidney', 'palette', 'boomerang', 'pebble']

function Head({ sec }) {
  return (
    <h2 className={s.head}>
      <span className={sec.plainWord ? s.boldWord : s.script} style={{ '--length': sec.length }} aria-hidden="true">
        {sec.word}
      </span>
      <span className={s.headName}>{sec.head}</span>
    </h2>
  )
}

const Lines = ({ lines }) => {
  const text = lines.filter((x) => !x.point)
  const points = lines.filter((x) => x.point)
  return (
    <>
      {text.map((x, i) => (
        <p key={i} dir="auto">
          {x.text}
        </p>
      ))}
      {points.length > 0 && (
        <ul>
          {points.map((x, i) => (
            <li key={i} dir="auto">
              {x.text}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// A story is always in the page. With scripts it is seen once its picture is; without, it is simply printed.
function Story({ id, story, asks, name, door }) {
  return (
    <div className={s.story} id={id}>
      <svg className={s.cue} viewBox="0 0 90 24" aria-hidden="true" focusable="false">
        <path d="M2 13Q20 9 42 13T64 12M78 3L80 10L87 12L80 14L78 21L76 14L69 12L76 10Z" />
      </svg>
      <div className={s.told}>
        {asks && <p className={s.asks}>{asks}</p>}
        <Lines lines={story.shown} />
        {story.keywords.length > 0 && (
          <p className={s.keywords} dir="auto">
            {story.keywords.join(', ')}
          </p>
        )}
        {story.rest.length > 0 && (
          <details>
            <summary>Read the rest</summary>
            <Lines lines={story.rest} />
          </details>
        )}
        {story.url && (
          <a className={s.link} href={story.url} aria-label={`${name}: ${plainUrl(story.url)}`}>
            <span>{plainUrl(story.url)}</span>
          </a>
        )}
      </div>
      {door && <span className={s.door} data-door="" aria-hidden="true" />}
    </div>
  )
}

const Sub = ({ item }) => (
  <>
    {item.sub && (
      <p className={s.sub} dir="auto">
        {item.url ? (
          <a className={s.link} href={item.url}>
            <span>{item.sub}</span>
          </a>
        ) : (
          item.sub
        )}
      </p>
    )}
    {item.when && <p className={s.when}><bdi dir="ltr">{item.when}</bdi></p>}
  </>
)

// One vignette: what is always said on one side, the picture on the other, its story underneath.
function Block({ item, start, n, head }) {
  const id = item.story ? `mc-${item.key}` : undefined
  const name = item.intro ? item.asks : [item.title, item.sub].filter(Boolean).join(', ')
  const long = [item.title, item.sub].some((t) => (t || '').split(/[\s-]+/).some((w) => w.length > 13))
  return (
    <article className={s.block} data-host="" data-start={start} data-even={n % 2 ? '' : undefined} data-head={head ? '' : undefined} data-long={long || undefined} data-intro={item.intro ? '' : undefined}>
      <div className={s.words}>
        {head}
        {item.intro ? (
          <div className={s.intro}>
            <Lines lines={item.intro.shown} />
            {item.intro.rest.length > 0 && (
              <details>
                <summary>Read the rest</summary>
                <Lines lines={item.intro.rest} />
              </details>
            )}
          </div>
        ) : (
          <>
            <h3 dir="auto">{item.title}</h3>
            <Sub item={item} />
          </>
        )}
      </div>
      <Picture object={item.object} n={n} name={name} story={id} backdrop={FORMS[n % 4]} className={s.side} />
      {item.story && <Story id={id} story={item.story} asks={item.asks} name={item.title} />}
    </article>
  )
}

function Shelf({ items }) {
  return (
    <ul className={s.shelf}>
      {items.map((p, i) => {
        const id = p.story ? `mc-${p.key}` : undefined
        return (
          <li key={p.key} className={s.cell} data-host="" data-wide="">
            <Picture object={p.object} n={i + 5} name={p.title} story={id} className={s.stood} />
            <div className={s.board} aria-hidden="true" />
            <div className={s.label}>
              <h3 dir="auto">{p.title}</h3>
              {p.when && <p className={s.when}><bdi dir="ltr">{p.when}</bdi></p>}
            </div>
            {p.story && <Story id={id} story={p.story} name={p.title} door />}
          </li>
        )
      })}
    </ul>
  )
}

function Frames({ items }) {
  return (
    <ul className={s.frames}>
      {items.map((j, i) => {
        const id = j.story ? `mc-${j.key}` : undefined
        return (
          <li key={j.key} data-host="" data-wide="" data-card={j.story ? '' : undefined}>
            <Picture object={j.object} n={i + 9} name={[j.title, j.sub].filter(Boolean).join(', ')} story={id} className={s.framed} />
            <h3 dir="auto">{j.title}</h3>
            <Sub item={j} />
            {j.story && <Story id={id} story={j.story} name={j.title} />}
          </li>
        )
      })}
    </ul>
  )
}

function Contact({ links, start, head }) {
  return (
    <div className={`${s.block} ${s.ring}`} data-host="" data-start={start} data-intro="">
      <div className={s.words}>
        {head}
        <div className={s.pad}>
          <ul>
            {links.map(([label, text, href], i) => (
              <li key={i}>
                <a href={href}>
                  <span className={s.padLabel}>{label}</span>
                  <span className={s.padText} dir="auto">{text}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Picture object="telephone" n={3} backdrop="kidney" className={s.side} />
    </div>
  )
}

export default function MidCentury({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings), [settings])
  const root = useRef(null)

  useEffect(() => register(root.current), [m])

  // the page behind the design takes its colour, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--cream')
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  let n = 0 // pictures so far, for their own drift and for the turn of sides on a phone
  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={m.dir} style={colors}>
      <Brushes />
      <noscript>
        <style>{`.${s.hands}{display:none}`}</style>
      </noscript>

      <header className={s.hero} id="mc-top">
        <Shape form="boomerang" fill="mustard" className={s.shapeA} />
        <Shape form="pebble" fill="tomato" className={s.shapeC} />
        <div className={s.title}>
          <h1 className={m.size.long ? s.longName : undefined} style={{ '--longest': m.size.longest }} dir="auto">
            {m.name}
          </h1>
          {m.sentence && (
            <p className={s.sentence} dir="auto">
              {m.sentence}
            </p>
          )}
          {m.line.length > 0 && (
            <p className={s.trade}>
              {m.line.map((x, i) => (
                <span key={i} dir="auto">
                  {x}
                </span>
              ))}
            </p>
          )}
          {m.sections.length > 1 && (
            <nav aria-label="Sections">
              <ul>
                {m.sections.map((x) => (
                  <li key={x.id}>
                    <a className={s.link} href={`#mc-${x.id}`}>
                      <span>{x.head}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        <div className={s.clockSide} data-host="">
          <Shape form="kidney" fill="teal" className={s.shapeB} />
          <div className={s.pic} data-pic="" style={{ '--period': '10.6s', '--delay': '-2s' }}>
            <div className={s.drift}>
              <div className={s.lean}>
                <Clock />
              </div>
            </div>
          </div>
        </div>
        <p className={s.hint} dir="auto">
          <span className={s.forPointer}>Bring the pointer near a picture and it comes into register.</span>
          <span className={s.forTouch}>Pictures come into register in the middle of the screen.{m.stories && ' Tap one to hold its story.'}</span>
        </p>
      </header>

      <main>
        {m.sections.map((x) => {
          const head = <Head sec={x} />
          return (
            <section key={x.id} id={`mc-${x.id}`} className={s.section} data-kind={x.id}>
              {x.id === 'projects' || x.id === 'skills' ? (
                <>
                  <div className={s.over} data-start={x.start}>
                    {head}
                  </div>
                  {x.id === 'projects' ? (
                    <Shelf items={x.items} />
                  ) : (
                    <>
                      <Shape form="kidney" fill="mustard" className={s.shapeD} />
                      <Mobile arms={x.items} />
                    </>
                  )}
                </>
              ) : x.id === 'contact' ? (
                <Contact links={x.items} start={x.start} head={head} />
              ) : (
                x.items.map((item, i) => <Block key={item.key} item={item} n={n++} start={(x.start + i) % 3} head={i ? null : head} />)
              )}
              {x.frames.length > 0 && <Frames items={x.frames} />}
            </section>
          )
        })}
      </main>

      {m.sections.length > 1 && (
        <footer className={s.foot}>
          <a className={s.link} href="#mc-top">
            <span>Back to the clock</span>
          </a>
        </footer>
      )}
    </div>
  )
}
