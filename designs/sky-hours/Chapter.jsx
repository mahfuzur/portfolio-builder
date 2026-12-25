// The words of one hour. Every chapter and every entry is in the page all the time; the ones that are not open are only
// taken out of sight, so a screen reader or a page without scripts still has them all, in order.
import { useEffect, useRef } from 'react'
import s from './sky-hours.module.css'

// Text that scrolls inside its hour when it is too long, fading where it goes on
function Scroll({ children, mark, label }) {
  const ref = useRef(null)
  useEffect(() => {
    const box = ref.current
    const look = () => {
      const long = box.scrollHeight > box.clientHeight + 2
      box.toggleAttribute('data-above', long && box.scrollTop > 3)
      box.toggleAttribute('data-below', long && box.scrollTop + box.clientHeight < box.scrollHeight - 3)
      if (long) box.tabIndex = 0
      else box.removeAttribute('tabindex')
    }
    const size = new ResizeObserver(look)
    size.observe(box)
    size.observe(box.firstElementChild)
    box.addEventListener('scroll', look, { passive: true })
    return () => {
      size.disconnect()
      box.removeEventListener('scroll', look)
    }
  }, [])
  useEffect(() => {
    ref.current.scrollTop = 0
  }, [mark])
  return (
    <div ref={ref} className={s.scroll} role="group" aria-label={label}>
      <div>{children}</div>
    </div>
  )
}

const Title = ({ item }) => (item.url ? <a href={item.url}>{item.title}</a> : item.title)

const Body = ({ item }) => (
  <>
    <h3 dir="auto">
      <Title item={item} />
    </h3>
    {(item.by || item.when) && (
      <p className={s.meta}>
        {item.by && <span dir="auto">{item.by}</span>}
        {item.when && <span className={s.when} dir="ltr">{item.when}</span>}
      </p>
    )}
    {item.text.map((t, i) => (
      <p key={i} dir="auto">
        {t}
      </p>
    ))}
    {item.points.length > 0 && (
      <ul className={s.points}>
        {item.points.map((t, i) => (
          <li key={i} dir="auto">
            {t}
          </li>
        ))}
      </ul>
    )}
  </>
)

const Notes = ({ notes }) =>
  notes.map(([title, text]) => (
    <div key={title} className={s.entry}>
      <h3>{title}</h3>
      {text.map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
    </div>
  ))

export default function Chapter({ stop, model, on, pick, setPick, onEnter, ink, live, hours }) {
  const about = stop.kind === 'about'
  const many = stop.kind === 'pick' && stop.items.length > 1
  const go = (by) => setPick(stop.id, (pick + by + stop.items.length) % stop.items.length)
  return (
    <section id={stop.id} className={s.chapter} data-on={on ? '' : undefined} data-kind={stop.kind} style={{ '--ink': ink }} aria-labelledby={`${stop.id}-title`} onFocusCapture={onEnter}>
      <div className={s.text}>
        {about ? (
          <>
            <h1 id={`${stop.id}-title`} dir="auto" style={{ '--wide': `${model.size.wide}px`, '--narrow': `${model.size.narrow}px` }}>
              {model.name}
            </h1>
            {(model.line.length > 0 || stop.lede || stop.text.length > 0) && (
              <Scroll label={`About ${model.name}`}>
                {model.line.length > 0 && (
                  <p className={s.line}>
                    {model.line.map((t, i) => (
                      <span key={i} dir="auto">
                        {t}
                      </span>
                    ))}
                  </p>
                )}
                {stop.lede && (
                  <p className={s.lede} dir="auto">
                    {stop.lede}
                  </p>
                )}
                {stop.text.map((t, i) => (
                  <p key={i} dir="auto">
                    {t}
                  </p>
                ))}
              </Scroll>
            )}
            {hours > 1 && <p className={s.hint}><bdi dir="ltr">Drag the sun to move the day, or press an hour below.</bdi></p>}
          </>
        ) : (
          <>
            <p className={s.hour}>{stop.spoken}</p>
            <h2 id={`${stop.id}-title`}>
              {stop.title}
              {stop.part && <span className={s.sr}>{stop.part}</span>}
            </h2>
            {(stop.items?.length > 0 || stop.notes?.length > 0) && (
              <Scroll mark={pick} label={stop.title}>
                {(stop.items || []).map((item, i) => (
                  <article key={i} className={`${s.entry} ${many ? s.one : ''}`} data-out={live && many && i !== pick ? '' : undefined} onFocusCapture={() => many && i !== pick && setPick(stop.id, i)}>
                    <Body item={item} />
                  </article>
                ))}
                {stop.notes && <Notes notes={stop.notes} />}
              </Scroll>
            )}
            {many && (
              <div className={s.pager}>
                <button type="button" onClick={() => go(-1)} aria-label={`Previous ${stop.one}`}>
                  <Arrow back />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={`Next ${stop.one}`}>
                  <Arrow />
                </button>
                <span dir="ltr">
                  {stop.before + pick + 1} of {stop.total}
                </span>
                <span className={s.sr} role="status">
                  {on ? stop.items[pick].title : ''}
                </span>
              </div>
            )}
          </>
        )}
      </div>
      {stop.links?.length > 0 && (
        <ul className={s.links}>
          {stop.links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                {l.kind && <span>{l.kind}</span>}
                <b dir="auto">{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Arrow({ back }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" data-back={back ? '' : undefined}>
      <path d="M4 12H19M13 6L19 12L13 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
