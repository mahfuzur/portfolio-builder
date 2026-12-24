import { useMemo, useRef, useState } from 'react'
import { Note, Title } from './bits'
import { Furniture } from './drawings'
import { clamp, useLamp, useLampFrame } from './lamp'
import { period } from '../../lib/format'
import { hash } from './model'
import css from './lantern.module.css'

// The jobs are a house cut open. Each one is a furnished room, the oldest by
// the front door and the newest under the roof, and one light is carried up
// through all of them. The house is drawn to fit however many there are.

const W = 168
const H = 144
const GROUND = 0 // everything above is negative; the drawing is moved into view by its viewBox

// Two rooms to a floor on wide screens, one on narrow ones.
function plan(count, columns, cellar, annex) {
  const cols = Math.min(columns, count)
  const attic = cols === 2 && count % 2 === 1
  const floors = Math.ceil(count / cols) - (attic ? 1 : 0)
  const left = 0
  const right = cols * W
  const eaves = -floors * H
  const mid = right / 2
  const roof = attic ? 176 : cols === 2 ? 112 : 84
  const ridge = eaves - roof

  const rooms = []
  for (let i = 0; i < floors * cols; i++) {
    const floor = Math.floor(i / cols)
    const along = i % cols
    // up one side and back along the next, the way stairs would take you
    const col = floor % 2 ? cols - 1 - along : along
    rooms.push({ x: left + col * W, y: -(floor + 1) * H, k: 1 })
  }
  if (attic) rooms.push({ x: mid - W * 0.45, y: eaves - H * 0.9, k: 0.9 })

  // the room under the roof is as wide as the roof lets it be
  const top = rooms[rooms.length - 1]
  const half = ((mid + 36) * roof) / (roof + 12)
  const local = (x, y) => `${((x - top.x) / top.k).toFixed(1)} ${((y - top.y) / top.k).toFixed(1)}`
  const gable = attic ? `M${local(mid - half, eaves)}L${local(mid, ridge)}L${local(mid + half, eaves)}Z` : ''

  // the way through: in at the door, along each floor, up a ladder at its end
  const points = [[-96, GROUND - 6], [left, GROUND - 6]]
  const stops = [] // index in points where each room's middle is
  const ladders = []
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i]
    const base = r.y + H * r.k - 6
    const prev = points[points.length - 1]
    if (prev[1] !== base) {
      const side = cols === 1 ? (ladders.length % 2 ? left + 11 : right - 11) : Math.abs(prev[0] - right) < Math.abs(prev[0] - left) ? right - 11 : left + 11
      points.push([side, prev[1]], [side, base])
      ladders.push([side, prev[1], base])
    }
    points.push([r.x + (W * r.k) / 2, base])
    stops.push(points.length - 1)
  }
  let run = 0
  const at = points.map((p, i) => (i ? (run += Math.abs(p[0] - points[i - 1][0]) + Math.abs(p[1] - points[i - 1][1])) : 0))
  const pad = 18
  const box = {
    x: left - (cols === 1 && columns === 1 ? 34 : annex ? 124 : 104),
    y: ridge - 30,
    w: right - left + (cols === 1 && columns === 1 ? 68 : (annex ? 124 : 104) + 56),
    h: 0,
  }
  box.h = GROUND + (cellar ? 118 : 44) - box.y
  return {
    cols,
    attic,
    gable,
    floors,
    left,
    right,
    eaves,
    mid,
    ridge,
    rooms,
    ladders,
    trail: 'M' + points.map((p) => p.join(' ')).join('L'),
    share: stops.map((i) => at[i] / run),
    box,
    pad,
    count,
  }
}

const pct = (v, from, size) => `${(((v - from) / size) * 100).toFixed(2)}%`

