// The whole route as an ordered list: the page without scripts, the view behind "Read as a list", and what is printed.
import Note, { Eyebrow, Pack } from './Note'
import s from './note.module.css'

export default function List({ m, go }) {
  return (
    <div className={s.list}>
      <ol>
        {m.ways.map((w) => (
          <li key={w.id} data-kind={w.kind}>
            <Eyebrow w={w} />
            <Note m={m} w={w} />
            {go && w.kind !== 'trailhead' && (
              <button type="button" className={s.walkTo} onClick={() => go(w.i)}>
                Walk to this<span className={s.sr}>: {w.title}</span>
              </button>
            )}
          </li>
        ))}
      </ol>
      <Pack m={m} />
    </div>
  )
}
