import { QUAY, RIVER, SKY } from './art'
import s from './night-skyline.module.css'

const u = (n) => `calc(var(--u) * ${Math.round(n * 10) / 10})`

// One building: its drawing, its lights on the water, its sign, and its words for screen readers.
export default function Building({ b, a, lit, floor, tab, plain, events }) {
  const top = floor === null ? a.lights.length : floor
  return (
    <section
      className={`${s.building} ${lit ? s.lit : ''} ${lit && floor !== null ? s.picked : ''}`}
      data-id={b.id}
      data-kind={b.kind}
      data-joined={b.joined || undefined}
      data-families={[...new Set(b.lines.flatMap((l) => l.families))].join(' ') || undefined}
      style={{ width: u(a.w), '--top': top }}
    >
      <svg className={s.art} viewBox={`0 ${-SKY} ${a.w} ${SKY + QUAY + RIVER}`} aria-hidden="true" focusable="false">
        <path className={s.shade} d={`M2 ${QUAY}H${a.w - 2}L${a.w - 8} ${QUAY + a.shade}H8z`} />
        {a.lights.map((l, i) => (
          <path key={i} className={`${s.light} ${s.glint}`} data-family={l.family === 'plain' ? plain : l.family} data-on={l.f === floor || undefined} d={l.glint} style={{ '--f': l.f, '--deep': Math.max(0.3, 0.8 - (l.f / a.lights.length) * 0.5) }} />
        ))}
        {a.lines && <path className={s.crane} d={a.lines} />}
        <path className={s.wall} d={a.body + (a.holes || '')} />
        {a.doors && <path className={s.pane} d={a.doors} />}
        <path className={s.pane} d={a.panes} />
        {a.lights.map((l, i) => (
          <g key={i} className={s.light} data-family={l.family === 'plain' ? plain : l.family} data-on={l.f === floor || undefined} style={{ '--f': l.f }}>
            <path className={s.halo} d={l.glass} />
            <path className={s.bloom} d={l.glass} />
            <path d={l.glass} />
          </g>
        ))}
        {a.bars && <path className={s.bars} d={a.bars} />}
        {a.hands && <path className={s.hands} d={a.hands} />}
        {a.beam && (
          <g className={s.beam} style={{ '--f': a.lights.length }}>
            <path d={`M${a.beam[0] - 6} ${a.beam[1]}L-250 ${a.beam[1] - 44}V${a.beam[1] + 12}z`} fill="url(#ns-beam-l)" />
            <path d={`M${a.beam[0] + 6} ${a.beam[1]}L${a.w + 250} ${a.beam[1] - 44}V${a.beam[1] + 12}z`} fill="url(#ns-beam-r)" />
          </g>
        )}
      </svg>

      {b.quiet ? null : (
        <>
          <h3 className={s.plate}>
            <a className={s.hit} href={`#${b.id}-text`} data-building={b.id} tabIndex={tab ? 0 : -1} aria-expanded={lit} draggable="false" style={{ height: u(a.roof + 12) }} {...events}>
              <span className={s.sign} style={{ bottom: u(a.roof + 7) }}>
                <span dir="auto">{b.title}</span>
              </span>
            </a>
          </h3>
          <ul className={s.sr}>
            {b.when && <li>{b.when}</li>}
            {b.about
              ? b.about.map((p, i) => (
                  <li key={i}>
                    {p.label && `${p.label}: `}
                    {p.text.join(' ')}
                  </li>
                ))
              : b.lines.map((l, i) => (l.text ? <li key={i}>{l.label ? `${l.label}: ${l.text}` : l.rest ? l.rest.join('. ') : l.text}</li> : null))}
          </ul>
          {b.when && (
            <span className={s.year} dir="ltr" aria-hidden="true">
              {b.when}
            </span>
          )}
        </>
      )}
    </section>
  )
}
