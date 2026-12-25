import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { Board, Tray } from './Board'
import { fontVars } from './fonts'
import { inWords, pieceName, PLIES, POSITIONS } from './game'
import { build, SIGNS } from './model'
import { Piece } from './pieces'
import b from './board.module.css'
import s from './chess.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'light', 'dark', 'mark', 'pencil']
const LIFT = 130 // how long a piece is held over its old square
const REPLY = 190 // Black's reply is seen before White's next move
const NONE = new Set()
const FIGURES = { w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }, b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' } }

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
// the half-move the board shows for a row: White's move of that number, before Black replies
const plyOf = (row, moves) => Math.max(0, Math.min(row, moves - 1) * 2 + 1)

// Figurine notation: a small piece in place of its letter.
function Move({ san, side }) {
  const figure = FIGURES[side][san[0]]
  const rest = (figure ? san.slice(1) : san).replace('x', '×').replaceAll('-', '–')
  return (
    <span className={s.san} dir="ltr" aria-hidden="true">
      {figure && <span className={s.figure}>{figure}</span>}
      {rest}
    </span>
  )
}

// The annotator's sign, ringed in pencil.
const Sign = ({ sign }) =>
  sign ? (
    <span className={s.sign} aria-hidden="true">
      <svg viewBox="0 0 40 40" preserveAspectRatio="none">
        <path d="M9 9 C18 0 34 4 37 16 C40 29 28 39 17 37 C5 35 0 24 4 14 C6 8 13 3 22 3" />
      </svg>
      {sign}
    </span>
  ) : null

