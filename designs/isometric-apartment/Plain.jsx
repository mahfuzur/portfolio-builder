import { useMemo } from 'react'
import CardBody from './Cards'
import { drawFlat } from './flat'
import s from './isometric-apartment.module.css'

// What the server sends, and what stays without scripts or 3D: a drawing of the room above its cards.
export default function Plain({ model, room, onRoom }) {
  const { paths, plate, box } = useMemo(() => drawFlat(room), [room])
  return (
    <main className={s.plain}>
      <header className={s.head}>
        <h1>{model.name}</h1>
        {model.line && <p>{model.line}</p>}
        {onRoom && (
          <button type="button" className={s.main} onClick={onRoom}>
            Open the room
          </button>
        )}
      </header>
      <svg className={s.drawing} viewBox={box.join(' ')} aria-hidden="true">
        <g transform={model.rtl ? `translate(${2 * box[0] + box[2]} 0) scale(-1 1)` : undefined}>
          {paths.map((p, i) => (
            <path key={i} d={p.d} fill={p.c} fillOpacity={p.o} />
          ))}
          <g transform={plate.matrix} className={s.plate} fill={model.colors.wall}>
            {model.plate.map((t, i, all) => {
              const size = Math.min(plate.high * (all.length > 1 ? 0.42 : 0.62), (plate.wide * 1.5) / Math.max(...all.map((x) => [...x].length)))
              return (
                <text key={i} transform={model.rtl ? 'scale(-1 1)' : undefined} y={(i - (all.length - 1) / 2) * size * 1.06 + size * 0.35} fontSize={size}>
                  {t}
                </text>
              )
            })}
          </g>
        </g>
      </svg>
      <div className={s.cards}>
        {model.sections.map((section) => (
          <section key={section.id}>
            <h2>
              {section.title} <small>{section.thing}</small>
            </h2>
            <CardBody section={section} model={model} plain limit={Infinity} />
          </section>
        ))}
      </div>
    </main>
  )
}
