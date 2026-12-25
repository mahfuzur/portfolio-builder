// One row across the divide: what the résumé gives for work on one side, and what it gives for the rest on the other.
import { plainUrl } from '../../lib/format'
import s from './two-sides.module.css'

const SIDE = { work: 'Work', life: 'Life' }

// Folds to nothing by height, so what is below closes up and nothing flashes.
export function Fold({ off, className = '', children }) {
  return (
    <div className={`${s.fold} ${className}`} data-off={off || undefined}>
      <div className={s.foldIn}>{children}</div>
    </div>
  )
}

function Item({ x, off, following, lit, pinned, act }) {
  const pressable = x.dated || following
  const title = (
    <>
      <span className={s.full} data-tip="">
        {x.title}
      </span>
      <span className={s.cut} data-tip="">
        {x.chip}
      </span>
    </>
  )
  return (
    <Fold off={off}>
      <article
        className={`${s.item} ${x.voice ? s.voice : ''}`}
        data-item={x.id}
        data-lit={lit || undefined}
        onPointerEnter={x.dated ? (e) => e.pointerType === 'mouse' && act.point(x.id) : undefined}
        onPointerLeave={x.dated ? () => act.point(null) : undefined}
      >
        {(x.kind || x.when) && (
          <p className={s.over}>
            {x.kind && <span>{x.kind}</span>}
            {x.when && <span dir="ltr">{x.when}</span>}
          </p>
        )}
        <h3 className={s.title}>
          <span className={s.sr}>{SIDE[x.side]}: </span>
          {pressable ? (
            <button
              type="button"
              aria-label={x.title}
              aria-pressed={following ? undefined : pinned}
              aria-describedby={x.partners.length ? `${x.id}-across` : undefined}
              onClick={(e) => act.press(x, following, e.currentTarget)}
              onFocus={(e) => x.dated && e.currentTarget.matches(':focus-visible') && act.point(x.id)}
              onBlur={() => act.point(null)}
            >
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        <div className={s.detail}>
          <div className={s.detailIn}>
            {x.sub && (
              <p className={s.sub}>
                {x.sub}
              </p>
            )}
            {x.text.map((t, i) => (
              <p key={i} className={s.text}>
                {t}
              </p>
            ))}
            {x.points.length > 0 && (
              <ul className={s.points}>
                {x.points.map((t, i) => (
                  <li key={i}>
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {x.tags?.length > 0 && <p className={s.tags}>{x.tags.join(', ')}</p>}
            {x.words && (
              <ul className={s.words}>
                {x.words.map((w, i) => (
                  <li key={i}>
                    {w.name}
                    {w.keywords.length > 0 && <span>{w.keywords.join(', ')}</span>}
                  </li>
                ))}
              </ul>
            )}
            {x.groups && (
              <div className={s.groups}>
                {x.groups.map((g, i) => (
                  <Group key={i} g={g} />
                ))}
              </div>
            )}
            {x.url && (
              <p className={s.link}>
                <a href={x.url}>{plainUrl(x.url)}</a>
              </p>
            )}
            {x.partners.length > 0 && (
              <p className={s.across} id={`${x.id}-across`}>
                {x.partners.map((p) => (
                  <span key={p.id}>
                    Across, {p.label === 'now' ? 'now' : `both in ${p.label}`}: {p.title}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </article>
    </Fold>
  )
}

function Group({ g }) {
  return (
    <div className={s.group}>
      {g.name && <h4>{g.name}</h4>}
      <ul>
        {g.words.map((w, i) => (
          <li key={i}>
            {w}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Row({ r, off, sides, following, lit, pin, act, heading }) {
  const seen = (x) => sides[x.side] && !off.has(x.layer)
  const skills = r.skills.length > 0 && sides.work && !off.has('skills')
  const cell = (side) => {
    const items = r[side]
    const gap = r[`${side}Gap`]
    const visible = items.filter(seen).length
    const bars = Math.min(visible, 4)
    return (
      <div className={`${s.cell} ${s[side]}`}>
        <span className={s.year} aria-hidden="true">
          {r.marks[side === 'work' ? 0 : 1]}
        </span>
        <div className={s.body}>
          <div className={s.bodyIn}>
            {side === 'work' && r.skills.length > 0 && (
              <div className={s.margin} data-off={!skills || undefined}>
                <Fold off={!skills}>
                  <h3 className={s.sr}>Work: skills named here</h3>
                  {r.skills.map((g, i) => (
                    <Group key={i} g={g} />
                  ))}
                </Fold>
              </div>
            )}
            <div className={s.items}>
              {items.map((x) => (
                <Item key={x.id} x={x} off={!seen(x)} following={following === side} lit={lit.has(x.id)} pinned={pin === x.id} act={act} />
              ))}
              {gap && (
                <Fold off={!sides[side]}>
                  <div className={s.gap} data-gap="" data-lit={(r.job && lit.has(r.job.id)) || undefined}>
                    <div className={s.detail}>
                      <p className={s.detailIn}>
                        <span className={s.sr}>{SIDE[side]}: </span>
                        {gap}
                      </p>
                    </div>
                  </div>
                </Fold>
              )}
            </div>
          </div>
        </div>
        {/* on a phone the side that follows is a strip: a bar for each thing on it, a dotted ring for none */}
        <span className={s.mark} aria-hidden="true" data-mark="">
          {bars ? Array.from({ length: bars }, (_, i) => <i key={i} />) : gap ? <b /> : null}
        </span>
      </div>
    )
  }
  const visible = [...r.work, ...r.life].some(seen) || skills
  return (
    <Fold off={!visible}>
      <section className={`${s.grid} ${s.row}`} data-row="" data-undated={r.undated}>
        <h2 className={s.sr}>{heading}</h2>
        {cell('work')}
        {cell('life')}
      </section>
    </Fold>
  )
}
