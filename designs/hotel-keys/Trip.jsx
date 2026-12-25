// From the desk to a room: the corridor, the door that swings in, the light it lets out, and the room itself.
// The styles describe where everything ends up. The movement only says where it came from, so a visitor who asks
// for less motion, or presses anything on the way, is in the room at once.
import { Tall, Wide } from './art'
import { RoomText } from './Texts'
import r from './room.module.css'

const short = (room) => (room.no ? `Room ${room.no}` : 'Luggage room')

export default function Trip({ m, room, way, still, headRef, onGo, onBack, onSkip }) {
  const at = m.building.indexOf(room)
  const before = m.building[at - 1]
  const after = m.building[at + 1]
  const floor = m.building.filter((x) => x.floor === room.floor)
  const here = floor.indexOf(room)
  const related = room.job ? [room.job] : room.up
  const doors = related.length > 0 && (
    <div className={r.related}>
      <h3>
        {room.job ? 'Downstairs' : 'Upstairs'}
        {(room.job ? room.by === 'years' : related.every((x) => x.by === 'years')) && ', from the same years'}
      </h3>
      <ul>
        {[...related].reverse().map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => onGo(x.id)}>
              <b>{x.no}</b> <span dir="auto">{x.slip}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
  return (
    <div className={still ? `${r.trip} ${r.still}` : r.trip} style={{ '--way': way }} onPointerDown={onSkip} role="dialog" aria-modal="true" aria-labelledby="hk-room">
      <div className={r.corridor} aria-hidden="true">
        <div className={r.zoom}>
          <span className={r.dado} />
          <span className={r.carpet} />
          <div className={r.doors}>
            {[-2, -1, 0, 1, 2].map((d) => {
              const x = floor[here + d]
              return (
                x && (
                  <div key={d} className={d ? r.door : `${r.door} ${r.ours}`} style={{ '--d': d }}>
                    <span className={r.frame} />
                    <span className={r.leaf}>
                      <span className={x.no ? r.sign2 : `${r.sign2} ${r.word}`}>{x.no || 'Luggage'}</span>
                      <span className={r.handle} />
                    </span>
                  </div>
                )
              )
            })}
          </div>
        </div>
      </div>
      <span className={r.wedge} aria-hidden="true" />
      <div className={r.room}>
        <span className={r.ajar} aria-hidden="true">
          <span />
        </span>
        <div className={r.inside} data-kind={room.kind}>
          <div className={r.bar}>
            <button type="button" className={r.back} onClick={onBack}>
              <span aria-hidden="true" className={r.arrow} />
              Back to the desk
            </button>
          </div>
          <div className={r.scroll} tabIndex={-1}>
            <div className={r.body}>
              {room.kind !== 'luggage' && <Wide room={room} />}
              <RoomText room={room} headingId="hk-room" headRef={headRef} doors={doors} />
            </div>
          </div>
          {room.kind !== 'luggage' && <Tall room={room} />}
          {m.building.length > 1 ? (
            <nav className={r.next} aria-label="Doors along the corridor">
              {[before, after].map((x, i) =>
                x ? (
                  <button key={i} type="button" data-side={i ? 'after' : 'before'} aria-label={`${i ? 'Next' : 'Previous'} door, ${x.label}`} onClick={() => onGo(x.id)}>
                    <span aria-hidden="true" className={r.arrow} />
                    <span>
                      <b>{short(x)}</b>
                      <span className={r.who} dir="auto">
                        {x.kind === 'luggage' ? '' : x.slip}
                      </span>
                    </span>
                  </button>
                ) : (
                  <span key={i} />
                )
              )}
            </nav>
          ) : (
            <span className={r.next} />
          )}
        </div>
      </div>
    </div>
  )
}
