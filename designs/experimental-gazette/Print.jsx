// What is printed on the sheet besides the copy: creases, crosses, slabs, arrows, and the index
// round the edge. All of it is decoration; the index is also in the page as a plain list.
import s from './gazette.module.css'

const box = (r) => ({ left: r.x, top: r.y, width: r.w, height: r.h })

const Arrow = ({ down }) => (
  <svg viewBox={down ? '0 0 100 160' : '0 0 160 100'} className={s.arrow} preserveAspectRatio="xMidYMid meet">
    {[0, 1].map((i) => (
      <path key={i} d={down ? 'M32 0H68V88H100L50 160L0 88H32Z' : 'M0 32H88V0L160 50L88 100V68H0Z'} transform={i ? undefined : 'translate(2.4 2.4)'} />
    ))}
  </svg>
)

function Ornament({ o, rtl }) {
  let kind
  if (o.shape === 'wide') kind = ['rules', 'arrow', 'slabs'][o.nth % 3]
  else if (o.shape === 'tall') kind = ['bars', 'down', 'slabs'][o.nth % 3]
  else kind = ['down', 'slabs', 'target', 'arrow'][o.nth % 4]
  return (
    <div className={`${s.ornament} ${s[kind]}`} style={{ ...box(o), transform: rtl && kind === 'arrow' ? 'scaleX(-1)' : undefined }} data-turn={o.nth % 2}>
      {kind === 'arrow' && <Arrow />}
      {kind === 'down' && <Arrow down />}
      {kind === 'slabs' && (
        <>
          <i />
          <i />
        </>
      )}
    </div>
  )
}

const EDGE = {
  top: (w) => ({ left: w.at, top: 0, paddingTop: w.deep }),
  right: (w) => ({ top: w.at, right: 0, paddingRight: w.deep }),
  bottom: (w) => ({ right: w.at, bottom: 0, paddingBottom: w.deep }),
  left: (w) => ({ bottom: w.at, left: 0, paddingLeft: w.deep }),
}

export default function Print({ plan, rtl }) {
  const { c, r } = plan.fold
  const cols = Array.from({ length: c - 1 }, (_, i) => ((i + 1) / c) * 100)
  const rows = Array.from({ length: r - 1 }, (_, i) => ((i + 1) / r) * 100)
  return (
    <div className={s.print} aria-hidden="true">
      {cols.map((x) => (
        <i key={`c${x}`} className={s.creaseV} style={{ left: `${x}%` }} />
      ))}
      {rows.map((y) => (
        <i key={`r${y}`} className={s.creaseH} style={{ top: `${y}%` }} />
      ))}
      {plan.crosses.map((p) => (
        <i key={`${p.x}-${p.y}`} className={s.cross} style={{ left: p.x, top: p.y }} />
      ))}
      <i className={s.under} style={box(plan.under)} />
      {plan.ornament.map((o) => (
        <Ornament key={o.id} o={o} rtl={rtl} />
      ))}
      {plan.panels.map((p) => (
        <span key={p.n} className={s.panelNo} style={{ left: p.x, top: p.y }}>
          Panel {p.n}/{c * r}
        </span>
      ))}
      {plan.border.map((w) => (
        <span key={w.key} className={s.edge} data-side={w.side} data-group={w.group ? '1' : undefined} style={{ ...EDGE[w.side](w), fontSize: w.size }}>
          <span>{w.text}</span>
        </span>
      ))}
    </div>
  )
}