function Drawing({ p, jobs, now, cellar, annex, className, trailRef, notes }) {
  const { lit } = useLamp()
  const { box } = p
  const view = `${box.x} ${box.y} ${box.w} ${box.h}`
  const state = (i) => (lit || i === now ? 'now' : i < now ? 'past' : 'ahead')
  const over = p.cols === 2 ? 36 : 24
  const thin = className === css.tower
  const inside = (hidden) => (
    <>
      {p.rooms.map((r, i) => (
        <g key={i} className={hidden ? css.found : css.room} data-state={hidden ? undefined : state(i)} transform={`translate(${r.x} ${r.y}) scale(${r.k})`}>
          {!hidden && (p.attic && i === p.rooms.length - 1 ? <path className={css.warmth} d={p.gable} fill="url(#lh-room)" /> : <rect className={css.warmth} x="1" y="1" width={W - 2} height={H - 2} fill="url(#lh-room)" />)}
          <Furniture piece={jobs[i].piece} seed={hash(jobs[i].name + i)} attic={p.attic && i === p.rooms.length - 1} />
        </g>
      ))}
      {cellar && (
        <g className={hidden ? css.found : css.room} data-state={hidden ? undefined : state(-1)}>
          {!hidden && <rect className={css.warmth} x={p.left + 14} y="2" width={p.right - p.left - 28} height="76" fill="url(#lh-room)" />}
          <path d={`M${p.left + 14} 0V78H${p.right - 14}V0`} />
          <g transform={`translate(${p.left} 0)`}>
            <path className={css.fill} d="M30 48h34v30H30zM64 54h28v24H64zM38 24h26v24H38z" />
            <path d="M30 48l34 30M64 48L30 78M38 36h26M64 66h28" />
            <path className={css.fill} d="M110 42h30c6 10 6 26 0 36h-30c-6-10-6-26 0-36z" />
            <path d="M106 52h38M106 68h38" />
          </g>
        </g>
      )}
    </>
  )
  return (
    <figure className={className} style={{ '--ar': (box.w / box.h).toFixed(4) }}>
      <svg viewBox={view}>
        <g className={css.walls}>
          <path className={css.stone} d={`M${p.left - over} ${p.eaves + 12}L${p.mid} ${p.ridge}L${p.right + over} ${p.eaves + 12}ZM${p.left} ${p.eaves}H${p.right}V0H${p.left}Z`} />
          <path
            d={[
              `M${box.x} 0H${box.x + box.w}`,
              `M${p.left} 0V${p.eaves - 4}M${p.right} 0V${p.eaves - 4}`,
              `M${p.left - over} ${p.eaves + 12}L${p.mid} ${p.ridge}L${p.right + over} ${p.eaves + 12}`,
              // the chimney
              `M${p.mid + (p.right - p.mid) * 0.5} ${p.ridge + (p.eaves - p.ridge) * 0.44}V${p.ridge - 8}h${thin ? 20 : 30}V${p.ridge + (p.eaves - p.ridge) * 0.68}`,
              ...Array.from({ length: p.floors }, (_, i) => `M${p.left} ${-(i + 1) * H}H${p.right}`),
              p.cols === 2 ? Array.from({ length: p.floors }, (_, i) => `M${p.mid} ${-(i + 1) * H}v${H - 46}`).join('') : '',
            ].join('')}
          />
          {p.ladders.map(([x, from, to], i) => (
            <path
              key={i}
              className={css.ladder}
              d={`M${x - 6} ${from + 6}V${to - 10}M${x + 6} ${from + 6}V${to - 10}` + Array.from({ length: Math.floor((from - to) / 13) }, (_, j) => `M${x - 6} ${from - 4 - j * 13}h12`).join('')}
            />
          ))}
          {!thin && (
            <>
              {/* the front door, and the first room beside it when there is one */}
              {annex ? (
                <>
                  <path className={css.stone} d="M-84 0V-92H0V0Z" />
                  <path d="M-92-86L0-126M-84 0V-92" />
                  <path className={css.annex} d="M-68-30h42M-62-30V0M-32-30V0M-60-30l4-7h12l4 7M-48-36v-1M-36-30v-9h6v9M-70-74h20v20h-20zM-60-74v20M-70-64h20" />
                </>
              ) : (
                <path d="M-34 0V-6H0M-22-6V-12H0" />
              )}
              <path d={`M0 0V-88H-7V0M-4-44h1`} />
              <path className={css.earth} d={`M${box.x + 8} 14h30M${box.x + 26} 26h38M${p.right + 8} 16h34M${p.right + 18} 30h22`} />
            </>
          )}
          {!cellar && !thin && <path className={css.earth} d={`M${p.left + 30} 18h34M${p.right - 80} 26h44`} />}
        </g>
        {inside(false)}
        <path ref={trailRef} className={css.trail} d={p.trail} pathLength="1" />
      </svg>
      {/* the same furniture again, seen only where the light falls */}
      <svg viewBox={view} className={css.hidden} data-lamp>
        {inside(true)}
      </svg>
      {/* where the light waits when nobody is holding it */}
      <i
        data-stop="room"
        style={
          now < 0
            ? { left: pct(p.mid, box.x, box.w), top: pct(40, box.y, box.h) }
            : { left: pct(p.rooms[now].x + (W * p.rooms[now].k) / 2, box.x, box.w), top: pct(p.rooms[now].y + H * p.rooms[now].k * 0.5, box.y, box.h) }
        }
      />
      {notes}
    </figure>
  )
}

