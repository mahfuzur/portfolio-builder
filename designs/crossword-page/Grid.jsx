import { memo } from 'react'
import s from './crossword.module.css'

// One white square. A real text field, so any keyboard, on-screen keyboard or input method can fill it.
const Square = memo(function Square({ k, num, letter, state, wrong, tabbable, label, first, last, on }) {
  return (
    <div role="gridcell" className={s.square} data-state={state} data-solved={letter.solved || undefined} data-wrong={wrong || undefined}>
      {num > 0 && (
        <span className={s.num} aria-hidden="true">
          {num}
        </span>
      )}
      <input
        ref={(el) => on.keep(k, el)}
        type="text"
        value={letter.text}
        aria-label={label}
        aria-invalid={wrong || undefined}
        aria-describedby={tabbable ? 'xw-hand' : undefined}
        tabIndex={tabbable ? 0 : -1}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint={last ? 'done' : 'next'}
        data-first={first || undefined}
        style={{ '--tilt': `${((k * 37) % 9) - 4}deg` }}
        onPointerDown={() => on.press(k)}
        onClick={() => on.click(k)}
        onFocus={() => on.focus(k)}
        onKeyDown={(e) => on.key(e, k)}
        onChange={(e) => on.input(e, k)}
        onCompositionEnd={(e) => on.composed(e, k)}
      />
    </div>
  )
})

export default function Grid({ puzzle, ink, solved, wrong, cur, draft, on }) {
  const { size, cells, entries } = puzzle
  const here = entries[cur.e]
  const rows = Array.from({ length: size }, (_, r) => cells.slice(r * size, r * size + size))
  return (
    <div className={s.grid} role="grid" aria-label={`Crossword, ${size} squares each way, ${entries.length} answers`}>
      {rows.map((row, r) => (
        <div role="row" key={r} className={s.gridRow}>
          {row.map((c, i) => {
            const k = r * size + i
            if (!c) return <div role="gridcell" key={k} className={s.black} aria-label="Black square" />
            const at = here.at.indexOf(k)
            const e = at >= 0 ? here : entries[c.a >= 0 ? c.a : c.d]
            const active = at === cur.i
            return (
              <Square
                key={k}
                k={k}
                num={c.num}
                letter={letterOf(k, c, ink, solved, draft)}
                state={active ? 'active' : at >= 0 ? 'word' : undefined}
                wrong={Boolean(wrong[k])}
                tabbable={active}
                label={`${e.label}, letter ${e.at.indexOf(k) + 1} of ${e.at.length}`}
                last={at === here.at.length - 1}
                on={on}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

// letters are shared objects, so a square whose letter did not change is not drawn again
const kept = new Map()
function letterOf(k, c, ink, solved, draft) {
  const isSolved = (c.a >= 0 && solved.has(c.a)) || (c.d >= 0 && solved.has(c.d))
  const text = draft?.k === k ? draft.text : ink[k] || ''
  const id = `${isSolved ? 1 : 0}${text}`
  if (!kept.has(id)) kept.set(id, { text, solved: isSolved })
  return kept.get(id)
}
