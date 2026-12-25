import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import Drawing, { Letters, Ring } from './Drawing'
import { fit } from './letters'
import { describe } from './model'
import { SHOTS } from './shots'
import s from './storyboard.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const MOVES = { in: 'Push in', out: 'Pull out', left: 'Track left', right: 'Track right', up: 'Crane up', down: 'Crane down' }
const move = (x) => (x.letters === 1 ? '' : MOVES[SHOTS[x.shot].move])
export const Pin = ({ at }) => <i className={s.pin} data-at={at} aria-hidden="true" />

// ---------- one frame and the ruled lines under it ----------
const Shot = memo(function Shot({ x, no, wide, now, show, name, onPick }) {
  const weight = wide ? 9 : 17
  return (
    <li className={s.shot} data-wide={wide || undefined} data-now={now || undefined} data-show={show || undefined}>
      <div className={s.frame} onClick={onPick}>
        <Drawing {...{ shot: x.shot, seed: x.seed, letters: x.letters, name }} weight={weight} marks={wide && !x.letters} />
        <span className={s.no}>
          <span className={s.sr}>Shot </span>
          {no}
          {x.tag && <b>{x.tag}</b>}
        </span>
        {wide && move(x) && (
          <span className={s.move} data-mid={/^P/.test(move(x)) || undefined} aria-hidden="true">
            {move(x)}
          </span>
        )}
        {now && <Ring seed={no} wide={wide ? 17 : 32} />}
        <span className={s.sr}>Drawing: {describe(x)}.</span>
      </div>
      {x.note ? (
        <p className={s.note} dir="auto">
          {x.note}
        </p>
      ) : null}
    </li>
  )
})

