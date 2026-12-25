// Every file in reading order, laid out plainly. It is the page without scripts, the printed
// page, and the window behind "List all files".
import Paper from './papers'
import { readingOrder } from './model'
import s from './flat.module.css'

export function Everything({ m, inWindow }) {
  return readingOrder(m).map((id) => {
    const f = m.files[id]
    return (
      <section key={id} className={s.plain}>
        {f.kind === 'folder' ? (
          <>
            <h2 className={s.folder}>{f.title}</h2>
            {f.items.map((i) => (
              <Paper key={i} file={m.files[i]} H="h3" flat={!inWindow} years={m.years} />
            ))}
          </>
        ) : (
          <>
            {f.kind !== 'about' && <h2 className={s.folder}>{f.title}</h2>}
            <Paper file={f} H={f.kind === 'about' ? 'h2' : 'h3'} flat />
          </>
        )}
      </section>
    )
  })
}

const Pane = ({ title, off, children }) => (
  <div className={s.pane} data-off={off ? '' : undefined}>
    <div className={s.bar} aria-hidden="true">
      <span>{title}</span>
    </div>
    {children}
  </div>
)

// `only` is the id of the one file being printed; without it everything is.
export default function Flat({ m, only }) {
  const picked = only && m.files[only]
  const show = (f) => !picked || picked.id === f.id || f.parent === picked.id || picked.parent === f.id
  return (
    <div className={s.flat}>
      <Pane title={m.files.note.title} off={picked && picked.id !== 'note'}>
        <Paper file={m.files.note} H="h1" flat />
      </Pane>
      {readingOrder(m).map((id) => {
        const f = m.files[id]
        const inner = f.kind === 'folder' ? f.items.map((i) => m.files[i]) : [f]
        return (
          <Pane key={id} title={f.title} off={!show(f)}>
            {f.kind === 'folder' && <h2 className={s.folder}>{f.title}</h2>}
            {inner.map((x) => (
              <div key={x.id} className={s.item} data-off={picked && picked.parent && picked.id !== x.id ? '' : undefined}>
                <Paper file={x} H={f.kind === 'folder' ? 'h3' : 'h2'} flat />
              </div>
            ))}
          </Pane>
        )
      })}
    </div>
  )
}
