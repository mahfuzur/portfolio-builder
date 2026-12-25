import { useMemo } from 'react'
import { base } from './drawing/body'
import s from './atlas.module.css'

const FIGURE = base()
export const viewBox = '-215 0 430 900'

export function Figure({ quiet }) {
  return (
    <g>
      <path d={FIGURE.shapes} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      <path d={FIGURE.shapes} fill="var(--paper)" />
      <g fill="var(--ink)">
        <path d={FIGURE.inner} opacity={quiet ? 0.45 : 1} />
        <path d={FIGURE.hatch} opacity={quiet ? 0.22 : 0.92} />
        <path d={FIGURE.ground} opacity={quiet ? 0.5 : 1} />
      </g>
    </g>
  )
}

const X = 208 // where the leader lines reach the margin
const leader = (m, curl) => {
  const k = m.side === 'r' ? 1 : -1
  const y = m.top + 12
  if (!curl) return `M${X * k} ${y}L${(X - 14) * k} ${y}L${m.x} ${m.y}`
  // a nerve wanders out to its link instead of running straight
  const d = X * k - m.x
  return `M${m.x} ${m.y}C${m.x + d * 0.35} ${m.y - 26} ${m.x + d * 0.55} ${y + 34} ${X * k} ${y}`
}

// What a visitor has laid down, as one finished sheet: the figure, the leaves over it, and the labels of the top one.
export default function Plate({ m, art, view, sel, onPick, live }) {
  const { stack, pages, host, marks, notes } = view
  const chosen = marks.find((x) => x.item.key === sel)

  // the chosen part, and what it is joined to on the other leaves
  const lit = useMemo(() => {
    if (!art || !chosen) return []
    const out = [[host, art.single(chosen.part, chosen.organ) + art.branch(chosen)]]
    const { item } = chosen
    const also = (x) => out.push([host, art.single(x.part, x.organ) + art.branch(x)])
    if (item.kind === 'job') marks.filter((x) => x.item.home === item).forEach(also)
    if (item.home) marks.filter((x) => x.item === item.home).forEach(also)
    if (notes === 'skills') for (const x of view.muscle) if ((item.all || item.skills).includes(x.item)) out.push(['muscle', art.single(x.part)])
    if (notes === 'next' && item.next) for (const x of view.vessel) if (x.item === item.next) out.push(['vessel', art.single(x.part)])
    return out
  }, [art, chosen, host, marks, notes, view])

  return (
    <div className={s.sheet}>
      <div className={s.mark} aria-hidden="true" />
      <svg className={s.figure} viewBox={viewBox} aria-hidden="true" focusable="false">
        <Figure quiet={stack.length > 0} />
      </svg>
      {stack.map((k, i) => {
        const top = i === stack.length - 1
        return (
          <div key={k} className={s.film} data-leaf={k} data-top={top ? '' : undefined} style={{ '--i': i, '--at': m.leaves.indexOf(k) }} aria-hidden="true">
            <span className={s.filmName}>{m.about[k].name}</span>
          </div>
        )
      })}
      {art && (
        <svg className={s.figure} viewBox={viewBox} aria-hidden="true" focusable="false">
          {stack.map((k, i) => (
            <use key={k} href={`#aa-${k === 'vessel' ? `vessel-${pages.vessel}` : k}`} opacity={(i === stack.length - 1 ? 1 : 1 / 3) * (chosen ? 0.45 : 1)} />
          ))}
          {lit.map(([ink, html], i) => (
            <g key={i} style={{ fill: `var(--${ink})`, stroke: `var(--${ink})` }} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </svg>
      )}
      {marks.length > 0 && (
        <>
          <svg className={s.leaders} viewBox={viewBox} data-leaf={host} aria-hidden="true" focusable="false">
            {marks.map((x) => (
              <g key={x.item.key} data-on={x === chosen ? '' : undefined} data-off={chosen && x !== chosen ? '' : undefined}>
                <path d={leader(x, host === 'nerve')} />
                <circle cx={x.x} cy={x.y} r="3.4" />
              </g>
            ))}
          </svg>
          <ul className={s.labels} data-leaf={host} aria-label={`${m.about[host].name}: ${m.about[host].about}`}>
            {marks.map((x) => (
              <Label key={x.item.key} x={x} notes={notes} on={x === chosen} off={Boolean(chosen) && x !== chosen} onPick={onPick} live={live} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function Label({ x, notes, on, off, onPick, live }) {
  const { item } = x
  const { name, sub, drawn } = x.label
  const body = (
    <>
      <span className={s.num} aria-hidden={item.kind === 'line' ? undefined : 'true'}>{item.n}</span>
      <span className={s.words}>
        <bdi className={s.name}>{name}</bdi>
        {sub && <bdi className={s.sub}>{sub}</bdi>}
        {drawn && <bdi className={s.drawn} data-leaf={notes === 'skills' ? 'muscle' : 'vessel'}>{drawn}</bdi>}
      </span>
    </>
  )
  const tab = live ? undefined : -1
  return (
    <li className={s.label} data-side={x.side} data-off={off ? '' : undefined} style={{ '--y': x.top }}>
      {item.kind === 'line' ? (
        <>
          <a className={s.pick} href={item.url} tabIndex={tab}>{body}</a>
          <button type="button" className={`${s.pick} ${s.phoneOnly}`} aria-pressed={on} tabIndex={tab} data-key={item.key} onClick={() => onPick(item.key, 'plate')} aria-label={`${item.n}. ${item.name}`}>
            <span className={s.num}>{item.n}</span>
          </button>
        </>
      ) : (
        <button type="button" className={s.pick} aria-pressed={on} tabIndex={tab} data-key={item.key} onClick={() => onPick(item.key, 'plate')}>
          {body}
        </button>
      )}
    </li>
  )
}
