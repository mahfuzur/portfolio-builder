import { useMemo, useState } from 'react'
import { BACK, depth, makeScene, partFor, seen } from './scenes'
import { mix } from './model'
import s from './paper-diorama.module.css'

const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`

// the light a sheet still gets, between the tones worked out for whole places in depth
function toneAt(tones, L) {
  const at = Math.min(tones.length - 1, Math.max(0, L))
  const i = Math.min(tones.length - 2, Math.floor(at))
  return mix(tones[i], tones[i + 1], at - i)
}

const dull = (a) => a.lit || a.halo || a.star || a.line || a.rib || a.dim

function Art({ id, sheet, W, H, tones, lamp }) {
  const tone = toneAt(tones, sheet.L)
  const g = `pd-${id}-${sheet.key}`
  const solid = sheet.art.filter((a) => a.d && !dull(a))
  return (
    <svg className={s.art} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" data-turned={sheet.turned}>
      <defs>
        <radialGradient id={g} gradientUnits="userSpaceOnUse" cx={W / 2} cy={H * 0.42} r={W * 0.55}>
          <stop offset="0" stopColor={mix(tone, lamp, 0.07 + 0.035 * Math.max(0, sheet.L))} />
          <stop offset="1" stopColor={tone} />
        </radialGradient>
      </defs>
      <g className={s.cast} transform={`translate(0 ${4 + H * 0.008})`} filter="url(#pd-soft)">
        {solid.map((a, i) => (
          <path key={i} d={a.d} />
        ))}
      </g>
      {sheet.art.map((a, i) => {
        if (a.halo) return <circle key={i} cx={a.halo[0]} cy={a.halo[1]} r={a.halo[2]} fill="url(#pd-halo)" opacity={a.o} />
        if (a.star) return <circle key={i} cx={a.star[0]} cy={a.star[1]} r={a.star[2]} fill={lamp} />
        if (a.line) return <path key={i} d={a.line} className={a.rib ? s.rib : a.sash ? s.sash : a.tassel ? s.tassel : a.thick ? s.rope : s.string} style={a.sash ? { stroke: tone } : undefined} />
        const fill = a.c || (a.cloud && mix(lamp, '#ffffff', 0.5)) || (a.hull && mix(tone, '#141a29', 0.35)) || (a.lit ? 'url(#pd-pane)' : a.dim ? mix(tone, '#1a110c', 0.45) : a.belly === 'near' ? 'url(#pd-belly)' : a.belly ? mix(tone, lamp, 0.62) : a.dark ? '#1b1a22' : a.pale ? mix(tone, lamp, 0.3) : `url(#${g})`)
        return (
          <g key={i}>
            <path d={a.d} fill={fill} className={dull(a) ? undefined : s.cutEdge} />
            {!dull(a) && <path d={a.d} fill="url(#pd-grain)" />}
          </g>
        )
      })}
    </svg>
  )
}

const Lines = ({ it, by, max }) => (
  <>
    <b style={{ WebkitLineClamp: max || 2 }}>{it.title}</b>
    {by && <span style={{ WebkitLineClamp: 2 }}>{by}</span>}
  </>
)

function Item({ sheet, it, W, H, chosen, onPick, onPeek, box }) {
  const { item } = sheet
  const k = seen(sheet.L)
  const style = {
    left: pct(item.x, W),
    top: pct(item.y, H),
    width: pct(item.w, W),
    height: item.h && (item.kind === 'step' ? undefined : pct(item.h, H)),
    minHeight: item.h ? pct(item.h, H) : `${(44 / k).toFixed(1)}px`,
    fontSize: `${((item.size || 17) / k).toFixed(2)}px`,
    '--stay': sheet.stay ? 'calc(var(--slide) * -1)' : undefined,
  }
  const kind = `${s.item} ${s[item.kind]}`
  const inside = (
    <span className={s.paper}>
      <Lines it={it} by={item.by} max={item.kind === 'lantern' || item.kind === 'moon' ? 3 : 2} />
    </span>
  )
  if (item.kind === 'pennant')
    return (
      <a className={kind} style={style} href={it.href} data-item={item.i}>
        {inside}
      </a>
    )
  return (
    <button
      type="button"
      className={kind}
      style={style}
      data-item={item.i}
      aria-expanded={chosen}
      aria-controls={`${box.id}-card-${item.i}`}
      onClick={(e) => onPick(item.i, e.detail === 0)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && onPeek(item.i)}
      onBlur={() => onPeek(null)}
    >
      {inside}
    </button>
  )
}

