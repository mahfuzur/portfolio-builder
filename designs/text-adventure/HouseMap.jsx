// The map, made of box-drawing characters on a fixed grid. Azeret Mono has no box-drawing letters, and a
// stand-in font would leave gaps between them, so each one is a real character in the page whose strokes
// are painted by the stylesheet to the edges of its cell, the way a terminal does it.
import s from './adventure.module.css'

const PITCH_X = 10
const PITCH_Y = 4
// column and row of each room; the hallway is in the middle and the attic is upstairs, drawn dashed
const PLACES = { workshop: [1, 0], attic: [2, 0], study: [0, 1], hallway: [1, 1], cupboard: [2, 1], telephone: [1, 2] }
const [UP, RIGHT, DOWN, LEFT] = [1, 2, 4, 8]
const SHAPES = { 3: '└', 5: '│', 6: '┌', 7: '├', 9: '┘', 10: '─', 11: '┴', 12: '┐', 13: '┤', 14: '┬', 15: '┼', 1: '╵', 2: '╶', 4: '╷', 8: '╴' }
const DASHED = { 5: '╎', 10: '╌' }

function draw(story, visited, here, seen) {
  const at = (id) => (story.rtl ? [2 - PLACES[id][0], PLACES[id][1]] : PLACES[id])
  const rooms = story.order.map((id) => ({ id, x: at(id)[0], y: at(id)[1], known: visited.includes(id) }))
  // only as large as this house: no empty column for a room that does not exist
  const left = Math.min(...rooms.map((r) => r.x))
  const top = Math.min(...rooms.map((r) => r.y))
  const cells = new Map()
  const stroke = (x, y, mask, solid) => {
    const k = `${x},${y}`
    const c = cells.get(k) || { x, y, mask: 0, solid: false }
    cells.set(k, { x, y, mask: c.mask | mask, solid: c.solid || solid })
  }
  const placed = rooms.map((r) => ({ ...r, x: (r.x - left) * PITCH_X, y: (r.y - top) * PITCH_Y }))
  for (const { id, x, y, known } of placed) {
    if (!known) continue
    const solid = id !== 'attic'
    for (let i = 0; i < PITCH_X; i++)
      for (const row of [y, y + PITCH_Y]) {
        stroke(x + i, row, RIGHT, solid)
        stroke(x + i + 1, row, LEFT, solid)
      }
    for (let i = 0; i < PITCH_Y; i++)
      for (const col of [x, x + PITCH_X]) {
        stroke(col, y + i, DOWN, solid)
        stroke(col, y + i + 1, UP, solid)
      }
  }
  // doorways out of the hallway, open even before the room behind them has been entered
  const hall = placed.find((r) => r.id === 'hallway')
  for (const r of placed) {
    if (r.id === 'hallway' || r.id === 'attic') continue
    if (r.y === hall.y) cells.delete(`${r.x > hall.x ? hall.x + PITCH_X : hall.x},${hall.y + 2}`)
    else for (const i of [4, 5, 6]) cells.delete(`${hall.x + i},${r.y > hall.y ? hall.y + PITCH_Y : hall.y}`)
  }
  return {
    width: Math.max(...placed.map((r) => r.x)) + PITCH_X + 1,
    height: Math.max(...placed.map((r) => r.y)) + PITCH_Y + 1,
    strokes: [...cells.values()].map((c) => ({ ...c, char: (!c.solid && DASHED[c.mask]) || SHAPES[c.mask] })),
    rooms: placed.map((r) => {
      const { name, items } = story.rooms[r.id]
      return { ...r, name, here: r.id === here, count: `${items.filter((i) => seen[`${r.id}/${i.id}`]).length}/${items.length}` }
    }),
  }
}

export default function HouseMap({ story, visited, here, seen }) {
  const map = draw(story, visited, here, seen)
  const known = map.rooms.filter((r) => r.known)
  const ladder = map.rooms.find((r) => r.id === 'attic')
  const hall = map.rooms.find((r) => r.id === 'hallway')
  const rung = (r, x, y) => <i className={s.rung} style={{ gridArea: `${r.y + y + 1} / ${r.x + x + 1}` }}>#</i>
  const inward = story.rtl ? 1 : 9
  const label = `Map of the house. You are ${story.rooms[here].said}. ${known.map((r) => `${r.name}, ${r.count.replace('/', ' of ')} examined`).join('; ')}.${known.length < map.rooms.length ? ' More rooms are still to be entered.' : ''}`
  const plan = (
    <div role="img" aria-label={label} className={s.map} dir="ltr" style={{ '--w': map.width, '--h': map.height }}>
      {map.rooms.map((r) =>
        r.known ? (
          <span key={r.id} className={s.cell} data-here={r.here || undefined} style={{ gridArea: `${r.y + 2} / ${r.x + 2} / span 3 / span 9` }}>
            <b>{r.name}</b>
            <small>{r.count}</small>
          </span>
        ) : (
          <span key={r.id} className={s.unknown} style={{ gridArea: `${r.y + 2} / ${r.x + 2} / span 3 / span 9` }}>
            ?
          </span>
        )
      )}
      {map.strokes.map((c) => (
        <i
          key={`${c.x},${c.y}`}
          className={s.stroke}
          data-dash={c.solid ? undefined : ''}
          style={{ gridArea: `${c.y + 1} / ${c.x + 1}`, '--u': c.mask & UP ? 1 : 0, '--r': c.mask & RIGHT ? 1 : 0, '--d': c.mask & DOWN ? 1 : 0, '--l': c.mask & LEFT ? 1 : 0 }}
        >
          {c.char}
        </i>
      ))}
      {ladder && rung(hall, inward, 1)}
      {ladder?.known && rung(ladder, story.rtl ? 9 : 1, 3)}
    </div>
  )
  return (
    <>
      {plan}
      {ladder && <p className={s.key} dir="ltr"># ladder to the attic</p>}
    </>
  )
}
