// A mark in the text (a note number, a citation, a figure mention, the author's asterisk)
// and the note it opens. On a wide page the note stands in the margin, level with the
// mark and joined to it by a hairline; on a phone it opens under the paragraph.
import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import { captionOf, Drawing } from './Figures'
import { runs } from './words'
import s from './paper.module.css'

export const Paper = createContext(null)
const Host = createContext('')

// On a right-to-left page every block runs the way most of its own letters do.
export const blockDir = (rtl, parts) => (rtl ? runs(parts.map((x) => (typeof x === 'string' ? x : x.i || '')).join(' ')) : undefined)

// 5, 6, 7 -> "5–7"; 1, 3 -> "1, 3"
function numbers(list) {
  const n = [...list].sort((a, b) => a - b)
  const out = []
  for (let i = 0; i < n.length; i++) {
    let j = i
    while (n[j + 1] === n[j] + 1) j++
    out.push(j - i > 1 ? `${n[i]}–${n[j]}` : n.slice(i, j + 1).join(', '))
    i = j
  }
  return out.join(', ')
}

export function Pieces({ of }) {
  return of.map((x, i) => {
    if (typeof x === 'string') return <Fragment key={i}>{x}</Fragment>
    if (x.i) return <i key={i}>{x.i}</i>
    if (x.sec) return <a key={i} className={s.link} href={`#${x.sec}`}>{x.text}</a>
    if (x.table) return <a key={i} className={s.link} href="#ap-table-1">Table 1</a>
    return <Mark key={i} mark={x} />
  })
}

// A long address breaks after a slash before it breaks anywhere else.
export const Address = ({ text }) => (text.match(/[^/]*\/?/g) || []).filter(Boolean).map((t, i) => <Fragment key={i}>{i > 0 && <wbr />}{t}</Fragment>)

export function Reference({ r }) {
  return (
    <>
      <b>{r.title.replace(/\.$/, '')}.</b> {r.kind}
      {r.when ? `, ${r.when}` : ''}.{' '}
      <a className={s.link} href={r.url}><Address text={plainUrl(r.url)} /></a>
    </>
  )
}

function NoteBody({ mark }) {
  const { m } = useContext(Paper)
  if (mark.star)
    return (
      <>
        <span className={s.noteHead}>Corresponding author</span>
        {m.contact.map((c, i) => (
          <span key={i} className={s.contactLine}>
            <span>{c.label}</span> <a className={s.link} href={c.url}><Address text={c.text} /></a>
          </span>
        ))}
      </>
    )
  if (mark.note)
    return (
      <>
        <sup className={s.noteNo}>{mark.note}</sup> <Pieces of={m.notes[mark.note - 1].pieces} />
      </>
    )
  if (mark.cite)
    return mark.cite.map((n) => (
      <span key={n} className={s.noteRef}>
        <span className={s.noteRefNo}>[{n}]</span> <span><Reference r={m.refs[n - 1]} /></span>
      </span>
    ))
  const kind = m.figures[mark.fig - 1]
  return (
    <a className={s.thumb} href={`#ap-fig-${mark.fig}`} aria-label={`Go to figure ${mark.fig}`}>
      <Drawing kind={kind} m={m} thumb />
      <span className={s.thumbText}>
        <b>Fig. {mark.fig}.</b> {captionOf(kind, m).title}
      </span>
    </a>
  )
}

const about = (x) => (x.star ? 'Contact details' : x.note ? `Note ${x.note}` : x.cite ? `Reference ${numbers(x.cite)}` : undefined)
const target = (x) => (x.star ? '#ap-correspondence' : x.note ? `#ap-note-${x.note}` : x.cite ? `#ap-ref-${x.cite[0]}` : `#ap-fig-${x.fig}`)

