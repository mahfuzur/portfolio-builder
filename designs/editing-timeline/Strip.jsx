import { memo } from 'react'
import s from './strip.module.css'

const size = (t) => t.clips.reduce((n, c) => n + (c.kind === 'gap' ? 0 : c.items ? c.items.length : 1), 0)

function Clip({ c, lit }) {
  const lanes = c.lanes || 1
  const place = { '--x': `${c.x}px`, '--w': `${c.w}px`, top: `${((c.lane || 0) / lanes) * 100}%`, height: `${100 / lanes}%` }
  return (
    <div className={s.clip} data-clip={c.id} data-kind={c.kind} data-lit={lit || undefined} style={place}>
      <div className={s.body}>
        <span className={s.label}>
          <b dir="auto">{c.kind === 'gap' ? '' : c.title}</b>
          {c.org && <i data-narrow={c.w <= 180 || undefined} dir="auto">{c.org}</i>}
        </span>
        {c.wave && (
          <svg className={s.wave} viewBox={`0 0 ${c.wave.n} 100`} preserveAspectRatio="none" style={{ width: c.wave.w }}>
            <path d={c.wave.d} />
          </svg>
        )}
        {c.beats.length > 1 && c.beats.slice(1).map((_, i) => <u key={i} style={{ insetInlineStart: `${((i + 1) / c.beats.length) * 100}%` }} />)}
      </div>
    </div>
  )
}

// The drawn strip: flags, ruler and tracks. It is a picture of the lists that screen readers get,
// and everything in it is reached through the playhead, so it is hidden from them.
export const Canvas = memo(function Canvas({ m, litKey }) {
  const lit = new Set(litKey.split(' '))
  const wide = m.x1 - m.x0
  return (
    <div className={s.canvas} style={{ width: m.total }}>
      <div className={s.flags}>
        {m.flags.map((f) => (
          <span key={f.id + f.names[0]} className={s.flag} data-flag={f.id} style={{ insetInlineStart: f.x, maxWidth: Math.max(80, f.room) }}>
            <b>{f.names[0]}</b>
            {f.names.length > 1 && <i>+{f.names.length - 1}</i>}
          </span>
        ))}
      </div>
      <div className={s.ruler}>
        {wide > 0 && (
          <svg className={s.ticks} style={{ insetInlineStart: m.x0, width: wide }} viewBox={`${m.x0} 0 ${wide} 24`} preserveAspectRatio="none">
            <path d={m.ticks.map((t) => `M${t.x.toFixed(1)} 24v${t.tall ? -8 : -4}`).join('')} />
          </svg>
        )}
        {m.years.map((y) => (
          <span key={y.y} style={{ insetInlineStart: y.x }}>{y.y}</span>
        ))}
        {m.x2 > m.x1 && m.origin !== null && (
          <em style={{ insetInlineStart: m.x1, width: m.x2 - m.x1 }}>No date</em>
        )}
      </div>
      <div className={s.tracks} style={{ '--x0': `${m.x0}px`, '--x2': `${m.x2}px` }}>
        {m.tracks.map((t) => (
          <div key={t.n} className={s.track} data-track={t.n} style={{ '--lanes': t.lanes }}>
            <span className={s.tag}>
              {t.name} <i>{size(t)}</i>
            </span>
            <div className={s.groove} style={{ insetInlineStart: m.x0, width: m.x2 - m.x0 }} />
            {t.clips.map((c) => (
              <Clip key={c.id} c={c} lit={lit.has(c.id)} />
            ))}
          </div>
        ))}
        {[...m.head, ...m.tail].map((c) => (
          <Clip key={c.id} c={c} lit={lit.has(c.id)} />
        ))}
      </div>
    </div>
  )
})

// The names of the tracks. A column beside the strip; on a phone there is no room for one, and small tags in the strip do.
export const Names = memo(function Names({ m, go }) {
  return (
    <div className={s.names}>
      {m.tracks.map((t) => (
        <div key={t.n} className={s.name} data-track={t.n} style={{ '--lanes': t.lanes }}>
          <button type="button" onClick={() => go(t.clips[0].items ? t.clips[0].items[0].id : t.clips[0].id)}>
            {t.name}
            <span>{size(t)}</span>
          </button>
        </div>
      ))}
    </div>
  )
})
