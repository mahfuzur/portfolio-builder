// The row a visitor puts together: small on the strip, full size on a sheet, and once more for the printer.
import { useEffect, useRef } from 'react'
import { sizeOf, SIZE } from './layout'
import { Sheets, Txt } from './Note'
import s from './sticky.module.css'

const Face = ({ note, z, tall }) => {
  const [w, h] = sizeOf(note, z)
  const k = tall / h
  return (
    <div className={s.face} style={{ width: w * k, height: tall }}>
      <div className={s.body} data-size={note.size} style={{ '--s': `${note.size === 's' ? z.K : z.S}px`, '--w': `${w}px`, '--h': `${h}px`, transform: `scale(${k})` }}>
        <Sheets note={note} still wall={false} />
      </div>
    </div>
  )
}

export function Kept({ kept, z, carry, tall, room, onOpen }) {
  const list = kept.filter((n) => n.id !== carry?.id)
  const n = list.length + (carry?.index >= 0 ? 1 : 0)
  // the row closes up when it grows longer than the strip
  const gap = Math.min(8, Math.max(-tall * 0.8, (room - n * tall) / Math.max(1, n - 1)))
  const items = []
  let i = 0
  const space = <li key="space" className={s.space} style={{ width: tall, height: tall }} aria-hidden="true" />
  for (const note of kept) {
    const out = note.id === carry?.id
    if (!out && carry?.index === i) items.push(space)
    items.push(
      <li key={note.id} className={s.kept} data-kept={note.id} data-out={out || undefined}>
        <Face note={note} z={z} tall={tall} />
        <button type="button" className={s.handle} onClick={onOpen} aria-label={`${note.label}, kept`} aria-describedby="sw-help-kept" />
      </li>
    )
    if (!out) i++
  }
  if (carry?.index >= i) items.push(space)
  return (
    <>
      <ol className={s.row} style={{ '--gap': `${gap}px` }}>
        {items}
      </ol>
      <p id="sw-help-kept" className={s.sr}>
        Press Enter to open the row. Press Space to pick the note up.
      </p>
    </>
  )
}

const words = (note) => note.backs.flat().filter((l) => l.t)

export function KeepSheet({ model, kept, mode, onMove, onBack, onClear, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])
  useEffect(() => {
    if (!kept.length) onClose()
  }, [kept.length, onClose])
  const z = SIZE[mode]
  return (
    <dialog ref={ref} className={s.sheetBox} data-ui aria-labelledby="sw-row" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className={s.sheetIn}>
        <header>
          <h2 id="sw-row">
            <Txt>{model.name}</Txt>, in your order
          </h2>
          <button type="button" className={s.pill} onClick={onClose}>
            Close
          </button>
        </header>
        <ol className={s.cards}>
          {kept.map((n, i) => (
            <li key={n.id}>
              <Face note={n} z={z} tall={mode === 'phone' ? 116 : 158} />
              <div className={s.cardText}>
                {words(n).map((l, k) => (
                  <p key={k} data-dot={l.dot || undefined}>
                    {l.href ? <a href={l.href}>{l.t}</a> : <Txt>{l.t}</Txt>}
                  </p>
                ))}
                {n.front.tabs?.map((t, k) => (
                  <p key={k}>
                    {t.name}: <a href={t.href}>{t.text}</a>
                  </p>
                ))}
                <div className={s.cardTools}>
                  <button type="button" disabled={i === 0} onClick={() => onMove(n.id, -1)} aria-label={`Move ${n.label} earlier`}>
                    Earlier
                  </button>
                  <button type="button" disabled={i === kept.length - 1} onClick={() => onMove(n.id, 1)} aria-label={`Move ${n.label} later`}>
                    Later
                  </button>
                  <button type="button" onClick={() => onBack(n.id)} aria-label={`Put ${n.label} back on the wall`}>
                    Put back
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <footer>
          <button type="button" className={`${s.pill} ${s.main}`} onClick={() => window.print()}>
            Print the row
          </button>
          <button type="button" className={s.pill} onClick={onClear}>
            Put everything back
          </button>
        </footer>
      </div>
    </dialog>
  )
}

export function PrintSheet({ model, kept }) {
  const many = kept.length > 9 ? 4 : 3
  const me = model.notes[0].front
  return (
    <div className={s.print} aria-hidden="true" data-many={many === 4 || undefined}>
      <h1>
        <Txt>{model.name}</Txt>
      </h1>
      {(me.role || me.where) && <p>{[me.role, me.where].filter(Boolean).join(' · ')}</p>}
      <ol>
        {kept.map((n) => (
          <li key={n.id}>
            <Face note={n} z={SIZE.phone} tall={many === 4 ? 112 : 140} />
            {words(n)
              .slice(0, many === 4 ? 2 : 4)
              .map((l, k) => (
                <p key={k}>
                  <Txt>{l.t}</Txt>
                </p>
              ))}
          </li>
        ))}
      </ol>
      {model.links.length > 0 && <footer>{model.links.map((l) => l.text).join('   ')}</footer>}
    </div>
  )
}
