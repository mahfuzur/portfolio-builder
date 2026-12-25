import { memo, useMemo } from 'react'
import { plainUrl } from '../../lib/format'
import { emblem } from './emblem'
import { dirOf, fit, spoken } from './set'
import s from './card.module.css'

const TONE = { 0: s.t0, 1: s.t1, 2: s.t2, 3: s.t3, 4: s.t4, a: s.ga, b: s.gb }

export const Emblem = memo(function Emblem({ text, size, whole, className }) {
  const shapes = useMemo(() => emblem(text, size, whole), [text, size, whole])
  return (
    <svg className={className} viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {shapes.map(([points, tone], i) => (
        <polygon key={i} points={points} className={TONE[tone]} />
      ))}
    </svg>
  )
})

// The bar: length is months, against the longest in the set, with a tick for every year.
function TimeBar({ time, scale }) {
  const ticks = []
  for (let m = scale.step; m < scale.longest; m += scale.step) ticks.push(m)
  return (
    <div className={s.time}>
      <p>
        <span>Time</span> <b dir="ltr">{spoken(time)}</b>
      </p>
      <div className={s.track} aria-hidden="true">
        <i style={{ inlineSize: `${(time.n / scale.longest) * 100}%` }} />
        {ticks.map((m) => (
          <u key={m} style={{ insetInlineStart: `${(m / scale.longest) * 100}%` }} />
        ))}
        <em />
      </div>
    </div>
  )
}

export function Front({ card, scale }) {
  const time = scale.time.get(card.id)
  const size = useMemo(() => [fit(card.title, 18, 2, 3.1, 1.5), fit(card.title, 18.4, 3, 3.2, 2.3)], [card.title])
  return (
    <div className={s.front}>
      <div className={s.panel}>
        <div className={s.window}>
          <Emblem text={`${card.title} ${card.sub}`} className={s.emblem} />
          <span className={s.glare} />
        </div>
        <p className={s.kind}>{card.label}</p>
        <p className={s.no}>
          <span dir="ltr">
            <b>{card.no}</b>/{card.of}
          </span>
        </p>
        <div className={s.words}>
          <h3 className={s.title} dir={card.dir} style={{ '--size': `${size[0]}em`, '--mini': `${size[1]}em` }}>
            {card.title}
          </h3>
          {card.sub && (
            <p className={s.sub} dir={dirOf(card.sub)}>
              {card.sub}
            </p>
          )}
          {card.blurb && (
            <p className={s.blurb} dir={dirOf(card.blurb)}>
              {card.blurb}
            </p>
          )}
          {time && <TimeBar time={time} scale={scale} />}
          {card.facts.length > 0 && (
            <dl className={s.facts}>
              {card.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd dir="auto">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  )
}

export function Back({ card, live = true }) {
  const tab = live ? undefined : -1
  return (
    <div className={s.back}>
      <div className={s.panel}>
        <div className={s.head}>
          <p className={s.headNo}>{card.no}</p>
          <div>
            <p className={s.headTitle} dir={card.dir}>
              {card.title}
            </p>
            {(card.sub || card.years) && (
              <p className={s.headSub}>
                {card.sub && <bdi>{card.sub}</bdi>}
                {card.sub && card.years && ', '}
                {card.years && (
                  <bdi dir="ltr" className={s.years}>
                    {card.years}
                  </bdi>
                )}
              </p>
            )}
          </div>
        </div>
        <div className={s.story} data-story>
          {card.back.map((part, i) => (
            <div key={i} className={s.part}>
              {part.head && <h4>{part.head}</h4>}
              {part.text?.map((t, j) => (
                <p key={j} dir={dirOf(t)}>
                  {t}
                </p>
              ))}
              {part.items && (
                <ul>
                  {part.items.map((t, j) => (
                    <li key={j} dir={dirOf(t)}>
                      {t}
                    </li>
                  ))}
                </ul>
              )}
              {part.links && (
                <ul className={s.links}>
                  {part.links.map((l) => (
                    <li key={l.href}>
                      <a href={l.href} tabIndex={tab}>
                        <span>{l.name}</span>
                        <b dir="ltr">{l.text}</b>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {card.url && (
            <p className={s.part}>
              <a className={s.url} href={card.url} tabIndex={tab}>
                {plainUrl(card.url)}
              </a>
            </p>
          )}
          <div className={s.rest}>
            <Emblem text={`${card.title} ${card.sub}`} className={s.emblem} />
          </div>
        </div>
      </div>
    </div>
  )
}

// One card. `turned` lifts it off the table and shows its back.
export const Card = memo(function Card({ card, scale, turned, pose, where, onTurn, onMark }) {
  const mark = scale.time.get(card.id)?.n
  return (
    <article
      className={s.card}
      data-card={card.id}
      data-kind={card.kind}
      data-where={where}
      data-turned={turned || undefined}
      data-foil={card.foil || undefined}
      style={{ '--lean': `${card.lean}deg`, ...pose }}
      onPointerEnter={mark ? () => onMark(mark) : undefined}
      onPointerLeave={mark ? () => onMark(0) : undefined}
      onFocus={mark ? () => onMark(mark) : undefined}
      onBlur={mark ? () => onMark(0) : undefined}
      onClick={(e) => {
        // the back turns over too, unless a link was meant or words were being selected
        if (!turned || e.target.closest('a, button') || String(window.getSelection())) return
        onTurn(card.id)
      }}
    >
      <div className={s.flight} data-flight>
        <div className={s.shade} />
        <div className={s.turn} data-turn>
          <Front card={card} scale={scale} />
          <Back card={card} live={turned} />
        </div>
        <button type="button" className={s.turner} data-turner aria-expanded={turned} onClick={() => onTurn(card.id)}>
          <span className={s.sr}>
            Card {card.no} of {card.of}, {card.title}. {turned ? 'Put it down' : 'Turn it over'}
          </span>
          <span className={s.again} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 9a8 8 0 1 1-1 5M5 3v6h6" />
            </svg>
          </span>
        </button>
      </div>
    </article>
  )
})

// The same card laid open, front beside back, for the plain list and for paper.
export const Flat = ({ card, scale }) => (
  <article className={s.pair} data-foil={card.foil || undefined}>
    <div className={s.card} data-kind={card.kind} data-foil={card.foil || undefined}>
      <div className={s.flat}>
        <Front card={card} scale={scale} />
      </div>
    </div>
    <div className={s.card} data-kind={card.kind} data-open>
      <div className={s.flat}>
        <Back card={card} />
      </div>
    </div>
  </article>
)
