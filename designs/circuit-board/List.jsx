// The board as grouped lists: what is printed, what is read without scripts, and (short) the index.
import { connectedTo } from './model'
import { Facts } from './Card'
import s from './board.module.css'

export const groupsOf = (m) =>
  [
    { title: 'About', items: [m.me] },
    { title: 'Work', items: m.jobs },
    { title: 'Projects', items: m.boxes },
    { title: 'Side project', items: m.side },
    ...m.banks.map((b) => ({ title: b.title, kind: 'Skills', items: b.items })),
    { title: 'Education', items: m.studies },
    { title: 'Contact', items: m.contact },
  ].filter((g) => g.items.length)

export function Sheet({ model }) {
  return (
    <div className={s.sheet}>
      {groupsOf(model).map((g, i) => (
        <section key={i}>
          <h2 dir="auto">{g.kind ? `${g.kind}: ${g.title}` : g.title}</h2>
          <ul>
            {g.items.map((p) => (
              <li key={p.id} id={`e-${p.id}`}>
                <h3 dir="auto">{p.name}</h3>
                <Facts part={p} model={model} />
                {model.joined[p.id].length > 0 && (
                  <p className={s.wired}>
                    Connected to{' '}
                    {model.joined[p.id]
                      .flatMap((x) => x.items)
                      .map((x, k) => (
                        <span key={x.id}>
                          {k > 0 && ', '}
                          <a href={`#e-${x.id}`} dir="auto">{model.byId[x.id].name}</a>
                        </span>
                      ))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function Index({ model, onPick, onClose }) {
  return (
    <div className={s.index} role="dialog" aria-modal="true" aria-label="Parts list" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div>
        <header>
          <h2>Parts list</h2>
          <button type="button" onClick={onClose} autoFocus>Close</button>
        </header>
        {groupsOf(model).map((g, i) => (
          <section key={i}>
            <h3 dir="auto">{g.title}</h3>
            <ul>
              {g.items.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onPick(p.id)} aria-label={`${p.name}. ${connectedTo(model, p.id) ? `Connected to ${connectedTo(model, p.id)}` : 'No connections'}`}>
                    <span dir="auto">{p.name}</span>
                    {p.kind !== 'me' && p.kind !== 'link' && p.kind !== 'study' && <small>{p.spare || !model.joined[p.id].length ? 'no wires' : `${model.joined[p.id].flatMap((x) => x.items).length} wired`}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
