import { plainUrl } from '../../lib/format'
import Painting from './Painting'
import { seedOf } from './brush'
import { FLOOR, fit } from './layout'
import { prop, sideTable, table } from './props'
import { STANDING, cloth, easel, flat, fullSet, house, stageDoor } from './scenery'
import s from './theatre.module.css'

const px = (n) => `${Math.round(n * 10) / 10}px`

// text set in placard type at the size that fits, cut off politely if even the smallest does not
function Fitted({ as: Tag = 'p', className, w, h, max, min, children }) {
  const size = fit(children, w, h, max, min)
  return (
    <Tag className={`${s.fitted} ${className}`} style={{ fontSize: size, WebkitLineClamp: Math.max(1, Math.floor(h / (size * 1.08))) }}>
      {children}
    </Tag>
  )
}

function Card({ item, w, h, now, onBegin, begin }) {
  const inner = w - Math.min(34, w * 0.16)
  const style = { width: w, height: h }
  if (item.art === 'title')
    return (
      <div className={`${s.card} ${s.titleCard}`} style={style}>
        {h > 165 && (
          <p className={s.cardSmall} aria-hidden="true">
            Tonight
          </p>
        )}
        <div aria-hidden="true">
          <Fitted className={s.cardTitle} w={inner} h={h - (begin ? 84 : 38) - (h > 165 ? 34 : 0)} max={Math.min(74, h * 0.32)} min={16}>
            {item.title}
          </Fitted>
        </div>
        {begin && (
          <button type="button" className={s.begin} onClick={onBegin} tabIndex={now ? 0 : -1}>
            {begin}
          </button>
        )}
      </div>
    )
  const small = Math.max(14, Math.min(19, w * 0.078))
  // what the other lines take: the employer on as many lines as it needs, the years, the gaps and the margin
  const subLines = item.sub ? Math.min(3, Math.ceil(([...item.sub].length * small * 0.5) / inner)) : 0
  const others = (item.when ? small * 1.3 : 0) + 34
  // on a very low stage there is no room for the employer, who is named on the board as well
  const roomy = h - others - subLines * small * 1.12 > 38
  const spare = others + (roomy ? subLines * small * 1.12 : 0)
  return (
    <div className={s.card} style={style}>
      <Fitted as="h3" className={s.cardTitle} w={inner} h={Math.max(28, h - spare)} max={Math.min(40, h * 0.27)} min={14}>
        {item.title}
      </Fitted>
      {item.sub && (
        <p className={roomy ? s.cardSub : s.unseen} style={{ fontSize: small }}>
          {item.url ? (
            <a href={item.url} tabIndex={now ? 0 : -1}>
              {item.sub}
            </a>
          ) : (
            item.sub
          )}
        </p>
      )}
      {item.when && (
        <p className={s.cardWhen} style={{ fontSize: small * 1.12 }}>
          {item.when}
        </p>
      )}
    </div>
  )
}