function Room({ job }) {
  const title = job.position || job.name
  return (
    <>
      {job.when && (
        <p className={css.when}>
          <bdi dir="ltr">{job.when}</bdi>
        </p>
      )}
      <h3 dir="auto">{title}</h3>
      {job.position && (
        <p className={css.at} dir="auto">
          {job.url ? (
            <a href={job.url} className={css.link}>
              {job.name}
            </a>
          ) : (
            job.name
          )}
        </p>
      )}
      {!job.position && job.url && (
        <p className={css.at}>
          <a href={job.url} className={css.link}>
            Visit
          </a>
        </p>
      )}
      {job.summary && <p dir="auto">{job.summary}</p>}
      {job.highlights.length > 0 && (
        <ul className={css.points}>
          {job.highlights.map((t, i) => (
            <li key={i} data-read dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function House({ room, jobs, cellar, annex, remarks }) {
  const { lit, still } = useLamp()
  const list = useRef(null)
  const wideTrail = useRef(null)
  const thinTrail = useRef(null)
  // the cellar, when there is one, comes before the first room
  const below = cellar.length > 0 ? 1 : 0
  const [now, setNow] = useState(below ? -1 : 0)
  const wide = useMemo(() => plan(jobs.length, 2, below, annex), [jobs.length, below, annex])
  const thin = useMemo(() => plan(jobs.length, 1, below, false), [jobs.length, below])

  useLampFrame(list, (s) => {
    const items = list.current.children
    const mid = s.h * 0.5
    let at = 0
    let part = 0
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect()
      if (r.top >= mid && i) break
      at = i
      part = clamp((mid - r.top) / r.height)
    }
    if (at - below !== now) setNow(at - below)
    for (const [ref, p] of [[wideTrail, wide], [thinTrail, thin]]) {
      let v = 1
      if (!still && !lit) {
        const u = at - below
        const a = u < 0 ? 0 : p.share[u]
        const b = p.share[u + 1] ?? 1
        // it reaches a room as the room is entered, and sets off again near the end of it
        v = u < 0 ? 0 : a + (b - a) * clamp((part - 0.55) / 0.45)
      }
      ref.current.style.strokeDashoffset = (1 - v).toFixed(4)
    }
  })

  const seen = Math.min(now, jobs.length - 1)
  return (
    <section id={room[0]} className={`${css.scene} ${css.house}`} data-glow="0.62" data-fog="0.8" data-many={jobs.length > 6} data-one={jobs.length === 1 && !below}>
      <div className={css.towerColumn} aria-hidden="true">
        <Drawing className={css.tower} p={thin} jobs={jobs} now={seen} cellar={below} trailRef={thinTrail} />
      </div>
      <div className={css.houseText}>
        <Title room={room} />
        <ol ref={list}>
          {below > 0 && (
            <li data-now={lit || now < 0}>
              <p className={css.when}><bdi dir="ltr">{period(cellar[0].startDate, cellar[cellar.length - 1].endDate || cellar[cellar.length - 1].startDate)}</bdi></p>
              <h3>Down in the cellar</h3>
              <ul className={css.stored}>
                {cellar.map((j, i) => (
                  <li key={i} data-read dir="auto">
                    <b>{[j.position, j.name].filter(Boolean).join(', ')}</b> {j.when && <bdi dir="ltr">{j.when}</bdi>}
                  </li>
                ))}
              </ul>
            </li>
          )}
          {jobs.map((job, i) => (
            <li key={i} data-now={lit || now === i}>
              <Room job={job} />
            </li>
          ))}
        </ol>
      </div>
      <div className={css.houseColumn} aria-hidden="true">
        <Drawing
          className={css.cross}
          p={wide}
          jobs={jobs}
          now={seen}
          cellar={below}
          annex={annex}
          trailRef={wideTrail}
          notes={remarks && <Note className={css.noteHouse} lines={jobs.length > 1 ? ['Mind the stairs.', 'Every room is still here.', 'The oldest is by the door.', 'It creaks, but it holds.'] : ['Small, and warm.', 'One room is a start.', 'There is space to build.']} />}
        />
      </div>
    </section>
  )
}
