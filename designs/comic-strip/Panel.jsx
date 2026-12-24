// One panel: a ruled frame, a drawing, and the words over it.
import { memo, useId, useMemo, useState } from 'react'
import { drawAlone, drawShot, FLOOR, SETTINGS, TALL } from './scenes.js'
import { Ink } from './Ink'
import s from './comic.module.css'

export const Figure = memo(function Figure({ w = 190, h = 172, className = '', ...draw }) {
  const f = useMemo(() => drawAlone(draw), [JSON.stringify(draw)]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg className={`${s.figure} ${className}`} width={w} height={h} viewBox={`${-w / 2} ${-h + FLOOR} ${w} ${h}`} aria-hidden="true">
      <g className={s.a}><Ink ops={f.a} /></g>
      <g className={s.b}><Ink ops={f.b} /></g>
    </svg>
  )
})

export const Art = memo(function Art({ art, reach }) {
  return (
    <svg className={s.art} width={reach * 2} height={TALL} viewBox={`${-reach} ${FLOOR - TALL} ${reach * 2} ${TALL}`} aria-hidden="true">
      <Ink ops={art.back} />
      {art.a.length > 0 && <g className={s.a}><Ink ops={art.a} /></g>}
      {art.b.length > 0 && <g className={s.b}><Ink ops={art.b} /></g>}
      <Ink ops={art.front} />
    </svg>
  )
})

// The tail is drawn over the balloon's edge so the line opens where the two meet.
export const Tail = ({ side }) => (
  <svg className={`${s.tail} ${side ? s.tailSide : ''}`} width="34" height="38" viewBox="0 0 34 38" aria-hidden="true">
    <path style={{ fill: 'var(--ink)' }} d="M1 6C5 19 7 28 4 38C17 31 26 20 32 6Z" />
    <path style={{ fill: 'var(--white)' }} d="M4 0C8 15 11 24 9 31C18 24 24 16 28 0Z" />
  </svg>
)

export const Balloons = ({ list, tail = true, children }) => (
  <div className={s.balloons}>
    {list.map((text, i) => (
      <p key={i} className={`${s.balloon} ${text.length < 20 ? s.short : ''}`}>
        <span dir="auto">{text}</span>
      </p>
    ))}
    {children}
    {tail && <Tail />}
  </div>
)

export function Thought({ id, text, on }) {
  return (
    <div id={id} className={s.thought} aria-hidden={!on}>
      <p dir="auto">{text}</p>
      <svg className={s.puffs} width="44" height="36" viewBox="0 0 44 36" aria-hidden="true">
        {[[14, 9, 7.5], [24, 21, 5], [29, 31, 3]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} style={{ fill: 'var(--white)', stroke: 'var(--ink)', strokeWidth: 2.6 }} />
        ))}
      </svg>
    </div>
  )
}

export const Mark = ({ on, toggle, id, about }) => (
  <button type="button" className={s.mark} aria-pressed={on} aria-controls={id} onClick={toggle} aria-label={`What I was really thinking${about ? `: ${about}` : ''}`}>
    <svg width="46" height="38" viewBox="0 0 46 38" aria-hidden="true">
      <path style={{ fill: 'var(--white)', stroke: 'var(--ink)', strokeWidth: 2.8 }} d="M9 25C2 23 3 14 10 14C9 6 19 3 23 8C28 2 38 6 36 13C44 14 43 25 35 25C31 30 24 30 21 26C17 30 11 29 9 25Z" />
      <path style={{ fill: 'var(--white)', stroke: 'var(--ink)', strokeWidth: 2.2 }} d="M9 30a3 3 0 1 0 .1 0ZM4 35a1.6 1.6 0 1 0 .1 0Z" />
      {[15, 22.5, 30].map((x) => (
        <circle key={x} cx={x} cy="17" r="2.3" style={{ fill: 'var(--ink)' }} />
      ))}
    </svg>
  </button>
)

export const Sign = ({ text, url, as: Tag = 'h3' }) => (
  <Tag className={s.sign}>
    {url ? <a href={url} dir="auto">{text}</a> : <span dir="auto">{text}</span>}
  </Tag>
)

export const Under = ({ texts = [], tags = [], url }) => {
  const list = texts.filter(Boolean)
  if (!list.length && !tags.length && !url) return null
  return (
    <div className={s.under}>
      {list.map((t, i) => (
        <p key={i} dir="auto">{t}</p>
      ))}
      {tags.length > 0 && <p dir="auto" className={s.tags}>{tags.join(' · ')}</p>}
      {url && <a href={url}>{url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a>}
    </div>
  )
}

// half the width a panel can have on any page, so nothing is drawn that no page shows
export const WIDE = 510
const reachOf = (p) => Math.min(WIDE, Math.max(p.d * 53, p.t * 34, 195))

export default function Panel({ p, sounds, children }) {
  const [on, setOn] = useState(false)
  const id = useId()
  const reach = reachOf(p)
  const art = useMemo(() => drawShot(p.shot, { setting: p.setting, wall: p.wall, seed: p.seed, age: p.age, kid: p.kid, pose: p.pose, reach }), [p, reach])
  const say = p.balloons || []
  const sound = sounds && p.sound && p.shot === 'setting' && SETTINGS[p.setting].sound
  return (
    <div className={`${s.cell} ${p.box ? s.boxed : ''}`} style={{ '--d': p.d, '--t': p.t }}>
      <div className={`${s.panel} ${p.big ? s.big : ''} ${p.d === 12 ? s.wide : ''} ${p.kid ? s.round : ''}`} data-panel="" data-thinking={on || undefined}>
        <div className={s.inside}>
          <Art art={art} reach={reach} />
          {p.kid && <span className={s.wash} />}
          {sound && (
            <span className={s.sound} dir="ltr" aria-hidden="true" style={{ '--x': `${SETTINGS[p.setting].x > -20 ? 62 : 44}px` }} data-l={sound}>
              {sound}
            </span>
          )}
          <div className={`${s.words} ${p.thought ? s.marked : ''}`} style={{ '--x': `${art.head + 4}px` }}>
            {p.caption && <p className={s.caption}><bdi>{p.caption}</bdi></p>}
            {p.sign && <Sign text={p.sign} url={p.url} as={p.shot === 'town' ? 'p' : 'h3'} />}
            <div className={s.speech}>
              {say.length > 0 && <Balloons list={say} />}
              {p.thought && <Thought id={id} text={p.thought} on={on} />}
            </div>
          </div>
          {p.thought && <Mark on={on} toggle={() => setOn(!on)} id={id} about={p.sign} />}
        </div>
      </div>
      {p.box && <Under texts={p.box.under} tags={p.box.tags} url={p.box.url} />}
      {children}
    </div>
  )
}
