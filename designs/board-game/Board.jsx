// The printed board itself: the track, the name across the middle and the drawings.
import { memo, useLayoutEffect, useRef, useState } from 'react'
import { Bicycle, Kettle, KindIcon, Lamp, Plant, Umbrella, starPath } from './art'
import { KINDS, squareLabel } from './Card'
import s from './board.module.css'

// Splits a name into n lines, as even as its words allow.
function linesOf(name, n) {
  const words = name.split(/\s+|(?<=-)/u).filter(Boolean)
  if (n > words.length) return null
  const glue = (list) => list.reduce((t, w) => (t && !t.endsWith('-') ? `${t} ${w}` : t + w), '')
  let best = null
  const cut = (from, left, acc) => {
    if (left === 1) {
      const lines = [...acc, glue(words.slice(from))]
      const longest = Math.max(...lines.map((l) => l.length))
      if (!best || longest < best.longest) best = { lines, longest }
      return
    }
    for (let i = from + 1; i <= words.length - left + 1; i++) cut(i, left - 1, [...acc, glue(words.slice(from, i))])
  }
  cut(0, n, [])
  return best.lines
}

const LATIN = /^[\p{Script=Latin}\p{P}\p{Zs}\p{N}\p{M}]*$/u
const JOINED = /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Hebrew}]/u

// The title of the game: the name in rounded capitals on a gentle arch, as large as the space allows.
function Lettering({ name, w, h, most, onTall }) {
  const ref = useRef(null)
  const [set, setSet] = useState(null)
  useLayoutEffect(() => {
    let live = true
    const text = name.toLocaleUpperCase()
    const measure = () => {
      if (!live || !ref.current) return
      const style = getComputedStyle(ref.current)
      const pen = document.createElement('canvas').getContext('2d')
      pen.font = `700 100px ${style.fontFamily}`
      let best = null
      for (let n = 1; n <= most; n++) {
        const lines = linesOf(text, n)
        if (!lines) break
        const wide = Math.max(...lines.map((l) => pen.measureText(l).width)) / 100 + 0.03 * Math.max(...lines.map((l) => [...l].length))
        const bow = JOINED.test(text) ? 0 : 0.055
        const step = LATIN.test(text) ? 0.9 : 1.12
        const size = Math.min((w * 0.955) / (wide + 0.12), (h - bow * w) / (step * n + 0.12))
        if (!best || size > best.size * 1.08) best = { lines, size, bow: bow * Math.min(w, wide * size), step }
      }
      setSet(best)
      onTall(best.bow + best.size * (best.step * best.lines.length + 0.14))
    }
    measure()
    const style = getComputedStyle(ref.current)
    document.fonts?.load(`700 40px ${style.fontFamily}`, text).then(measure, () => {})
    document.fonts?.ready.then(measure)
    return () => {
      live = false
    }
  }, [name, w, h, most, onTall])

  const tall = set ? set.bow + set.size * (set.step * set.lines.length + 0.14) : h
  const row = (i) => set.bow + set.size * (set.step * i + 0.8)
  const layer = (cls, dx, dy) => (
    <g className={cls} transform={`translate(${dx * set.size} ${dy * set.size})`}>
      {set.lines.map((l, i) =>
        set.bow ? (
          <text key={i}>
            <textPath href={`#bg-arch-${i}`} startOffset="50%">
              {l}
            </textPath>
          </text>
        ) : (
          <text key={i} x={w / 2} y={row(i)}>
            {l}
          </text>
        )
      )}
    </g>
  )
  return (
    <h1 className={s.name}>
      <span className={s.sr}>{name}</span>
      <svg ref={ref} viewBox={`0 0 ${w} ${tall}`} width={w} height={tall} aria-hidden="true" style={set ? { fontSize: set.size } : { opacity: 0 }}>
        {set && (
          <>
            <defs>
              {set.lines.map((_, i) => (
                // a little wider than the board space, so no letter falls off the end of its path
                <path key={i} id={`bg-arch-${i}`} d={`M${-w * 0.1} ${row(i) + set.bow * 0.44}Q${w / 2} ${row(i) - set.bow * 2.44} ${w * 1.1} ${row(i) + set.bow * 0.44}`} />
              ))}
            </defs>
            {layer(s.nameBase, 0.012, 0.05)}
            {layer(s.nameBase, 0, 0)}
            {layer(s.nameFace, 0.012, 0.008)}
          </>
        )}
      </svg>
    </h1>
  )
}

const Key = ({ model }) => (
  <ul className={s.keyRow}>
    {model.kinds.map((k) => (
      <li key={k}>
        <i className={s[KINDS[k].ink]}>
          <svg viewBox="-11 -11 22 22" aria-hidden="true">
            <path d={starPath} fill="var(--cream)" />
          </svg>
        </i>
        {KINDS[k].many}
      </li>
    ))}
    {model.deck.length > 0 && (
      <li>
        <i className={s.navy}>?</i>Chance
      </li>
    )}
  </ul>
)

const CLOSE = { desktop: { line: 33, side: 236 }, tablet: { line: 35, side: 190 }, phone: { line: 43, side: 0 } }