// ---------- the strip under a sheet ----------
// `value` runs from 0 to the number of shots: 1.5 is the middle of the second one.
export function Scrub({ n, value, now, label, text, onDown, onMove, onUp, onKeyDown, rtl, marks, className = '' }) {
  const ref = useRef(null)
  const held = useRef(false)
  const read = (e) => {
    const b = ref.current.getBoundingClientRect()
    const u = (e.clientX - b.left) / b.width
    return Math.max(0, Math.min(0.9999, rtl ? 1 - u : u)) * n
  }
  const release = (e) => {
    if (!held.current) return
    held.current = false
    onUp(read(e), e.type === 'pointercancel')
  }
  return (
    <div
      className={`${s.scrub} ${className}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={n}
      aria-valuenow={now + 1}
      aria-valuetext={text}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.button) return
        held.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        onDown(read(e))
      }}
      onPointerMove={(e) => held.current && onMove(read(e))}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div ref={ref} className={s.rail} style={{ '--at': value / n }}>
        {marks || Array.from({ length: n + 1 }, (_, i) => <i key={i} style={{ '--x': i / n }} />)}
        <b />
      </div>
    </div>
  )
}

// ---------- the enlarged frame that stands in for the board while its bar is held ----------
function Film({ x, name, t, tracing, box }) {
  return (
    <div className={s.big} aria-hidden="true" style={{ width: box.w, left: box.off }}>
      <div className={s.screen}>
        <Drawing shot={x.shot} seed={x.seed} letters={x.letters} name={name} weight={Math.round((2.5 / box.w) * 1600)} t={t} tracing={tracing} look="film" />
      </div>
      <p className={s.subtitle} dir="auto">
        {x.note || '\u00a0'}
      </p>
    </div>
  )
}

export function Links({ links }) {
  return (
    <ul className={s.links}>
      {links.map((l, i) => (
        <li key={i}>
          <a href={l.href}>
            <span>{l.name}</span>
            <bdi>{l.text}</bdi>
          </a>
        </li>
      ))}
    </ul>
  )
}

// ---------- a sheet ----------
// `now` is the shot the board was left on (-1 before anyone has touched it), `film` the moment being played on it.
function Sheet({ x, no, name, now, film, act, rtl, still, folded, onFront, level = 2 }) {
  const board = useRef(null)
  const [box, setBox] = useState(null)
  const n = x.shots.length
  const cur = Math.max(0, now)
  const title = x.kind === 'title'
  const H = `h${level}`
  const on = Boolean(film)

  useBrowserLayout(() => {
    if (!on) return
    const b = board.current.getBoundingClientRect()
    const wall = board.current.closest('[data-wall]').getBoundingClientRect()
    const room = Math.min(b.width * 1.5, wall.width - 24)
    const w = Math.round(Math.max(b.width, Math.min(room, ((b.height - 96) * 16) / 9)))
    // grow towards the middle of the wall
    const spare = w - b.width
    const left = Math.max(0, Math.min(spare, spare * ((b.left - wall.left) / Math.max(1, wall.width - b.width))))
    setBox({ w, off: -left })
  }, [on])

  const keys = (e) => {
    const go = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (go) act.step(x.id, Math.max(0, Math.min(n - 1, now < 0 ? 0 : cur + go)))
    else if (e.key === 'Home') act.step(x.id, 0)
    else if (e.key === 'End') act.step(x.id, n - 1)
    else if (e.key === 'Enter') act.enlarge(x.id, cur)
    else if (e.key === ' ' && !still) act.playSheet(x.id)
    else return
    e.preventDefault()
  }
  const odd = n % 2 === 1
  const heading = (
    <>
      {x.head}
      {x.part > 1 && ' (continued)'}
    </>
  )
  const shot = (y, i, wide) => <Shot key={i} x={y} no={i + 1} wide={wide} now={now === i} show={cur === i} name={name} onPick={() => act.enlarge(x.id, i)} />
  const three = title && name.length === 3
  return (
    <article className={s.sheet} data-kind={x.kind} data-sheet={x.id} data-folded={folded || undefined} aria-labelledby={title ? undefined : `sb-h${x.id}`} aria-label={title ? 'Title sheet' : undefined}>
      <Pin at="l" />
      <Pin at="r" />
      <header className={s.head}>
        <p className={s.form}>
          <span>{title ? 'Storyboard' : `Sheet ${no}`}</span>
          {(x.tag || x.kind === 'insert') && <strong className={s.insert}>{x.tag || 'Insert'}</strong>}
          <span dir="ltr">
            {n} {n === 1 ? 'shot' : 'shots'}
          </span>
        </p>
        {!title && (
          <>
            <H id={`sb-h${x.id}`} className={s.title} dir="auto">
              {onFront ? (
                <button type="button" aria-expanded={!folded} onClick={onFront}>
                  {heading}
                </button>
              ) : (
                heading
              )}
            </H>
            {(x.sub || x.dates) && (
              <p className={s.sub}>
                {x.sub && <span dir="auto">{x.sub}</span>}
                {x.dates && <span dir="ltr">{x.dates}</span>}
              </p>
            )}
          </>
        )}
      </header>
      <div className={s.body} data-body="">
        <div ref={board} className={s.board} data-held={(on && box) || undefined}>
          {title ? (
            <>
              <h1 className={s.sr}>{name.join(' ')}</h1>
              <ol className={s.titles} data-three={three || undefined}>
                {three ? (
                  <li className={s.nameShot}>
                    <div className={s.triple} onClick={() => act.enlarge(0, 0)}>
                      {name.map((_, i) => (
                        <div key={i} className={s.frame}>
                          <Part names={name} i={i} />
                        </div>
                      ))}
                      {now === 0 && <Ring seed={1} />}
                    </div>
                    {/* on a phone three frames abreast are too small to read: one frame holds all of it */}
                    <div className={`${s.frame} ${s.whole}`} onClick={() => act.enlarge(0, 0)}>
                      <Drawing letters={1} name={name.join(' ')} weight={8} />
                      <span className={s.no}>1</span>
                      {now === 0 && <Ring seed={1} wide={14} />}
                    </div>
                    {x.shots[0].note && (
                      <p className={s.note} dir="auto">
                        {x.shots[0].note}
                      </p>
                    )}
                  </li>
                ) : (
                  <>
                    <Blank />
                    <li className={s.nameShot}>
                      <div className={s.frame} onClick={() => act.enlarge(0, 0)}>
                        <Drawing letters={1} name={name[0]} weight={8} />
                        <span className={s.no}>1</span>
                        {now === 0 && <Ring seed={1} wide={14} />}
                      </div>
                      {x.shots[0].note && (
                        <p className={s.note} dir="auto">
                          {x.shots[0].note}
                        </p>
                      )}
                    </li>
                    <Blank />
                  </>
                )}
              </ol>
              {n > 1 && (
                <ol className={s.three} data-shots="" start={2} style={{ '--n': n - 1, '--last': n % 2 ? (n + 1) / 2 : n / 2 + 1 }}>
                  {x.shots.slice(1).map((y, i) => shotMid(y, i + 1, now, act, i === 0 && n % 2 === 0))}
                </ol>
              )}
            </>
          ) : (
            <ol className={s.frames} data-shots="" style={{ '--last': odd ? (n + 3) / 2 : n / 2 + 1 }}>{x.shots.map((y, i) => shot(y, i, odd && i === 0))}</ol>
          )}
          {x.links && <Links links={x.links} />}
          {on && box && <Film x={x.shots[film.shot]} name={name.join(' ')} t={film.t} tracing={film.tracing} box={box} />}
        </div>
        <div className={s.strip} data-storyboard-bar="">
          {!still && (
            <button type="button" className={s.play} aria-label={film?.run ? 'Stop' : `Play sheet ${no}`} onClick={() => act.playSheet(x.id)}>
              <Icon k={film?.run ? 'stop' : 'play'} />
            </button>
          )}
          <Scrub
            n={n}
            rtl={rtl}
            now={cur}
            value={film ? film.shot + film.t * 0.98 : cur}
            label={`Scrub sheet ${no}: ${title ? name.join(' ') : x.head}`}
            text={`shot ${cur + 1} of ${n}`}
            onDown={(v) => act.hold(x.id, v)}
            onMove={(v) => act.hold(x.id, v)}
            onUp={(v, lost) => act.release(x.id, v, lost)}
            onKeyDown={keys}
          />
        </div>
        {(x.keywords?.length > 0 || x.url) && x.last && (
          <footer className={s.foot}>
            {x.keywords?.length > 0 && <p dir="auto">{x.keywords.join(' · ')}</p>}
            {x.url && (
              <a href={x.url}>
                <bdi>{plainUrl(x.url)}</bdi>
              </a>
            )}
          </footer>
        )}
      </div>
    </article>
  )
}
export default memo(Sheet)

const Blank = () => (
  <li className={s.blanks} aria-hidden="true">
    {[0, 1].map((i) => (
      <div key={i}>
        <div className={s.frame} />
        <p className={s.note} />
      </div>
    ))}
  </li>
)

const shotMid = (y, i, now, act, odd) => (
  <li key={i} className={s.shot} data-first={odd || undefined} data-now={now === i || undefined} data-show={Math.max(1, now) === i || undefined}>
    <div className={s.frame} onClick={() => act.enlarge(0, i)}>
      <Drawing shot={y.shot} seed={y.seed} weight={13} />
      <span className={s.no}>
        <span className={s.sr}>Shot </span>
        {i + 1}
        {y.tag && <b>{y.tag}</b>}
      </span>
      {now === i && <Ring seed={i + 1} wide={24} />}
      <span className={s.sr}>Drawing: {describe(y)}.</span>
    </div>
    {y.note && (
      <p className={s.note} dir="auto">
        {y.note}
      </p>
    )}
  </li>
)

export function Icon({ k }) {
  const d = {
    play: 'M7 4.5v15l12-7.5z',
    stop: 'M6 6h12v12H6z',
    pause: 'M6 5h4.5v14H6zM13.5 5H18v14h-4.5z',
    next: 'M6 5v14l9-7zM16 5h2.6v14H16z',
    back: 'M18 5v14l-9-7zM5.4 5H8v14H5.4z',
  }[k]
  return (
    <svg className={s.icon} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      {d ? <path d={d} /> : <path d="M6 6l12 12M18 6L6 18" className={s.cross} />}
    </svg>
  )
}

// a long name, a part to each of three frames; the short parts are not much larger than the longest one
function Part({ names, i }) {
  const size = 1.5 * Math.min(...names.map((n) => fit(n, 1470, 690).size))
  return (
    <svg className={s.drawing} viewBox="0 0 1600 900" aria-hidden="true" focusable="false">
      <Letters text={names[i]} weight={13} size={size} />
    </svg>
  )
}
