// The plots of the street: pictures from buildings.jsx with the résumé's words lettered over them.
import { Bracket, Bunting, COURSES, GableWall, LowWall, PostBox, SchoolBack, ShopBack, ShopFront, StallBack, StallFront, StoreBack, StoreFront, VacantBack, VacantFront, paintsOf, shadeFor } from './buildings'
import { fitBoard, measureOf } from './fit'
import { Good, JarRow } from './goods'
import { IN_WINDOW } from './model'
import { v } from './paint'
import { Flower } from './street-things'
import Letters from './Letters'
import s from './street.module.css'

const Board = ({ fit, className = '', style }) => (
  <span className={`${s.boardText} ${className}`} style={{ '--fs': fit.size.toFixed(1), '--sx': fit.sx.toFixed(3), ...style }}>
    {fit.lines.map((l, i) => (
      <span key={i} className={s.line}>
        {i > 0 && ' '}
        <span className={s.squeeze} dir="auto">
          <Letters text={l} />
        </span>
      </span>
    ))}
  </span>
)

// The way in: one link per door, stretched over everything there is to press.
function Way({ d, act, children, H = 'h2', className }) {
  if (d.bare) return <span className={className}>{children}</span>
  return (
    <H className={className}>
      <a
        className={s.way}
        href={`#${d.id}`}
        draggable={false}
        data-stop={d.i}
        role={act.live ? 'button' : undefined}
        aria-haspopup={act.live ? 'dialog' : undefined}
        onClick={(e) => act.press(e, d.i)}
        onFocus={() => act.focus(d.i)}
        onKeyDown={(e) => e.key === ' ' && act.live && act.press(e, d.i)}
      >
        {children}
        {d.sub && <span className={s.sr}>, {d.sub}</span>}
      </a>
    </H>
  )
}

const Hanging = ({ text, n }) => {
  if (!text) return null
  const long = [...text].length
  return (
    <div className={s.hanging} data-shape={n % 3} aria-hidden="true">
      <Bracket />
      <span style={{ '--fs': long > 60 ? 11 : long > 34 ? 13 : long > 22 ? 16 : long > 12 ? 19 : 24 }}>
        <span className={s.clamp} dir="auto">
          {text}
        </span>
      </span>
    </div>
  )
}

// goods on their shelves, each with the first words of its ticket
function Window({ d, n }) {
  const points = d.points.slice(0, IN_WINDOW)
  if (points.length) {
    const rows = points.length > 2 ? [points.slice(0, Math.floor(points.length / 2)), points.slice(Math.floor(points.length / 2))] : [points]
    let k = -1
    return rows.map((row, r) => (
      <div key={r} className={s.shelf} data-big={rows.length === 1 || undefined}>
        {row.map((t) => {
          k++
          return (
            <span key={k} className={s.item}>
              <Good n={k + n} k={n} />
              <span className={s.ticket}>
                <span className={s.clamp} dir="auto">
                  {t}
                </span>
              </span>
            </span>
          )
        })}
      </div>
    ))
  }
  const line = d.text[0] || d.role
  return (
    <div className={s.shelf} data-big data-plain>
      <Good n={n + 1} k={n} />
      {line && (
        <span className={s.framed} data-short={[...line].length < 26 || undefined}>
          <span className={s.clamp} dir="auto">
            {line}
          </span>
        </span>
      )}
      <Good n={n + 4} k={n} />
    </div>
  )
}

const Stall = ({ d, n, act }) => (
  <li className={s.stall} data-plot-stop={d.i}>
    <div className={s.gap}>
      <LowWall w={250} />
    </div>
    <i className={s.mark} data-door={d.i} />
    <div className={s.barrow} data-window={d.i}>
      <StallBack n={n} />
      <div className={s.onTable} aria-hidden="true">
        {(d.points.length ? d.points : [d.text[0] || '', '']).slice(0, 3).map((t, i) => (
          <span key={i} className={s.item}>
            <Good n={n + i * 2 + 1} k={n + 1} />
          </span>
        ))}
      </div>
      <StallFront n={n} />
      <Way d={d} act={act} H="h3" className={s.stallName}>
        <Board fit={fitBoard(d.title, 164, 19, 15, 9)} />
      </Way>
      {d.text[0] && (
        <span className={s.stallNote} aria-hidden="true">
          <span className={s.clamp} dir="auto">
            {d.text[0]}
          </span>
        </span>
      )}
    </div>
  </li>
)
const Stalls = ({ list, act }) =>
  list.length > 0 && (
    <ul className={s.stalls}>
      {list.map((d) => (
        <Stall key={d.id} d={d} n={d.i} act={act} />
      ))}
    </ul>
  )

function Corner({ p, name, act }) {
  const d = p.door
  const cpl = measureOf(name, 3, 11)
  const lines = p.lettering ? measureOf(p.lettering, 5, 15) : 0
  return (
    <div className={s.gable}>
      <GableWall />
      <div className={s.bricks} style={{ '--courses': COURSES }} />
      <div className={s.lettered}>
        <h1 className={s.plate} style={{ '--cpl': cpl }}>
          <span dir="auto">{name}</span>
        </h1>
        {p.lettering && (
          <p className={s.sentence} style={{ '--cpl': lines }} dir="auto">
            <Letters text={p.lettering} />
          </p>
        )}
      </div>
      <i className={`${s.mark} ${s.cornerMark}`} data-door={d.i} data-corner="1" />
      {!d.bare && (
        <div className={s.notice} data-window={d.i}>
          <Way d={d} act={act} className={s.noticeName}>
            {d.title}
          </Way>
          <span className={`${s.clamp} ${s.noticeText}`} aria-hidden="true" dir="auto">
            {(d.bills[0]?.[1] || [d.sub]).join(' ')}
          </span>
        </div>
      )}
    </div>
  )
}

