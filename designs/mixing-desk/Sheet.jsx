// The track sheet: every job and project on one clipboard, each line lit by the knobs of the skills it used.
import { TOP, light, setting } from './model'
import { plainUrl } from '../../lib/format'
import s from './sheet.module.css'

function Line({ p, m, open, pick, start, level }) {
  const Title = `h${level}`
  const tracks = p.id === 'intro' ? [] : p.on.map((i) => m.strips[i])
  return (
    <li className={s.line} data-line={p.id} data-open={open ? '' : undefined} style={{ '--lit': light(p, start).toFixed(3) }}>
      <Title>
        <button type="button" aria-expanded={open} aria-controls={`md-story-${p.id}`} onClick={() => pick(p, true)}>
          <span className={s.no}>{p.id === 'intro' ? <i aria-hidden="true" /> : p.no}</span>
          <span className={s.what}>
            <b>{p.title}</b>
            {p.under && <span>{p.under}</span>}
          </span>
          {p.when && <span className={s.when}>{p.when}</span>}
        </button>
      </Title>
      <div className={s.story} id={`md-story-${p.id}`}>
        {p.text.map((b, i) =>
          b.lines.map((t, n) => (
            <p key={`${i}-${n}`}>
              {b.label && n === 0 && <b className={s.tag}>{b.label}</b>}
              {t}
            </p>
          )),
        )}
        {p.points.length > 0 && (
          <ul className={s.points}>
            {p.points.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
        {tracks.length > 0 && (
          <p className={s.used}>
            <b className={s.tag}>Skills used</b>
            {tracks.map((c) => (
              <span key={c.i} className={s.track}>
                <i>{c.no}</i>
                {c.label}
              </span>
            ))}
          </p>
        )}
        {p.also.length > 0 && (
          <p>
            <b className={s.tag}>Also about</b>
            {p.also.join(', ')}
          </p>
        )}
        {p.url && (
          <p>
            <a href={p.url}>{plainUrl(p.url)}</a>
          </p>
        )}
      </div>
    </li>
  )
}

export default function Sheet({ m, patch, pick, scroller }) {
  const start = setting(m, m.patches[0]).map((v) => v / TOP) // as built; the loop in useDesk takes over
  const parts = [
    ['', m.patches.filter((p) => p.id === 'intro')],
    ['Jobs', m.patches.filter((p) => p.id !== 'intro' && p.side === 'jobs')],
    ['Projects', m.patches.filter((p) => p.id !== 'intro' && p.side === 'projects')],
  ].filter(([, l]) => l.length)
  return (
    <section className={s.board} id="md-sheet" aria-labelledby="md-sheet-title">
      <span className={s.clip} aria-hidden="true">
        <i />
      </span>
      <div className={s.paper} ref={scroller} tabIndex={-1}>
        <h2 id="md-sheet-title" className={s.head}>
          Track sheet
        </h2>
        {parts.map(([name, list]) => (
          <div key={name} className={s.part}>
            {name && <h3 className={s.side}>{name}</h3>}
            <ul>
              {list.map((p) => (
                <Line key={p.id} p={p} m={m} open={patch?.id === p.id} pick={pick} start={start} level={name ? 4 : 3} />
              ))}
            </ul>
          </div>
        ))}
        {m.notes.length > 0 && (
          <div className={s.notes}>
            <h3 className={s.side}>Notes</h3>
            {m.notes.map((n) => (
              <div key={n.label}>
                <h4>{n.label}</h4>
                {n.lines.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