export function Mark({ mark }) {
  const { open, show, leave, stay, toggle, touch } = useContext(Paper)
  const host = useContext(Host)
  const wrap = useRef(null)
  const isOpen = open?.mark.id === mark.id
  const mouse = (e) => e.pointerType === 'mouse'
  return (
    <span
      ref={wrap}
      className={s.mark}
      onPointerEnter={(e) => mouse(e) && (isOpen ? stay() : show(mark, host, 'hover'))}
      onPointerLeave={(e) => mouse(e) && leave()}
      onBlur={(e) => !wrap.current.contains(e.relatedTarget) && isOpen && open.by === 'focus' && open.margin && leave(true)}
    >
      <a
        id={mark.id}
        href={target(mark)}
        className={`${mark.note || mark.star ? s.sup : mark.cite ? s.cite : s.figRef} ${isOpen ? s.isOpen : ''}`}
        aria-label={about(mark)}
        aria-describedby={isOpen ? 'ap-open-note' : undefined}
        onPointerDown={(e) => (touch.current = e.pointerType)}
        onFocus={() => !touch.current && show(mark, host, 'focus')}
        onClick={(e) => toggle(e, mark, host)}
      >
        {mark.star ? '*' : mark.note ? mark.note : mark.cite ? `[${numbers(mark.cite)}]` : `Fig. ${mark.fig}`}
      </a>
      {isOpen && open.margin && <MarginNote mark={mark} wrap={wrap} />}
    </span>
  )
}

function MarginNote({ mark, wrap }) {
  const { article } = useContext(Paper)
  const box = useRef(null)
  const hair = useRef(null)
  useLayoutEffect(() => {
    const place = () => {
      const page = article.current.getBoundingClientRect()
      const line = wrap.current.getClientRects()[0]
      const at = wrap.current.firstChild.getBoundingClientRect()
      const note = box.current
      if (!line) return
      const y = Math.round(line.bottom - page.top)
      // Level with the mark. A long note moves up rather than leave the window.
      const first = y - 25
      const floor = window.innerHeight - page.top - note.offsetHeight - 12
      const top = Math.max(Math.min(first, floor), y - note.offsetHeight + 8)
      note.style.top = `${top}px`
      const n = note.getBoundingClientRect()
      const rtl = n.left < at.left
      const from = rtl ? n.right : at.left
      hair.current.style.top = `${y}px`
      hair.current.style.left = `${from - page.left}px`
      hair.current.style.width = `${(rtl ? at.right : n.left) - from}px`
    }
    place()
    document.fonts?.ready.then(() => box.current && place())
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [article, wrap, mark])
  return (
    <>
      <span ref={hair} className={s.hair} aria-hidden="true" />
      <span ref={box} id="ap-open-note" className={s.marginNote} role="note">
        <NoteBody mark={mark} />
      </span>
    </>
  )
}

// A paragraph or line that can hold marks. On a phone the open note stands right after it.
export function Hosted({ as: As = 'p', id, className, children, inside, text = [] }) {
  const { open, close, rtl } = useContext(Paper)
  const note = open && !open.margin && open.host === id && (
    <div className={s.inlineNote} id="ap-open-note" role="note">
      <div>
        <NoteBody mark={open.mark} />
      </div>
      <button type="button" className={s.close} onClick={() => close(true)} aria-label="Close this note">
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" /></svg>
      </button>
    </div>
  )
  return (
    <Host.Provider value={id}>
      <As className={className} dir={blockDir(rtl, text)}>
        {children}
        {inside && note}
      </As>
      {!inside && note}
    </Host.Provider>
  )
}

// Which mark is open, and how it opens and shuts.
export function useMarks({ setOpen, open, isMargin }) {
  const timer = useRef(0)
  const touch = useRef('')
  const stay = () => clearTimeout(timer.current)
  const close = (back) => {
    stay()
    if (back && open) document.getElementById(open.mark.id)?.focus({ preventScroll: true })
    setOpen(null)
  }
  const show = (mark, host, by) => {
    const margin = isMargin()
    if (!margin && by === 'hover') return
    stay()
    setOpen({ mark, host, by, margin })
  }
  // A moment's grace, so the pointer can cross to the note.
  const leave = (now) => {
    stay()
    timer.current = setTimeout(() => setOpen(null), now ? 0 : 350)
  }
  // Mouse on a wide page and the Enter key follow the link. A tap opens and shuts the note.
  const toggle = (e, mark, host) => {
    const how = touch.current
    touch.current = ''
    if (!how || e.metaKey || e.ctrlKey || e.shiftKey || (how === 'mouse' && isMargin())) return
    e.preventDefault()
    stay()
    setOpen((o) => (o?.mark.id === mark.id && o.by === 'tap' ? null : { mark, host, by: 'tap', margin: isMargin() }))
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return { stay, show, leave, toggle, close, touch }
}