function Board({ model, track, format, onSquare, copy }) {
  const { W, H, cells, box } = track
  const { squares } = model
  const f = CLOSE[format]
  const roomy = format !== 'phone' && box.w > 1250
  const side = roomy ? f.side : 0
  // the drawings under the words are printed only where the words leave room for them; the box keeps 30 units clear above and below
  const nameShare = model.line || model.label ? 0.54 : 0.72
  const rows = (text, size, most) => (text ? Math.min(most, Math.ceil((text.length * size * 0.56) / Math.min(box.w, 27 * f.line))) : 0)
  const words = rows(model.label, f.line * 0.86, 2) * f.line * 1.03 + rows(model.line, f.line, 3) * f.line * 1.24
  const [nameTall, setNameTall] = useState(box.h)
  const spare = box.h - nameTall - words > 132
  const starts = cells[0]
  const ends = cells.at(-1)
  const first = cells[1]
  const out = Math.atan2(first.y - starts.y, first.x - starts.x) * (180 / Math.PI)
  return (
    <div className={s.board} style={{ width: W, height: H }} data-format={format}>
      <svg className={s.print} viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <rect x="21" y="21" width={W - 42} height={H - 42} rx="26" fill="none" stroke="var(--teal)" strokeWidth="13" transform="translate(2.5 2)" />
        <rect x="21" y="21" width={W - 42} height={H - 42} rx="26" fill="none" stroke="var(--navy)" strokeWidth="2.500" />
        <g className={s.plate}>
          {squares.map((q, i) =>
            q.type === 'start' || q.type === 'home' ? null : (
              <path
                key={i}
                fillRule="evenodd"
                d={cells[i].shape(3) + (q.type === 'star' ? cells[i].shape(27) : '')}
                fill={q.type === 'chance' ? 'var(--navy)' : `var(--${q.ink})`}
              />
            )
          )}
        </g>
        <g fill="var(--cream)">
          {squares.map((q, i) => q.type === 'star' && cells[i].studs().map(([x, y], k) => <path key={`${i}-${k}`} d={starPath} transform={`translate(${x + 2.5} ${y + 2}) rotate(${cells[i].tilt}) scale(.82)`} />))}
        </g>
        <g className={s.key} strokeWidth="3.500">
          {squares.map((q, i) => (q.type === 'start' || q.type === 'home' ? null : <path key={i} d={cells[i].shape(3)} />))}
          {squares.map((q, i) => q.type === 'star' && <path key={i} d={cells[i].shape(27)} strokeWidth="2.200" />)}
        </g>

        {/* START: a round pad with an arrow the way the track goes */}
        <g transform={`translate(${starts.x} ${starts.y})`}>
          <circle r="113" fill="var(--mustard)" transform="translate(3 2.500)" className={s.multiply} />
          <circle r="113" fill="none" stroke="var(--navy)" strokeWidth="3.500" />
          <circle r="95" fill="none" stroke="var(--navy)" strokeWidth="2.200" strokeDasharray="1 11" strokeLinecap="round" />
          <path d="M-20-9H12V-23L42 0 12 23V9H-20Z" fill="var(--navy)" transform={`rotate(${out}) translate(40 0)`} />
        </g>
        {/* HOME: a house on the last square */}
        <g transform={`translate(${ends.x} ${ends.y})`}>
          <g transform="translate(3 2.500)" className={s.multiply}>
            <path d="M-94-6H94V104H-94Z" fill="var(--mustard)" />
            <path d="M-122 2 0-108 122 2 104 20 0-74-104 20Z" fill="var(--coral)" />
          </g>
          <g className={s.key} strokeWidth="3.500">
            <path d="M-94 10V104H94V10M-122 2 0-108 122 2 104 20 0-74-104 20Z" />
            <path d="M54-60V-96H78V-38" />
          </g>
        </g>
      </svg>

      <div className={s.centre} style={{ left: box.x, top: box.y, width: box.w, height: box.h, '--line': `${f.line}px` }}>
        {roomy && (
          <>
            <Lamp className={`${s.pic} ${s.tl}`} />
            <Bicycle className={`${s.pic} ${s.bl}`} />
            <Kettle className={`${s.pic} ${s.tr}`} />
            <Umbrella className={`${s.pic} ${s.br}`} />
          </>
        )}
        <div className={s.title} style={{ maxWidth: box.w - 2 * side }}>
          <Lettering name={model.name} w={Math.round(box.w - 2 * side)} h={Math.round(box.h * nameShare)} onTall={setNameTall} most={format === 'desktop' ? 2 : 3} />
          {model.label && <p className={s.role}>{model.label}</p>}
          {model.line && <p className={s.sentence}>{model.line}</p>}
        </div>
        {format === 'desktop' && model.kinds.length + model.deck.length > 1 && <Key model={model} />}
        {!roomy && format !== 'desktop' && spare && (
          <div className={s.picRow}>
            {[Bicycle, Kettle, Lamp, Plant].slice(0, Math.floor((box.w + 48) / 210)).map((Pic, i) => (
              <Pic key={i} />
            ))}
          </div>
        )}
      </div>

      <ol className={s.squares}>
        {squares.map((q, i) => {
          const c = cells[i]
          const end = q.type === 'start' || q.type === 'home'
          return (
            <li key={i}>
              <button
                type="button"
                tabIndex={-1}
                className={`${s.square} ${s[q.type]}`}
                aria-label={copy ? undefined : squareLabel(q, squares.length)}
                onClick={copy ? undefined : () => onSquare(i)}
                style={{ width: end ? 220 : c.w, height: end ? 220 : c.h, transform: `translate(${c.x}px, ${c.y}px) translate(-50%, -50%) rotate(${end ? 0 : c.tilt}deg)` }}
              >
                {q.type === 'star' && (
                  <span className={s.face}>
                    <KindIcon kind={q.kind} className={s[`${q.ink}Ink`]} />
                    <b>{q.face}</b>
                    {q.short && <small>{q.short}</small>}
                  </span>
                )}
                {q.type === 'plain' && <i className={s.dot} />}
                {q.type === 'chance' && <span className={s.what}>?</span>}
                {end && <span className={s.end}>{q.title}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      <i className={s.crease} />
      <i className={s.linen} />
    </div>
  )
}
export default memo(Board)