function Building({ p, act }) {
  const d = p.door
  if (p.kind === 'shop') {
    const { letter, wood } = paintsOf(p.n)
    return (
      <div className={s.building} style={{ '--letter': v(letter), '--shade': v(shadeFor(letter, wood)) }}>
        <ShopBack n={p.n} />
        <div className={s.window} data-window={d.i} aria-hidden="true">
          <Window d={d} n={p.n} />
        </div>
        <i className={s.dim} />
        <ShopFront n={p.n} />
        <Hanging text={d.role} n={p.n} />
        {d.when && (
          <span className={s.fanlight} aria-hidden="true">
            {d.when}
          </span>
        )}
        <Way d={d} act={act} className={s.fascia}>
          <Board fit={fitBoard(d.title, 268, 31, 20)} />
        </Way>
        <i className={s.mark} data-door={d.i} />
      </div>
    )
  }
  if (p.kind === 'store')
    return (
      <div className={s.building} data-kind="store" style={{ '--letter': v('cream') }}>
        <StoreBack />
        <div className={s.window} data-window={d.i} aria-hidden="true">
          {d.shelves.slice(0, 3).map((g, i) => (
            <div key={i} className={s.jars}>
              {g.name && (
                <span className={s.clamp} dir="auto">
                  {g.name}
                </span>
              )}
              <JarRow count={g.jars.length} k={i} />
            </div>
          ))}
        </div>
        <i className={s.dim} />
        <StoreFront />
        <Hanging text={d.sub} n={1} />
        <Way d={d} act={act} className={s.fascia}>
          <Board fit={fitBoard(d.title, 330, 44, 26)} />
        </Way>
        <i className={s.mark} data-door={d.i} />
      </div>
    )
  if (p.kind === 'school') {
    const five = d.papers.slice(0, 3)
    return (
      <div className={s.building} data-kind="school" style={{ '--letter': v('navy'), '--shade': v('gold') }}>
        <SchoolBack />
        {p.stone && (
          <span className={s.stone} aria-hidden="true">
            {p.stone}
          </span>
        )}
        <div className={s.window} data-window={d.i} aria-hidden="true">
          {five.map((e, i) => (
            <span key={i} className={s.certificate}>
              <span className={s.clamp} dir="auto">
                {e.title || e.from}
              </span>
              {e.when && <small>{e.when}</small>}
            </span>
          ))}
        </div>
        <i className={s.dim} />
        <Way d={d} act={act} className={s.fascia}>
          <Board fit={fitBoard(d.title, 236, 28, 18)} />
        </Way>
        <i className={s.mark} data-door={d.i} />
      </div>
    )
  }
  if (p.kind === 'vacant')
    return (
      <div className={s.building} style={{ '--letter': v('navy'), '--shade': v('cream') }}>
        <VacantBack />
        <span className={s.whitewash} data-window={d.i} aria-hidden="true">
          <span className={s.clamp} dir="auto">
            {d.text[0]}
          </span>
        </span>
        <VacantFront />
        <Way d={d} act={act} className={s.fascia}>
          <Board fit={fitBoard(d.title, 204, 32, 24)} style={{ marginInlineEnd: 'calc(60 * var(--u))' }} />
        </Way>
        <i className={s.mark} data-door={d.i} />
      </div>
    )
  return null
}

function End({ d, act }) {
  return (
    <div className={s.end}>
      <div className={s.gap}>
        <LowWall w={620} />
      </div>
      <span className={s.tub}>
        <Flower />
      </span>
      <i className={s.mark} data-door={d.i} />
      {!d.bare && (
        <div className={s.cork} data-window={d.i}>
          <Way d={d} act={act} className={s.corkName}>
            {d.title}
          </Way>
          <div className={s.pinned} aria-hidden="true">
            {d.links.slice(0, 4).map((l, i) => (
              <span key={i}>
                <span className={s.clamp}>{l.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <span className={s.postbox}>
        <PostBox />
      </span>
    </div>
  )
}

export default function Plot({ p, name, act }) {
  if (p.kind === 'corner') return <Corner p={p} name={name} act={act} />
  if (p.kind === 'end') return <End d={p.door} act={act} />
  if (p.kind === 'market')
    return (
      <>
        <div className={s.arch}>
          <div className={s.gap}>
            <LowWall w={250} />
          </div>
          <span className={s.bunting}>
            <Bunting />
          </span>
          <h2>
            <Board fit={fitBoard(p.title, 176, 30, 20)} />
          </h2>
        </div>
        <Stalls list={p.stalls} act={act} />
      </>
    )
  return (
    <>
      <Building p={p} act={act} />
      <Stalls list={p.stalls} act={act} />
    </>
  )
}

// how long each plot is, and where in it the figure stands: the nearer things are placed between those points
export const lengthOf = (p) => ({ corner: 0, shop: 320, market: 250, store: 400, school: 380, vacant: 320, end: 620 })[p.kind] + p.stalls.length * 250
export const DOOR = 50
