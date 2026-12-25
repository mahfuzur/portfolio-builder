// The source side: numbered lines of coloured text, a cursor, and entries that fold.
import { forwardRef, memo } from 'react'
import { lineText } from './files'
import s from './editor.module.css'

const KIND = { h: s.h, k: s.k, v: s.v, c: s.c, p: s.p, t: undefined }

// The tokens of a line as [kind, text] pieces, cut off where the typing has come to.
// A word takes its colour when it is complete, so the last, unfinished word is plain.
function pieces(line, cut) {
  if (cut === undefined) return line.t
  const out = []
  let left = cut
  for (const [kind, text] of line.t) {
    if (left <= 0) break
    if (text.length <= left) out.push([kind, text])
    else {
      const typed = text.slice(0, left)
      const word = typed.lastIndexOf(' ') + 1
      if (word) out.push([kind, typed.slice(0, word)])
      if (word < typed.length) out.push(['t', typed.slice(word)])
    }
    left -= text.length
  }
  return out
}

const Piece = ({ kind, children, rtl }) => {
  // an address fills its line before it breaks
  const look = kind === 'v' && /^"?(https?:|\S+@\S+$)/.test(children) ? `${s.v} ${s.url}` : KIND[kind]
  // in a right-to-left file the field names and notes keep their own direction, and so does each value
  if (rtl && 'kvce'.includes(kind))
    return (
      <bdi dir={kind === 'v' ? 'auto' : 'ltr'} className={look}>
        {children}
      </bdi>
    )
  return <span className={look}>{children}</span>
}

const Line = memo(function Line({ line, index, cut, caret, hot, fold, label, onFold, hang, rtl }) {
  const list = pieces(line, cut)
  const lead = lineText(line).match(/^\s*(- )?/)[0]
  const indent = hang || lead.length + (lead.endsWith('- ') ? 0 : 2)
  const out = []
  let at = 0
  let placed = caret === undefined
  const mark = <i key="caret" className={s.caret} aria-hidden="true" />
  list.forEach(([kind, text], i) => {
    const inside = !placed && caret < at + text.length
    if (inside) {
      const n = caret - at
      if (n) out.push(<Piece key={`${i}a`} kind={kind} rtl={rtl}>{text.slice(0, n)}</Piece>)
      out.push(mark)
      out.push(<Piece key={i} kind={kind} rtl={rtl}>{text.slice(n)}</Piece>)
      placed = true
    } else out.push(<Piece key={i} kind={kind} rtl={rtl}>{text}</Piece>)
    at += text.length
  })
  if (!placed) out.push(mark)
  return (
    <div className={s.line} data-line={index} data-b={line.b} data-hot={hot || undefined} data-here={caret !== undefined || undefined} data-fold={fold}>
      <span className={s.no} aria-hidden="true">
        {index + 1}
      </span>
      {fold && (
        <button type="button" className={s.fold} aria-expanded={fold === 'open'} aria-label={`All lines of ${label}`} onClick={() => onFold(line.b)}>
          <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
            <path d="M1 2.5h8L5 8z" />
          </svg>
        </button>
      )}
      <div className={s.code} style={{ '--in': indent }}>
        {out}
        {fold === 'shut' && (
          <span className={s.more} aria-hidden="true">
            <bdi>{label}</bdi>
          </span>
        )}
      </div>
    </div>
  )
})

// `rows` are the lines not folded away, as [index, line]. `stop` is where the typing has come to: { row, cut }.
const Source = forwardRef(function Source({ file, rows, stop, pos, hot, folds, labels, onFold, rtl, ...rest }, ref) {
  const shown = stop ? rows.slice(0, stop.row + 1) : rows
  const digits = String(file.lines.length).length
  return (
    <section ref={ref} className={s.source} aria-label={`${file.name}, source`} tabIndex={0} dir={rtl ? 'rtl' : undefined} style={{ '--digits': digits }} data-typing={stop ? '' : undefined} {...rest}>
      <div className={s.lines}>
        {shown.map(([i, line], r) => {
          const last = stop && r === stop.row
          return (
            <Line
              key={i}
              line={line}
              index={i}
              cut={last ? stop.cut : undefined}
              caret={stop ? (last ? stop.cut : undefined) : pos.line === i ? pos.col : undefined}
              hot={line.b === hot}
              fold={line.first && labels?.[line.b] ? (folds.has(line.b) ? 'shut' : 'open') : undefined}
              label={line.first ? labels?.[line.b] : undefined}
              onFold={onFold}
              hang={file.hang}
              rtl={rtl}
            />
          )
        })}
      </div>
    </section>
  )
})

export default Source
