// Every section as an ordinary page, with the slab drawn flat. This is what the server sends,
// and what stays without scripts or WebGL.
import { useMemo } from 'react'
import { buildWorld } from './world'
import { Entry, Flat } from './Parts'
import s from './voxel.module.css'

export default function Plain({ model, onBuild }) {
  const world = useMemo(() => buildWorld(model), [model])
  const finds = model.regions.flatMap((r) => r.finds)
  const sky = model.colors.sky
  return (
    <main className={s.plain}>
      <header className={s.plainTop}>
        <h1 dir="auto">{model.name}</h1>
        {(model.label || model.where) && <p dir="auto">{[model.label, model.where].filter(Boolean).join(' · ')}</p>}
        {onBuild && (
          <button type="button" className={s.block} onClick={onBuild}>
            Back to the cubes
          </button>
        )}
        <Flat world={world} name={model.name} sky={sky} className={s.flatSlab} />
      </header>
      {model.regions.map(
        (r, i) =>
          r.slots.length > 0 && (
            <section key={r.id} className={s.plainPart} aria-labelledby={`plain-${r.id}`}>
              <div className={s.plainSide}>
                <h2 id={`plain-${r.id}`}>
                  {r.title}
                  <span>{r.name}</span>
                </h2>
                <Flat world={world} only={i} sky="#ffffff" className={s.flatPart} />
              </div>
              <div className={s.entries}>
                {r.slots.flatMap((q, k) => q.entries.map((e, j) => <Entry key={`${k}-${j}`} e={e} paint={world.paints[r.paint]} />))}
              </div>
            </section>
          )
      )}
      {finds.length > 0 && (
        <section className={s.plainPart} aria-labelledby="plain-buried">
          <div className={s.plainSide}>
            <h2 id="plain-buried">
              Also
              <span>Buried in the ground</span>
            </h2>
          </div>
          <div className={s.entries}>
            {finds.map((e, i) => (
              <Entry key={i} e={e} paint={world.paints.straw} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