function Entry({ item, headed }) {
  return (
    <div className={s.entry}>
      {headed && (
        <h3 dir="auto">
          {item.title}
          {item.at && `, ${item.at}`} <Sign sign={item.sign} />
          {item.sign && <span className={s.hear}>, {SIGNS[item.sign]}</span>}
        </h3>
      )}
      <p className={s.did}>
        {item.did}
        {item.when && (
          <span dir="ltr" data-solo={headed ? undefined : true}>
            {' · '}
            {item.when}
          </span>
        )}
      </p>
      {item.note && (
        <p className={s.lead} dir="auto">
          {item.note}
        </p>
      )}
      {item.words.map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {item.points.length > 0 && (
        <ul>
          {item.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {item.tags.length > 0 && (
        <p className={s.tags} dir="auto">
          {item.tags.join(' · ')}
        </p>
      )}
      {item.url && (
        <p>
          <a className={s.link} href={item.url} dir="ltr">
            {plainUrl(item.url)}
          </a>
        </p>
      )}
    </div>
  )
}

// The board's state: which half-move it shows, and which pieces are in the hand or just set down.
function useGame() {
  const [state, setState] = useState({ ply: 0, lift: NONE, landed: NONE })
  const ply = useRef(0)
  const timers = useRef([])
  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])
  const show = useCallback(
    (to) => {
      stop()
      const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
      const set = (at, landed) => {
        ply.current = at
        setState({ ply: at, lift: NONE, landed })
      }
      if (calm()) return set(to, NONE)
      const hop = (next, then) => {
        const was = POSITIONS[ply.current]
        const moved = new Set(POSITIONS[next].filter((p, i) => p.at !== was[i].at).map((p) => p.id))
        setState({ ply: ply.current, lift: moved, landed: NONE })
        later(() => {
          set(next, moved)
          then?.()
        }, LIFT)
      }
      // one move on: Black's reply first, then White's. Anything further is one jump.
      if (to === ply.current + 2) hop(to - 1, () => later(() => hop(to), REPLY))
      else hop(to)
    },
    [stop]
  )
  useEffect(() => stop, [stop])
  return [state, show]
}

export default function ChessRecord({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const count = m.moves.length
  const canReply = m.links.length + m.next.length > 0
  const final = canReply ? count : count - 1

  const [printed, setPrinted] = useState(true) // the page as built: every annotation open
  const [game, show] = useGame()
  const [at, setAt] = useState(-1) // the row the board stands at; -1 is before the first move
  const [open, setOpen] = useState(false) // whether that row is unfolded
  const [begun, setBegun] = useState(false) // the pieces are set up and the game is on
  const [note, setNote] = useState(false)
  const [piece, setPiece] = useState(-1)
  const [stepped, setStepped] = useState(false)
  const root = useRef(null)
  const figure = useRef(null)
  const sheet = useRef(null)
  const held = useRef(null) // the row being opened and where it was on the screen

  const style = useMemo(() => {
    const colors = settings?.colors && typeof settings.colors === 'object' ? settings.colors : {}
    return Object.fromEntries(COLORS.filter((k) => HEX.test(colors[k])).map((k) => [`--${k}`, colors[k]]))
  }, [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [style])

  // The opening: once the ranks are set up, White's first move is played and unfolds.
  const opening = useRef(0)
  useEffect(() => {
    setPrinted(false)
    if (!count && !canReply) return
    const begin = () => {
      setBegun(true)
      show(plyOf(0, count))
      setAt(0)
      setOpen(true)
    }
    if (calm()) return begin()
    const set = [...figure.current.querySelectorAll(`.${b.set}`)].flatMap((el) => el.getAnimations())
    const left = Math.max(0, ...set.map((a) => (a.effect.getComputedTiming().endTime || 0) - (a.currentTime || 0)))
    opening.current = setTimeout(begin, Math.min(left, 1500) + 260)
    return () => clearTimeout(opening.current)
  }, [count, canReply, show])

  const go = useCallback(
    (row, unfold = true) => {
      clearTimeout(opening.current)
      setBegun(true)
      const button = sheet.current.querySelector(`[data-row="${row}"]`)
      held.current = button && { button, top: button.getBoundingClientRect().top }
      setAt(row)
      setOpen(unfold && row >= 0)
      show(row < 0 ? 0 : plyOf(row, count))
    },
    [count, show]
  )

  // Unfolding one row folds another. Keep the row under the pointer, clear of the pinned board, and its annotation in view.
  useLayoutEffect(() => {
    if (!held.current) return
    const { button, top } = held.current
    held.current = null
    const by = (y) => y && window.scrollBy({ top: y, behavior: 'instant' })
    by(button.getBoundingClientRect().top - top)
    const row = button.closest('li').getBoundingClientRect()
    const board = figure.current.getBoundingClientRect()
    const over = board.right > row.left && board.left < row.right
    const from = (over ? figure.current.offsetHeight : 0) + 8
    if (row.top < from) by(row.top - from)
    else if (row.bottom > window.innerHeight - 8) by(Math.min(row.bottom - window.innerHeight + 8, row.top - from))
  }, [at, open])

  const step = useCallback(
    (by) => {
      const row = Math.max(-1, Math.min(final, at + by))
      if (row === at) return
      setStepped(true)
      go(row)
      // when the keyboard is on the list, it goes along with the game
      if (sheet.current.contains(document.activeElement) && document.activeElement.dataset.row) {
        sheet.current.querySelector(`[data-row="${row}"]`)?.focus({ preventScroll: true })
      }
    },
    [at, final, go]
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      const onList = Boolean(e.target.dataset?.row)
      const by = { ArrowRight: m.rtl ? -1 : 1, ArrowLeft: m.rtl ? 1 : -1, ArrowDown: onList && 1, ArrowUp: onList && -1 }[e.key]
      if (!by) return
      e.preventDefault()
      step(by)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [m.rtl, step])

  const press = (row) => {
    setStepped(false)
    go(row, !(open && at === row))
  }
  const shown = (row) => printed || (open && at === row)

  const ended = at === count && count > 0
  const current = game.ply ? { move: PLIES[game.ply - 1], n: Math.ceil(game.ply / 2), side: game.ply % 2 ? 'w' : 'b' } : null
  const heard = current ? `Position after move ${current.n}, ${current.side === 'b' ? 'Black: ' : ''}${inWords(current.move)}` : 'The starting position'
  const here = ended ? 'Your move' : m.moves[at] ? m.moves[at].items[0].title + (m.moves[at].items.length > 1 ? ` and ${m.moves[at].items.length - 1} more` : '') : ''
  const subject = open && m.moves[at] ? `: ${m.moves[at].items.map((x) => [x.title, x.at].filter(Boolean).join(', ')).join('; ')}` : ended ? ': your move' : ''

  return (
    <div ref={root} className={`${s.page} ${fontVars}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-printed={printed || undefined}>
      <div className={s.spread}>
        <section ref={figure} className={s.figureBox} aria-label="The board">
          <Board ply={game.ply} lift={game.lift} landed={game.landed} setting={!begun} ring={m.pieces[piece]?.type} label={heard} />
          <Tray ply={game.ply} />
          <div className={s.under}>
            {here && (
              <p className={s.subject} dir="auto" aria-hidden="true">
                {here}
              </p>
            )}
            <button type="button" className={s.step} onClick={() => step(-1)} disabled={at < 0} aria-label="One move back">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5 L8 12 L15 19" />
              </svg>
            </button>
            <p className={s.caption} dir="ltr">
              <span aria-hidden="true">
                {current ? (
                  <>
                    After {current.n}
                    {current.side === 'w' ? '. ' : '… '}
                    <Move san={current.move.san} side={current.side} />
                  </>
                ) : (
                  'The starting position'
                )}
              </span>
              <span className={s.hear} aria-live={stepped ? 'polite' : 'off'}>
                {heard}
                {subject}
              </span>
            </p>
            <button type="button" className={s.step} onClick={() => step(1)} disabled={at >= final} aria-label="One move on">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5 L16 12 L9 19" />
              </svg>
            </button>
          </div>
        </section>

        <main ref={sheet} className={s.sheet}>
          <header className={s.head}>
            <p className={s.form}>
              <span>Score sheet</span>
            </p>
            <div className={s.field}>
              <span className={s.tag}>White</span>
              <div>
                <h1 dir="auto">{m.name}</h1>
                {m.label && (
                  <p className={s.label} dir="auto">
                    {m.label}
                  </p>
                )}
              </div>
            </div>
            <div className={s.pair}>
              <div className={s.field}>
                <span className={s.tag}>Black</span>
                <p dir="auto">{m.black}</p>
              </div>
              {m.where && (
                <div className={s.field}>
                  <span className={s.tag}>Place</span>
                  <p dir="auto">{m.where}</p>
                </div>
              )}
            </div>
            {m.occasion && (
              <div className={s.field}>
                <span className={s.tag}>Occasion</span>
                <p className={s.occasion} dir="auto">
                  {m.occasion}
                </p>
              </div>
            )}
            {m.note.length > 0 && (
              <div className={s.note}>
                <h2>
                  <button type="button" aria-expanded={printed || note} aria-controls="cr-note" onClick={() => setNote(!note)}>
                    <span className={s.tag}>Note</span>
                    <span className={s.peek} dir="auto">
                      {printed || note ? 'In White’s own words' : m.note[0]}
                    </span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 9 L12 16 L19 9" />
                    </svg>
                  </button>
                </h2>
                <div id="cr-note" className={s.fold} data-open={printed || note || undefined}>
                  <div className={s.entry}>
                    {m.note.map((t, i) => (
                      <p key={i} dir="auto">
                        {t}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </header>

          <div className={s.columns}>
            <h2>
              <span>White</span>
              <span className={s.hear}>’s moves</span>
            </h2>
            <span aria-hidden="true">Black</span>
          </div>
          {(m.projects || m.signs.length > 0) && (
            <p className={s.key}>
              {m.signs.map((k) => (
                <span key={k}>
                  <b>{k}</b> {SIGNS[k]}
                </span>
              ))}
              {m.projects && (
                <span>
                  <i className={s.flag} /> a project
                </span>
              )}
            </p>
          )}

          <ol className={s.moves}>
            {m.moves.map((move, i) => {
              const white = PLIES[i * 2]
              const reply = i < count - 1 ? PLIES[i * 2 + 1] : null
              const [first, ...others] = move.items
              return (
                <li key={i} className={s.row} data-open={shown(i) || undefined} data-at={at === i || undefined}>
                  <h3>
                    <button type="button" data-row={i} aria-expanded={shown(i)} aria-controls={`cr-${i}`} onClick={() => press(i)}>
                      <span className={s.hear}>
                        Move {i + 1}, {inWords(white)}
                        {move.sign && `, ${SIGNS[move.sign]}`}.{move.project && ' A project:'}
                      </span>
                      {move.project && <i className={s.flag} />}
                      <span className={s.no} aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className={s.white}>
                        <Move san={white.san} side="w" />
                        <Sign sign={move.sign} />
                      </span>
                      <span className={s.title} dir={m.rtl ? undefined : 'auto'}>
                        {first.title}
                        {first.at && <span>, {first.at}</span>}
                        {others.length > 0 && <span> and {others.length} more</span>}
                      </span>
                      <span className={s.when} dir="ltr">
                        {move.when}
                      </span>
                    </button>
                  </h3>
                  <p className={s.reply}>
                    {reply ? (
                      <>
                        <span className={s.hear}>Black: {inWords(reply)}</span>
                        <Move san={reply.san} side="b" />
                      </>
                    ) : (
                      <span aria-hidden="true">…</span>
                    )}
                  </p>
                  <div id={`cr-${i}`} className={s.fold} data-open={shown(i) || undefined}>
                    {move.items.map((item, k) => (
                      <Entry key={k} item={item} headed={others.length > 0} />
                    ))}
                  </div>
                </li>
              )
            })}
            <li className={`${s.row} ${s.yours}`} data-open={(canReply && shown(count)) || undefined} data-at={(canReply && at === count) || undefined}>
              <h3>
                {canReply ? (
                  <button type="button" data-row={count} aria-expanded={shown(count)} aria-controls="cr-end" onClick={() => press(count)}>
                    <span className={s.no} aria-hidden="true">
                      <bdi dir="ltr">{count ? `${count}…` : 1}</bdi>
                    </span>
                    <span className={s.ask}>Your move</span>
                  </button>
                ) : (
                  <p>
                    <span className={s.no} aria-hidden="true">
                      <bdi dir="ltr">{count ? `${count}…` : 1}</bdi>
                    </span>
                    <span className={s.ask}>Your move</span>
                  </p>
                )}
              </h3>
              {canReply && (
                <div id="cr-end" className={s.fold} data-open={shown(count) || undefined}>
                  <div className={s.entry}>
                    {m.next.length > 0 && <p className={s.did}>What White has in mind</p>}
                    {m.next.map((t, i) => (
                      <p key={i} className={s.lead} dir="auto">
                        {t}
                      </p>
                    ))}
                    {m.links.length > 0 && (
                      <dl className={s.links}>
                        {m.links.map(([kind, words, href], i) => (
                          <div key={i}>
                            <dt dir="auto">{kind}</dt>
                            <dd>
                              <a className={s.link} href={href} dir="ltr">
                                {words}
                              </a>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                </div>
              )}
            </li>
          </ol>
          <p className={s.result}>
            <span aria-hidden="true">*</span> The game goes on
          </p>
        </main>

        {m.pieces.length > 0 && (
          <section className={s.legend} aria-label="White’s pieces: skills" data-many={m.pieces.length > 3 || undefined} style={{ '--n': m.pieces.length }}>
            <h2>White’s pieces</h2>
            <ul>
              {m.pieces.map((p, i) => (
                <li key={p.type}>
                  <button type="button" aria-expanded={printed || piece === i} aria-controls={`cr-piece-${i}`} onClick={() => setPiece(piece === i ? -1 : i)}>
                    <Piece type={p.type} side="w" className={s.stand} />
                    <span className={s.hear}>{pieceName(p.type)}: </span>
                    <span dir="auto">
                      {p.areas[0].name}
                      {p.areas.length > 1 && ` and ${p.areas.length - 1} more`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {m.pieces.map((p, i) => (
              <div key={p.type} id={`cr-piece-${i}`} className={s.fold} data-open={printed || piece === i || undefined}>
                {p.areas.map((k, j) => (
                  <p key={j} className={s.area} dir="auto">
                    <b>{k.name}</b>
                    {k.keywords.length > 0 && <span> {k.keywords.join(' · ')}</span>}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  )
}