function Door({ item, w, h, now, paint, rank, rtl, onProgramme }) {
  const doorW = Math.min(w * 0.3, h * 0.44)
  const signW = w - doorW - w * 0.13
  return (
    <>
      <Painting w={w} h={h} rank={rank} seed="door" draw={(b, W, H) => stageDoor(b, W, H, paint, rtl ? W - doorW - W * 0.05 : W * 0.05, doorW)} />
      <div className={s.sign} style={{ width: signW, maxHeight: h * 0.92, [rtl ? 'left' : 'right']: w * 0.035 }}>
        <h3 className={s.signTitle}>{item.title}</h3>
        <ul>
          {item.links.map((l, i) => (
            <li key={i}>
              <a href={l.href} tabIndex={now ? 0 : -1}>
                <span>{l.label}</span>
                <b dir="auto">{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
        {item.more > 0 && (
          <button type="button" onClick={onProgramme} tabIndex={now ? 0 : -1}>
            {item.more} more in the programme
          </button>
        )}
      </div>
    </>
  )
}

// One act: its cloth is hung elsewhere; this is everything that stands on the boards.
// `state` is on, gone or waiting. What is not on stands in the wings.
export function Scene({ act, set, geo, state, current, shift, paint, colors, rank, first, onPick, onBegin, begin, onProgramme }) {
  const { w: W, h: H } = geo.opening
  const on = state === 'on'
  const away = (x) => (on ? 0 : (x < set.world / 2 ? -1 : 1) * (Math.min(W, set.world) * 0.62 + 170))
  const slide = (x, i = 0) => ({ transform: `translateX(${px(away(x))})`, transitionDelay: on ? `${0.12 + (i % 5) * 0.05}s` : `${(i % 5) * 0.03}s` })
  const long = act.place === 'table' ? set.items.filter((it) => !it.apart) : []
  const left = long.length ? Math.min(...long.map((it) => it.x)) - long[0].slot * 0.5 : 0
  const cover = colors.curtain

  return (
    <section className={s.scene} data-state={state} aria-label={act.title ? `${act.name}: ${act.title}` : 'Tonight'} inert={!on}>
      <div className={s.track} style={{ width: set.world, transform: `translateX(${px(shift)})` }}>
        {act.place === 'set' && (
          <div className={s.piece} style={{ left: 0, top: 0, ...slide(0) }}>
            <Painting w={W} h={H * 0.92} rank={rank} seed={`set ${colors.scenery}`} draw={(b, w, h) => fullSet(b, w, h, paint)} />
          </div>
        )}
        {long.length > 0 && (
          <div className={s.piece} style={{ left: left - 8, top: H * 0.585, ...slide(0) }}>
            <Painting w={long[0].slot * long.length + 16} h={H * 0.35} rank={rank} seed={`table ${cover}`} draw={(b, w, h) => table(b, w, h, cover, colors.gilt)} />
          </div>
        )}
        <ol>
        {act.items.map((item, i) => {
          const it = set.items[i]
          const now = on && current === i
          const at = { left: it.x - it.w / 2, top: H * it.base - it.h, width: it.w, height: it.h }
          const pick = () => onPick(first + i)
          if (it.tag) {
            const url = item.url
            return (
              <li key={i} className={s.piece} style={{ left: it.x - it.slot / 2, top: 0, width: it.slot, height: H, ...slide(it.x, i) }} onClick={pick} aria-current={now || undefined}>
                {it.apart && (
                  <Painting
                    className={s.behind}
                    style={{ left: it.slot * 0.08, top: H * 0.585 }}
                    w={it.slot * 0.84}
                    h={H * 0.36}
                    rank={rank}
                    seed={`side ${colors.scenery}`}
                    draw={(b, w, h) => sideTable(b, w, h, paint.main, colors.gilt)}
                  />
                )}
                <Painting className={s.behind} style={{ left: (it.slot - it.w) / 2, top: H * 0.612 - it.h }} unit w={it.w} h={it.h} rank={rank} seed={`${item.title} ${i} ${colors.scenery}`} draw={(b) => prop(b, paint, i)} />
                <div className={s.tag} style={{ left: (it.slot - it.tag.w) / 2, top: H * it.tag.y, width: it.tag.w, height: it.tag.h }}>
                  <Fitted as="h3" className={s.cardTitle} w={it.tag.w - 22} h={it.tag.h - (item.when ? 19 : 0) - (url ? 23 : 0) - 14} max={26} min={14}>
                    {item.title}
                  </Fitted>
                  {item.when && <p className={s.cardWhen}>{item.when}</p>}
                  {url && (
                    <a href={url} tabIndex={now ? 0 : -1} className={s.tagLink}>
                      See it<span className={s.unseen}>: {plainUrl(url)}</span>
                    </a>
                  )}
                </div>
              </li>
            )
          }
          return (
            <li key={i} className={s.piece} style={{ ...at, ...slide(it.x, i) }} onClick={pick} aria-current={now || undefined}>
              {it.back && (
                <Painting
                  className={s.behind}
                  style={{ left: (it.w - it.back.w) / 2, top: H * it.back.base - it.back.h - at.top }}
                  unit
                  w={it.back.w}
                  h={it.back.h}
                  rank={rank}
                  seed={`${act.place} ${i} ${colors.scenery}`}
                  draw={(b, w, h) => (act.place === 'street' ? house : flat)(b, h, paint, i)}
                />
              )}
              <span className={s.shade} />
              {it.card && (
                <>
                  <Painting className={s.behind} style={{ left: 0, top: 0 }} w={it.w} h={it.h} rank={rank} seed={`easel ${i}`} draw={(b, w, h) => easel(b, w, h, it.card.w, it.card.h)} />
                  <Card item={item} w={it.card.w} h={it.card.h} now={now} onBegin={onBegin} begin={begin} />
                </>
              )}
              {item.art === 'door' && <Door item={item} w={it.w} h={it.h} now={now} paint={paint} rank={rank} rtl={geo.rtl} onProgramme={onProgramme} />}
              {STANDING[item.art] && (
                <>
                  <Painting unit w={it.w} h={it.h} rank={rank} seed={item.art} draw={(b, w, h) => STANDING[item.art](b, h, paint)} />
                  <h3 className={s.unseen}>{item.title}</h3>
                </>
              )}
            </li>
          )
        })}
        </ol>
      </div>
    </section>
  )
}

export function Cloth({ act, geo, on, paint, rank }) {
  const { w, h } = geo.opening
  return (
    <div className={s.cloth} data-on={on}>
      <Painting w={w} h={h * FLOOR + 2} rank={rank} scale={1.5} seed={`cloth ${act.place} ${seedOf(paint.main)}`} draw={(b, W, H) => cloth(b, W, H, paint, act.place)} />
    </div>
  )
}
