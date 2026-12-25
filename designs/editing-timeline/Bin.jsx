import { memo } from 'react'
import s from './bin.module.css'

const Skill = ({ k, lit, go, as: Tag = 'span' }) => {
  const on = k.ids.some((id) => lit.has(id)) || undefined
  if (!k.go) return <Tag className={s.plain} dir="auto">{k.name}</Tag>
  return (
    <Tag>
      <button type="button" data-lit={on} onClick={() => go(k.go)}>
        <b dir="auto">{k.name}</b>
        <span className={s.sr}>{k.year ? ', first used in ' : ', go to where it was used'}</span>
        {k.year > 0 && <i>{k.year}</i>}
      </button>
    </Tag>
  )
}

// Skills by group. One the résumé mentions in a job or project leads to the first place it does,
// and lights up whenever such a clip is under the playhead.
export default memo(function Bin({ m, litKey, go }) {
  const lit = new Set(litKey.split(' '))
  return (
    <section className={s.bin} aria-label="Skills">
      <h2>Skills</h2>
      <div className={s.groups}>
        {m.bin.map((g, i) => (
          <div key={i} className={s.group}>
            <Skill as="h3" k={g} lit={lit} go={go} />
            {g.items.length > 0 && (
              <ul>
                {g.items.map((k, n) => (
                  <li key={n}>
                    <Skill k={k} lit={lit} go={go} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  )
})
