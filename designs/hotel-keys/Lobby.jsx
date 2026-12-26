// The reception: lamp, rack, bell, register and the drawer under the counter.
import { Arch, Bell, Key, LampFoot, Shade } from './art'
import s from './lobby.module.css'

// Before the script has started a key is a plain link to its room, written out further down the page.
export function Take({ ready, id, to = id, className, label, onTake, children }) {
  return ready ? (
    <button type="button" className={className} data-thing={id} aria-label={label} onClick={() => onTake(id)}>
      {children}
    </button>
  ) : (
    <a className={className} href={`#read-${to}`} aria-label={label}>
      {children}
    </a>
  )
}

export function KeyRow({ room, ready, onTake, loose }) {
  return (
    <li className={loose ? s.loose : s.hole}>
      <Take ready={ready} id={room.id} className={s.key} label={room.label} onTake={onTake}>
        {!loose && <span className={room.no ? s.plate : `${s.plate} ${s.word}`}>{room.no || 'Luggage'}</span>}
        <Key no={room.no} />
        <span className={room.kind === 'luggage' ? `${s.slip} ${s.tag}` : s.slip}>
          <span dir="auto">{room.slip}</span>
        </span>
      </Take>
    </li>
  )
}

// arrows move over the keys as they hang, whatever the number in a row
export function arrows(e) {
  const keys = [...e.currentTarget.querySelectorAll('button[data-thing]')]
  const at = keys.indexOf(document.activeElement)
  if (at < 0 || e.altKey || e.ctrlKey || e.metaKey) return
  const box = (k) => k.getBoundingClientRect()
  const here = box(keys[at])
  const mid = (b) => b.left + b.width / 2
  const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
  let to
  if (e.key === 'ArrowRight') to = keys[at + (rtl ? -1 : 1)]
  else if (e.key === 'ArrowLeft') to = keys[at + (rtl ? 1 : -1)]
  else if (e.key === 'Home') to = keys[0]
  else if (e.key === 'End') to = keys.at(-1)
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const down = e.key === 'ArrowDown' ? 1 : -1
    const far = (b) => (b.top - here.top) * down
    const near = keys.filter((k) => far(box(k)) > 8).sort((a, b) => far(box(a)) - far(box(b)) || Math.abs(mid(box(a)) - mid(here)) - Math.abs(mid(box(b)) - mid(here)))
    to = near[0]
  } else return
  e.preventDefault()
  to?.focus()
}

export default function Lobby({ m, ready, onTake, shut }) {
  const n = m.rack.length
  const style = { '--n': n }
  for (const c of [6, 4, 3]) {
    style[`--c${c}`] = Math.min(n, c) || 1
    style[`--r${c}`] = n > c && n % c ? c - (n % c) : 0
  }
  const strip = (c) => n <= c || n % c === 0
  return (
    <div className={s.lobby} style={style} role={ready ? 'main' : undefined} inert={shut || undefined} data-few={n < 4 || undefined} data-one={n === 1 || undefined}>
      <Arch />
      <div className={s.wall}>
        <div className={s.lamp}>
          <span className={s.beam} />
          <span className={s.stem} />
          <Shade />
        </div>
        {n > 0 && (
          <nav className={s.rack} aria-label="Room keys" onKeyDown={arrows}>
            <ul className={s.holes}>
              {m.rack.map((room) => (
                <KeyRow key={room.id} room={room} ready={ready} onTake={onTake} />
              ))}
              <li className={s.board} data-s6={strip(6) || undefined} data-s4={strip(4) || undefined} data-s3={strip(3) || undefined}>
                <dl className={s.floors}>
                  {m.floors.map(([no, what]) => (
                    <div key={no}>
                      <dt>
                        <span className={s.sr}>Floor </span>
                        {no}
                      </dt>
                      <dd>{what}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            </ul>
            <span className={s.dusk} />
          </nav>
        )}
      </div>

      <div className={s.counter}>
        <span className={s.top} />
        <div className={s.foot}>
          <LampFoot />
        </div>
        <div className={s.things}>
          {m.contact.length > 0 && (
            <div className={s.bell}>
              <Take ready={ready} id="bell" className={s.bellKey} label={`Leave a message: ways to reach ${m.name}`} onTake={onTake}>
                <Bell />
                <span className={s.card}>Leave a message</span>
              </Take>
            </div>
          )}
          <header className={s.register} data-open={m.about.length > 0 || undefined}>
            <div className={s.page}>
              <p className={s.head}>Guest</p>
              <h1 className={m.plain ? `${s.sign} ${s.printed}` : s.sign} style={{ '--fit': m.fit }} dir="auto">
                {m.name}
              </h1>
              {m.under && (
                <p className={s.under} dir="auto">
                  {m.under}
                </p>
              )}
            </div>
            {(m.remark || m.about.length > 0) && (
              <div className={s.page}>
                <p className={s.head}>Remarks</p>
                {m.remark && (
                  <p className={s.remark} dir="auto">
                    {m.remark}
                  </p>
                )}
                {m.about.length > 0 && (
                  <Take ready={ready} id="register" className={s.more} onTake={onTake}>
                    Read the register
                  </Take>
                )}
              </div>
            )}
          </header>
          {n > 0 && <p className={s.tent}>{n === 1 ? 'Take the key' : 'Take any key'}</p>}
        </div>
        <div className={s.front}>
          {m.drawer.length > 0 && (
            <Take ready={ready} id="drawer" to={m.drawer[0].id} className={s.drawer} onTake={onTake}>
              <span className={s.pull} />
              <span>
                {m.drawer.length} older {m.drawer.length === 1 ? 'key' : 'keys'}
              </span>
            </Take>
          )}
        </div>
      </div>
    </div>
  )
}
