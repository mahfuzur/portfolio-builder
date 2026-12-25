import { Fragment, memo } from 'react'
import s from './museum-floorplan.module.css'

const f = (n) => Math.round(n * 100) / 100
const box = (r) => ({ x: f(r.x), y: f(r.y), width: f(r.w), height: f(r.h) })

// The size a stop number is set at inside its disc.
const digits = (n) => (n > 99 ? 11 : n > 9 ? 14 : 16)

export function InfoMark({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)})`} className={s.infoMark}>
      <circle cy="-5.6" r="1.9" />
      <path d="M-3.4 -1.6H1.6V6.2H3.6V8H-3.6V6.2H-1.6V0.2H-3.4Z" />
    </g>
  )
}

function Tree({ x, y, r }) {
  const twigs = [15, 80, 140, 205, 265, 325].map((d) => {
    const a = (d * Math.PI) / 180
    return `M${f(Math.cos(a) * r * 0.25)} ${f(Math.sin(a) * r * 0.25)}L${f(Math.cos(a) * r * 0.78)} ${f(Math.sin(a) * r * 0.78)}`
  })
  return (
    <g transform={`translate(${f(x)} ${f(y)})`} className={s.tree}>
      <circle r={r} />
      <path d={twigs.join('')} />
    </g>
  )
}

function Bench({ x, y, w, h }) {
  const flat = w > h
  const lines = [1, 2].map((i) => (flat ? `M${f(x)} ${f(y + (h * i) / 3)}h${f(w)}` : `M${f(x + (w * i) / 3)} ${f(y)}v${f(h)}`))
  return (
    <g className={s.bench}>
      <rect {...box({ x, y, w, h })} rx="1.5" />
      <path d={lines.join('')} />
    </g>
  )
}

function Stair({ room, text }) {
  const w = Math.min(room.w - 40, 74)
  const h = Math.min(room.h - 70, 84)
  const x = room.x + (room.w - w) / 2
  const y = room.y + (room.h - h) / 2 - 8
  const n = 8
  return (
    <g className={s.stair}>
      <rect {...box({ x, y, w, h })} />
      <path d={Array.from({ length: n - 1 }, (_, i) => `M${f(x)} ${f(y + (h * (i + 1)) / n)}h${f(w)}`).join('')} />
      <path className={s.stairWay} d={`M${f(x + w / 2)} ${f(y + h - 5)}V${f(y + 9)}m-6 8l6 -8l6 8`} />
      <text x={f(room.x + room.w / 2)} y={f(y + h + 18)}>
        {text}
      </text>
    </g>
  )
}

function Exhibit({ e }) {
  if (e.bench) return <Bench {...e} />
  if (e.case) {
    // a case from above: glass, and one small thing in it for each keyword
    const n = Math.min(e.held || 0, 12)
    const rows = Math.ceil(n / 2)
    const gap = Math.min(9, (e.h - 6) / Math.max(1, rows))
    const bit = Math.min(4.4, gap * 0.6)
    return (
      <g className={s.case}>
        <rect {...box(e)} />
        <rect {...box({ x: e.x + 2.5, y: e.y + 2.5, w: e.w - 5, h: e.h - 5 })} className={s.glass} />
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} className={s.held} x={f(e.x + e.w / 2 - 6.7 + (i % 2) * 9)} y={f(e.y + e.h / 2 - (rows * gap) / 2 + Math.floor(i / 2) * gap + gap / 2 - bit / 2)} width={f(bit)} height={f(bit)} />
        ))}
      </g>
    )
  }
  return (
    <g className={s.frame}>
      <rect {...box(e)} />
      {e.plinth && <rect {...box({ x: e.x + 2.6, y: e.y + 2.6, w: e.w - 5.2, h: e.h - 5.2 })} />}
    </g>
  )
}

// Trees on whatever open ground the exhibitions wing leaves in the court.
function court(c, rooms) {
  const out = []
  const inside = rooms.filter((r) => r.x < c.x + c.w - 1 && r.x + r.w > c.x + 1 && r.y < c.y + c.h - 1 && r.y + r.h > c.y + 1)
  const r = 13
  for (let j = 0, y = c.y + 30; y < c.y + c.h - 24; y += 38, j++)
    for (let x = c.x + 30 + (j % 2) * 23; x < c.x + c.w - 24; x += 46)
      if (!inside.some((o) => x > o.x - r - 9 && x < o.x + o.w + r + 9 && y > o.y - r - 9 && y < o.y + o.h + r + 9)) out.push({ x, y, r })
  return out
}

function Room({ r }) {
  return <rect {...box(r)} className={s.room} data-wing={r.wing} data-room={r.stops.length ? r.id : undefined} />
}

// Everything printed on the sheet. It is drawn once and never changes; the view moves over it.
export const Printed = memo(function Printed({ b, sheet, rtl }) {
  const { yard, entrance } = b
  const indoors = b.rooms.filter((r) => r !== yard)
  const pad = 900
  const paper = { x: sheet.all.x - pad, y: sheet.all.y - pad, w: sheet.all.w + pad * 2, h: sheet.all.h + pad * 2 }
  const side = rtl ? -1 : 1
  return (
    <>
      <g transform={`rotate(${-b.tilt})`}>
        <rect {...box(paper)} className={s.paper} />
        {sheet.folds.down.map((x, i) => (
          <g key={i}>
            <rect {...box({ x: x - 26, y: paper.y, w: 26, h: paper.h })} fill="url(#mf-fold-a)" />
            <rect {...box({ x, y: paper.y, w: 34, h: paper.h })} fill="url(#mf-fold-b)" />
          </g>
        ))}
        {sheet.folds.across.map((y, i) => (
          <g key={i}>
            <rect {...box({ x: paper.x, y: y - 26, w: paper.w, h: 26 })} fill="url(#mf-fold-c)" />
            <rect {...box({ x: paper.x, y, w: paper.w, h: 34 })} fill="url(#mf-fold-d)" />
          </g>
        ))}
        <g className={s.title} aria-hidden="true" direction={rtl ? 'rtl' : 'ltr'}>
          {sheet.lines.map((t, i) => (
            <text key={i} x={f(sheet.edge)} y={f(sheet.titleY - (sheet.lines.length - 1 - i) * sheet.size * 0.94)} fontSize={f(sheet.size)} className={s.name}>
              {t}
            </text>
          ))}
          {sheet.labels.map((t, i) => (
            <text key={i} x={f(sheet.edge)} y={f(sheet.labelY + i * 22)} className={s.role}>
              {t}
            </text>
          ))}
          {sheet.say.map((t, i) => (
            <text key={i} x={f(sheet.sayX)} y={f(sheet.sayY + i * 26)} className={s.say}>
              {t}
            </text>
          ))}
        </g>
        {sheet.levels.map((l) => (
          <text key={l.i} x={f(l.x)} y={f(l.y)} className={s.level} textAnchor={(l.i > 0) === !rtl ? 'start' : 'end'} fontSize={l.i ? 44 : 28} aria-hidden="true">
            {l.text}
          </text>
        ))}
        <g className={s.key} aria-hidden="true">
          {sheet.marks.map((m) => (
            <g key={m.kind} transform={`translate(${f(m.x)} ${f(m.y)})`}>
              {m.kind === 'stop' && <circle cx="8" r="8" className={s.disc} />}
              {m.kind === 'here' && <circle cx="8" r="6" className={s.dot} />}
              {m.kind === 'desk' && (
                <>
                  <rect x="0" y="-8" width="16" height="16" rx="3" className={s.deskDisc} />
                  <g transform="translate(8 -.6) scale(.72)">
                    <InfoMark />
                  </g>
                </>
              )}
              {(m.kind === 'gallery' || m.kind === 'exhibition') && <rect x="1" y="-7" width="14" height="14" className={s.swatch} data-wing={m.kind} />}
              <text x="22" y="5">
                {m.text}
              </text>
            </g>
          ))}
        </g>
      </g>

      {/* the ground in front of the door */}
      <g data-room={yard.stops.length ? yard.id : undefined} className={s.yard}>
        <rect {...box({ x: yard.x, y: yard.y, w: yard.w, h: yard.h })} />
        <path d={[7, 14, 21].map((d) => `M${f(entrance.x - 24 - d / 3)} ${f(yard.y + d)}h${f(48 + (d / 3) * 2)}`).join('')} className={s.steps} />
      </g>
      <Tree x={entrance.x + side * (yard.w / 2 - 34)} y={yard.y + 32} r={15} />
      <Tree x={entrance.x + side * (yard.w / 2 - 22)} y={yard.y + 64} r={12} />
      {!yard.stops.length && <Tree x={entrance.x - side * (yard.w / 2 - 28)} y={yard.y + 48} r={15} />}

      {/* the outer walls, then the rooms over them */}
      <g className={s.outer}>
        {b.levels.map((l, i) => l.court && !l.court.open && <rect key={i} {...box(l.court)} />)}
        {indoors.map((r) => (
          <rect key={r.id} {...box(r)} />
        ))}
      </g>
      {b.levels.map((l, i) =>
        l.court ? (
          <g key={i}>
            <rect {...box(l.court)} className={l.court.open ? s.openCourt : s.court} />
            {l.court.void ? (
              <path className={s.void} d={`M${f(l.court.x)} ${f(l.court.y)}l${f(l.court.w)} ${f(l.court.h)}m0 ${f(-l.court.h)}l${f(-l.court.w)} ${f(l.court.h)}`} />
            ) : (
              court(l.court, l.rooms).map((t, k) => <Tree key={k} {...t} />)
            )}
          </g>
        ) : null
      )}
      {indoors.map((r) => (
        <Fragment key={r.id}>
          <Room r={r} />
          {r.kind === 'next' && <rect {...box({ x: r.x + 8, y: r.y + 8, w: r.w - 16, h: r.h - 16 })} className={s.hatch} fill="url(#mf-hatch)" />}
          {(r.kind === 'passage' || r.kind === 'foyer') && r.h > 80 && <Bench x={r.x + r.w - 16} y={r.y + r.h / 2 - 20} w={9} h={40} />}
          {r.kind === 'stair' && <Stair room={r} text={r.level + 1 < b.levels.length && r.level === 0 ? 'To level 2' : r.level + 1 < b.levels.length ? `To levels ${r.level} and ${r.level + 2}` : `To level ${r.level}`} />}
        </Fragment>
      ))}
      <g className={s.doors}>
        {b.doors
          .filter((d) => !d.stair)
          .map((d, i) => {
            const t = d.main ? 16 : 8
            const len = d.main ? 40 : 30
            const o = d.main ? 1.5 : 0
            return d.flat ? <rect key={i} {...box({ x: d.x - len / 2, y: d.y - t / 2 + o, w: len, h: t })} /> : <rect key={i} {...box({ x: d.x - t / 2, y: d.y - len / 2, w: t, h: len })} />
          })}
      </g>
      {b.rooms.map((r) => (
        <Fragment key={r.id}>
          {r.exhibits.map((e, i) => (
            <Exhibit key={i} e={e} />
          ))}
        </Fragment>
      ))}
      {b.stops.some((x) => x.desk) && <Desk at={b.stops.find((x) => x.desk)} />}
    </>
  )
})

// Room names lie over the route, each on a little of its own floor.
export const Names = memo(function Names({ b }) {
  return (
    <g className={s.names} aria-hidden="true">
      {b.rooms
        .filter((r) => r !== b.yard && r.lines.length)
        .map((r) => (
          <g key={r.id} data-wing={r.wing} transform={`translate(${f(r.x + r.w / 2)} ${f(r.y + r.h / 2 + (r.text.dy || 0))})`}>
            <g data-name={r.id}>
              {r.lines.map((t, i) => (
                <text key={i} y={f((i - (r.lines.length - 1) / 2) * 17 + 5)}>
                  {t}
                </text>
              ))}
            </g>
          </g>
        ))}
    </g>
  )
})

// the information desk: a counter with a bend in it, beside the way in
function Desk({ at }) {
  return <path className={s.desk} transform={`translate(${f(at.x)} ${f(at.y)}) scale(${at.side || -1} 1)`} d="M26 22v-26a22 22 0 0 0 -22 -22h-30v9h28a15 15 0 0 1 15 15v24z" />
}

export function Defs() {
  const stop = (o, dark) => ({ stopColor: dark ? '#22252b' : '#ffffff', stopOpacity: o })
  return (
    <defs>
      <linearGradient id="mf-fold-a">
        <stop offset="0" {...stop(0, true)} />
        <stop offset="1" {...stop(0.055, true)} />
      </linearGradient>
      <linearGradient id="mf-fold-b">
        <stop offset="0" {...stop(0.75)} />
        <stop offset="1" {...stop(0)} />
      </linearGradient>
      <linearGradient id="mf-fold-c" x2="0" y2="1">
        <stop offset="0" {...stop(0, true)} />
        <stop offset="1" {...stop(0.045, true)} />
      </linearGradient>
      <linearGradient id="mf-fold-d" x2="0" y2="1">
        <stop offset="0" {...stop(0.75)} />
        <stop offset="1" {...stop(0)} />
      </linearGradient>
      <pattern id="mf-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V9" className={s.hatchLine} />
      </pattern>
    </defs>
  )
}

// One numbered stop. Outer group: where it stands. Inner group: kept upright and at a finger's size by the view.
export function Pin({ stop, now, tilt, label, onFocus }) {
  return (
    <g transform={`translate(${f(stop.x)} ${f(stop.y)})`}>
      <g data-upright transform={`rotate(${-tilt})`}>
        <a href={`#mf-stop-${stop.n}`} data-pin={stop.n} className={s.pin} aria-label={label} aria-current={now ? 'true' : undefined} onFocus={onFocus}>
          <circle r="17.5" className={s.hit} />
          <circle r="16.6" className={s.ring} />
          {stop.desk ? (
            <>
              <rect x="-12" y="-12" width="24" height="24" rx="5" className={s.deskDisc} />
              <InfoMark y={-0.8} />
            </>
          ) : (
            <>
              <circle r="13" className={s.disc} />
              <text fontSize={digits(stop.n)} y={digits(stop.n) * 0.33}>
                {stop.n}
              </text>
            </>
          )}
        </a>
      </g>
    </g>
  )
}
