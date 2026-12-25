// The words, and how a cluster is printed. The same print is used three ways: as the real section
// (`live`), as the copy seen through each loose piece, and, unpositioned, on the page without scripts.
import { Fragment } from 'react'
import { chunks } from './plan'
import s from './print.module.css'

const Title = ({ as: As = 'div', live, ...rest }) => {
  const Tag = live ? As : 'div'
  return <Tag {...rest} />
}

// A link only in the real section. In a copy it is just the words.
function Go({ href, live, children, className }) {
  return live && href ? (
    <a className={className} href={href} target={/^https?:/.test(href) ? '_blank' : undefined} rel="noreferrer">
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  )
}

function Rest({ live, onRead, children = 'Read the rest' }) {
  return live && onRead ? (
    <button type="button" className={s.rest} onClick={onRead}>
      {children}
    </button>
  ) : (
    <span className={s.rest}>{children}</span>
  )
}

// years read from left to right in every script
const When = ({ at, as: As = 'p', className = s.when }) => (
  <As className={className}>
    <bdi dir="ltr">{at}</bdi>
  </As>
)

function Told({ said, shown }) {
  const [first, ...points] = said ? shown : [null, ...shown]
  return (
    <>
      {first && <p dir="auto">{first}</p>}
      {points.length > 0 && (
        <ul className={s.points}>
          {points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const BLOCKS = {
  name: ({ data: m, live, px }) => (
    <div className={s.name}>
      <Title as="h1" live={live} className={s.letters} style={px ? { fontSize: px.px } : undefined} dir="auto">
        {px?.whole
          ? m.name.split(/\s+/).map((w, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                {chunks(w, px.phone).map((part, k) => (
                  <span key={k} className={s.keep}>
                    {part}
                  </span>
                ))}
              </Fragment>
            ))
          : m.name}
      </Title>
      {m.label && (
        <p className={s.label} dir="auto">
          {m.label}
        </p>
      )}
      {m.where && (
        <p className={s.where} dir="auto">
          {m.where}
        </p>
      )}
      {m.sentence && (
        <p className={s.sentence} dir="auto">
          {m.sentence}
        </p>
      )}
    </div>
  ),
  about: ({ data, live, flow, onRead }) => (
    <div className={`${s.text} ${s.about}`}>
      <Title as="h2" live={live} className={s.heading}>
        About
      </Title>
      {(flow ? data.all : data.shown).map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {data.more && !flow && <Rest live={live} onRead={onRead && (() => onRead({ title: 'About', items: [{ texts: data.all, said: true, plain: true }] }))} />}
    </div>
  ),
  heading: ({ data, live }) => (
    <div className={`${s.text} ${s.top}`}>
      <Title as="h2" live={live} className={s.heading}>
        {data.text}
      </Title>
    </div>
  ),
  role: ({ data: j, live }) => (
    <div className={`${s.text} ${s.role}`}>
      <Title as="h3" live={live} className={s.title} dir="auto">
        {j.title}
      </Title>
      {j.said && j.org && (
        <p className={s.org} dir="auto">
          <Go live={live} href={j.url}>
            {j.org}
          </Go>
        </p>
      )}
      {j.said && j.when && <When at={j.when} />}
    </div>
  ),
  where: ({ data: j, live }) => (
    <div className={`${s.text} ${s.side}`}>
      {j.org && (
        <p className={s.place} dir="auto">
          <Go live={live} href={j.url}>
            {j.org}
          </Go>
        </p>
      )}
      {j.when && <When at={j.when} />}
    </div>
  ),
  done: ({ data: j, live, flow, onRead }) => (
    <div className={`${s.text} ${s.side}`}>
      <Told said={j.told} shown={flow ? j.texts : j.shown} />
      {j.more && !flow && <Rest live={live} onRead={onRead && (() => onRead({ title: j.title, sub: [j.org, j.when].filter(Boolean).join(', '), items: [{ texts: j.texts, said: j.told }] }))} />}
    </div>
  ),
  older: ({ data, live, flow, onRead }) => (
    <div className={s.text}>
      <Title as="h2" live={live} className={s.heading}>
        Earlier work
      </Title>
      <ul className={s.older}>
        {data.map((j) => (
          <li key={j.id} dir="auto">
            <b>{j.title}</b>
            {j.org && (
              <Go live={live} href={j.url} className={s.olderAt}>
                {j.org}
              </Go>
            )}
            {j.when && <When as="span" at={j.when} />}
          </li>
        ))}
      </ul>
      {!flow && data.some((j) => j.texts.length > 0) && (
        <Rest live={live} onRead={onRead && (() => onRead({ title: 'Earlier work', items: data.map((j) => ({ name: j.title, sub: [j.org, j.when].filter(Boolean).join(', '), texts: j.texts, said: j.told, url: j.url })) }))}>
          Read what was done
        </Rest>
      )}
    </div>
  ),
  project: ({ data: p, live, flow, onRead }) => (
    <div className={s.text}>
      <Title as="h3" live={live} className={s.title} dir="auto">
        {p.name}
      </Title>
      {p.when && <When at={p.when} />}
      <Told said={p.said} shown={flow ? p.texts : p.shown} />
      {p.keywords.length > 0 && (
        <p className={s.words} dir="auto">
          {p.keywords.join(' · ')}
        </p>
      )}
      {(p.url || (p.more && !flow)) && (
        <p className={s.links}>
          {p.url && (
            <Go live={live} href={p.url} className={s.link}>
              {p.link}
            </Go>
          )}
          {p.more && !flow && <Rest live={live} onRead={onRead && (() => onRead({ title: p.name, sub: p.when, items: [{ texts: p.texts, said: p.said, url: p.url }] }))} />}
        </p>
      )}
    </div>
  ),
  subject: ({ data: e, live }) => (
    <div className={s.text}>
      <Title as="h3" live={live} className={s.title} dir="auto">
        {e.at ? e.what : <Go live={live} href={e.url}>{e.what}</Go>}
      </Title>
    </div>
  ),
  school: ({ data: e, live, flow, stack }) => (
    <div className={`${s.text} ${stack ? s.tight : s.side}`}>
      {e.at && (
        <p className={s.org} dir="auto">
          <Go live={live} href={e.url}>
            {e.at}
          </Go>
        </p>
      )}
      {(flow || stack) && e.when && <When at={e.when} />}
    </div>
  ),
  years: ({ data: e }) => <div className={`${s.text} ${s.date}`}>{e.when && <When at={e.when} className={s.years} />}</div>,
  note: ({ data: n, live, flow, onRead }) => (
    <div className={`${s.text} ${n.bare ? s.tight : ''}`}>
      {n.kicker && !n.bare && <p className={s.kicker}>{n.kicker}</p>}
      {!n.bare && (
        <Title as="h3" live={live} className={s.title} dir="auto">
          {n.title}
        </Title>
      )}
      {(flow ? n.all : n.shown).map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {n.url && (
        <p className={s.links}>
          <Go live={live} href={n.url} className={s.link}>
            {n.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
          </Go>
        </p>
      )}
      {n.more && !flow && <Rest live={live} onRead={onRead && (() => onRead({ title: n.title, items: [{ texts: n.all, said: true, plain: true }] }))} />}
    </div>
  ),
}

export function Words({ block, ...rest }) {
  const Block = BLOCKS[block.type]
  return <Block data={block.data} {...rest} />
}

const EDGE = 40

// One whole cluster at its final size. `near` limits a copy to what one piece can show.
export function Print({ c, live, px, near, onRead }) {
  const seen = (x, y, w, h) => !near || (x < near.x + near.w + EDGE && x + w > near.x - EDGE && y < near.y + near.h + EDGE && y + h > near.y - EDGE)
  return (
    <>
      {c.rows.map((r, i) => {
        const last = i === c.rows.length - 1
        if (!seen(-EDGE, r.y - (i ? 0 : EDGE), c.w + 2 * EDGE, r.h + (last ? 2 * EDGE : EDGE))) return null
        const top = i ? r.y : -EDGE
        let down = r.drop
        return (
          <div key={r.id}>
            <div className={s.face} style={{ left: -EDGE, top, width: c.w + 2 * EDGE, height: r.y + r.h + (last ? EDGE : 0) - top }} />
            {r.pictureId && (
              <svg className={s.scene} style={{ top: r.y, clipPath: i ? `inset(0 -${EDGE}px -${EDGE}px)` : undefined }} width={c.w} height={r.h} aria-hidden="true" focusable="false">
                <use href={`#${r.pictureId}`} />
              </svg>
            )}
            {r.blocks.map((b) => {
              const at = r.y + down
              if (r.stack) down += b.tall
              if (!seen(b.x - EDGE, at - EDGE, b.w + 2 * EDGE, r.h + 2 * EDGE)) return null
              const l = b.x < 1 ? EDGE : 0
              const rr = b.x + b.w > c.w - 1 ? EDGE : 0
              return (
                <div key={b.id}>
                  {b.bg && <div className={s.face} style={{ left: b.x - l, top: r.y, width: b.w + l + rr, height: r.h + (last ? EDGE : 0), background: `var(--${b.bg})` }} />}
                  <div className={s.block} dir={c.rtl ? 'rtl' : undefined} data-text={live ? '' : undefined} style={{ left: b.x, top: at, width: b.w }}>
                    <Words block={b} live={live} px={px} stack={r.stack} onRead={onRead} />
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
      {c.cordId && (
        <svg className={s.scene} style={{ top: 0 }} width={c.w} height={c.h} aria-hidden="true" focusable="false">
          <use href={`#${c.cordId}`} />
        </svg>
      )}
    </>
  )
}

// A strip of the border: one skill on each straight-edged piece.
export function Strip({ part, live }) {
  const List = live ? 'ul' : 'div'
  const Item = live ? 'li' : 'div'
  return (
    <List className={s.strip}>
      {part.items.map((it, i) => {
        if (live && !it.skill) return null
        return (
          <Item key={i} className={s.skill} data-side={part.side} style={{ left: it.x, top: it.y, width: it.w, height: it.h }} data-text={live ? '' : undefined}>
            {it.skill ? (
              <span className={s.skillIn}>
                <b dir="auto">{it.skill.name}</b>
                {it.skill.group && <small dir="auto">{it.skill.group}</small>}
              </span>
            ) : null}
          </Item>
        )
      })}
    </List>
  )
}

// the ink band and the coloured lines printed under a strip
export function Band({ part }) {
  const flat = part.side === 'top' || part.side === 'bottom'
  return (
    <>
      <div className={s.band} />
      {part.items.map((it, i) => (
        <span
          key={i}
          className={it.skill ? s.stripe : s.dots}
          style={{
            background: it.skill ? `var(--${['coral', 'mustard', 'teal', 'face'][it.skill.k % 4]})` : undefined,
            ...(flat ? { left: it.x, width: it.w, height: 9, [part.side === 'top' ? 'top' : 'bottom']: 0 } : { top: it.y, height: it.h, width: 9, [part.side]: 0 }),
          }}
        />
      ))}
    </>
  )
}