const Out = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)

// what the mat says about one item
function Card({ it, id, open, tag: Tag = 'h3' }) {
  const by = it.by || it.years
  return (
    <article id={id} className={s.card} data-open={open || undefined} tabIndex={-1}>
      <header>
        {it.title && <Tag>{(it.by && !it.own) || !it.href || it.name ? it.title : <Out href={it.href}>{it.title}</Out>}</Tag>}
        {by && (
          <p className={s.by}>
            {it.by && <Out href={!it.own && it.href}>{it.by}</Out>}
            {it.years && <span dir="ltr">{it.years}</span>}
          </p>
        )}
      </header>
      <div className={s.body}>
        {it.name && (
          <p>
            <Out href={it.href}>{it.name}</Out>
          </p>
        )}
        {it.text?.map((p, i) => <p key={i}>{p}</p>)}
        {it.points?.length > 0 && (
          <ul className={it.inline ? s.inline : s.points}>
            {it.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
        {it.words?.length > 0 && (
          <ul className={s.inline}>
            {it.words.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
        {it.list?.length > 0 && (
          <ul className={s.list}>
            {it.list.map((x, i) => (
              <li key={i}>
                <b>{x.by || !x.href ? x.title : <Out href={x.href}>{x.title}</Out>}</b>
                {(x.by || x.years) && (
                  <span>
                    {x.by && <Out href={x.href}>{x.by}</Out>}
                    {x.by && x.years && ', '}
                    <bdi dir="ltr">{x.years}</bdi>
                  </span>
                )}
                {x.text?.map((p, j) => <p key={j}>{p}</p>)}
                {[x.points, x.words].map((l, j) => l?.length > 0 && <p key={`l${j}`}>{l.join(', ')}</p>)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}

export default function Box({ box, size, sheets: { tones, sky }, lamp, live, turn, far, name }) {
  const [W, H] = size
  const scene = useMemo(() => makeScene(box, W, H, turn), [box, W, H, turn])
  const story = box.first && box.story.length > 0
  const [picked, setPicked] = useState(story ? -1 : 0)
  const [peek, setPeek] = useState(null)
  // in the first box and among the boats nothing is chosen until the visitor chooses
  const [touched, setTouched] = useState(false)
  const lead = peek ?? (touched || !box.first ? picked : null)
  const slides = useMemo(() => (live && lead !== null && box.id !== 'contact' ? partFor(scene, lead, W) : {}), [scene, lead, W, live, box.id])

  const pick = (i, byKey) => {
    const again = i === picked && touched
    setTouched(true)
    setPicked(again ? (story ? -1 : 0) : i)
    if (byKey) requestAnimationFrame(() => document.getElementById(`${box.id}-card-${i}`)?.focus({ preventScroll: true }))
  }
  const onKeyDown = (e) => {
    if (e.key !== 'Escape') return
    const card = e.target.closest?.('article')
    if (card) document.querySelector(`[aria-controls="${card.id}"]`)?.focus({ preventScroll: true })
  }

  const place = (p) => ({
    '--z': (depth(p.L) - (p.front ? 0.012 : 0)).toFixed(4),
    '--slide': `${(slides[p.key] || 0).toFixed(1)}px`,
    ...(slides[p.key] && { clipPath: `inset(-12px ${slides[p.key].toFixed(1)}px -12px ${(-slides[p.key]).toFixed(1)}px)` }),
    '--late': `${(0.35 + (BACK - p.L) * 0.24).toFixed(2)}s`,
  })
  const items = scene.filter((p) => p.item)
  const rest = scene.filter((p) => !p.item)
  const Title = box.first ? 'h1' : 'h2'

  return (
    <section id={box.id} className={s.slot} data-box={box.id} data-first={box.first} data-far={far || undefined} aria-label={box.first ? box.title : undefined} aria-labelledby={box.first ? undefined : `${box.id}-title`} onKeyDown={onKeyDown}>
      <div className={s.case} data-case="">
        <div className={s.sides} aria-hidden="true">
          <i />
          <i />
        </div>
        <div className={s.scene} data-scene="" style={{ '--ratio': `${W} / ${H}` }}>
          <div className={s.back} aria-hidden="true" style={{ background: `radial-gradient(ellipse 62% 74% at 50% ${box.id === 'projects' ? 96 : 58}%, ${sky[0]}, ${sky[1]} 48%, ${sky[2]})` }} />
          <div className={s.walls} aria-hidden="true" style={{ '--near': mix(tones[0], '#000000', 0.15), '--glow': mix(sky[2], tones[2], 0.35) }}>
            <i />
            <i />
            <i />
            <i />
          </div>
          <Title id={`${box.id}-title`} className={s.title} data-name={box.first} data-printed={(box.first && !box.cut) || undefined}>
            {box.first ? name : <span className={s.cutText}>{box.title}</span>}
          </Title>
          <ul className={s.sheets}>
            {items.map((p) => (
              <li key={p.key} className={s.sheet} style={place(p)}>
                {!far && <Art id={box.id} sheet={p} W={W} H={H} tones={tones} lamp={lamp} />}
                {p.leaves && !far && (
                  <div className={s.leaves} aria-hidden="true" data-open={p.leaves.always || lead === p.item.i || undefined} style={{ left: pct(p.leaves.x, W), top: pct(p.leaves.y, H), width: pct(p.leaves.w, W), height: pct(p.leaves.h, H), fontSize: `${(p.leaves.size / seen(p.L)).toFixed(2)}px` }}>
                    {p.leaves.words.map((w, i) => (
                      <span key={i} style={{ '--i': i }}>
                        {w}
                      </span>
                    ))}
                    {p.leaves.more > 0 && <span style={{ '--i': 9 }}>+{p.leaves.more}</span>}
                  </div>
                )}
                <Item sheet={p} it={box.items[p.item.i]} W={W} H={H} box={box} chosen={picked === p.item.i} onPick={pick} onPeek={setPeek} />
              </li>
            ))}
          </ul>
          {rest.map((p) => (
            <div key={p.key} className={s.sheet} style={place(p)}>
              {!far && <Art id={box.id} sheet={p} W={W} H={H} tones={tones} lamp={lamp} />}
              {p.words && (
                <p className={`${s.item} ${s.banner} ${s.motto}`} style={{ left: pct(p.words.x, W), top: pct(p.words.y, H), width: pct(p.words.w, W), fontSize: `${(p.words.size / seen(p.L)).toFixed(2)}px` }}>
                  <span className={s.paper}>{p.words.text}</span>
                </p>
              )}
            </div>
          ))}
        </div>
        <div className={s.frame} aria-hidden="true">
          <i />
          <b />
        </div>
        <div className={s.mat} data-mat="">
          {box.first && (box.label || box.where) && (
            <p className={s.who}>
              {box.label && <span>{box.label}</span>}
              {box.where && <span>{box.where}</span>}
            </p>
          )}
          {box.banner && <p className={s.said}>{box.banner}</p>}
          <div className={s.story} data-story="">
            {story && <Card id="about-card--1" open={picked === -1} it={{ text: box.story }} />}
            {box.id !== 'contact' && box.items.map((it, i) => <Card key={i} id={`${box.id}-card-${i}`} open={picked === i} it={it} />)}
            {box.id === 'contact' && (
              <>
                {box.next.length > 0 && <Card open it={{ title: 'What comes next', text: box.next }} />}
                <ul className={s.links}>
                  {box.items.map((l, i) => (
                    <li key={i}>
                      <span>{l.title}</span> <a href={l.href}>{l.full || l.text}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
