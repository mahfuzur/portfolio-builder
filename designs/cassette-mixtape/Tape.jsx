import { useId } from 'react'
import Hand, { fitTitle, shorten } from './Hand'
import { doodle } from './doodle'
import s from './tape.module.css'

const TEETH = [0, 60, 120, 180, 240, 300]
export const EMPTY = 21 // radius of a bare hub with a few turns left on it, and of a full reel
export const FULL = 56
export const packs = (p) => [Math.sqrt(FULL ** 2 + p * (EMPTY ** 2 - FULL ** 2)), Math.sqrt(EMPTY ** 2 + p * (FULL ** 2 - EMPTY ** 2))]

// The shell: five screws, a paper label and two hubs behind a window. `reels` holds refs when it is in the player.
export function Shell({ tape, letter = 'A', wound = 0, reels, fan }) {
  const id = useId()
  const [a, b] = packs(wound)
  const blank = tape.kind === 'blank'
  return (
    <div className={s.shell} data-fan={fan || undefined} data-kind={tape.kind} data-tone={tape.id % 3} data-pen={tape.pen}>
      <svg viewBox="0 0 300 190" aria-hidden="true">
        <defs>
          <clipPath id={`${id}w`}>
            <rect x="60" y="55" width="180" height="50" rx="12" />
          </clipPath>
        </defs>
        <rect className={s.body} x="1" y="1" width="298" height="188" rx="11" />
        <path className={s.edge} d="M4 178V13a9 9 0 0 1 9-9h274a9 9 0 0 1 9 9" />
        <path className={s.foot} d="M62 189 74 143h152l12 46" />
        <path className={s.dark} d="M96 176a6 6 0 1 0 .1 0M204 176a6 6 0 1 0 .1 0M124 172h9v9h-9zM167 172h9v9h-9z" />
        {[[13, 13], [287, 13], [13, 177], [287, 177], [150, 157]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${(x * 7 + tape.id * 31) % 90})`}>
            <circle className={s.screw} r="5.4" />
            <path className={s.slot} d="M-3.4 0h6.8M0-3.4v6.8" />
          </g>
        ))}
        <rect className={s.paper} x="24" y="12" width="252" height="118" rx="7" />
        <path className={s.rule} d="M34 47h232" />
        {!blank && <path className={s.band} d="M24 113h252v10a7 7 0 0 1-7 7H31a7 7 0 0 1-7-7z" />}
        <rect className={s.window} x="60" y="55" width="180" height="50" rx="12" />
        <g clipPath={`url(#${id}w)`}>
          <circle ref={reels?.packA} className={s.pack} cx="104" cy="80" r={a} />
          <circle ref={reels?.packB} className={s.pack} cx="196" cy="80" r={b} />
        </g>
        {[[104, 'hubA'], [196, 'hubB']].map(([x, k]) => (
          <g key={k} transform={`translate(${x} 80)`}>
            <circle className={s.hub} r="17" />
            <g ref={reels?.[k]} transform={`rotate(${tape.id * 17})`}>
              <circle className={s.dark} r="11.5" />
              {TEETH.map((t) => (
                <rect key={t} className={s.hub} x="-1.8" y="-12.5" width="3.6" height="6" transform={`rotate(${t})`} />
              ))}
            </g>
          </g>
        ))}
        <path className={s.glint} d="M72 60h70l-16 40H66V66z" />
      </svg>
      <span className={s.letter}>{letter}</span>
      {!blank && (
        <span className={s.label} dir="auto" style={{ '--f': fitTitle(tape.title, { max: 13.5, width: fan && tape.years ? 53 : 78, min: 5.6 }) }}>
          <Hand>{tape.title}</Hand>
        </span>
      )}
      {!blank && tape.years && <span className={s.when} dir="ltr">{tape.years}</span>}
    </div>
  )
}

// The card's front as it shows through a closed case.
function Inlay({ tape, fan }) {
  const me = tape.kind === 'me'
  return (
    <div className={s.inlay} data-fan={fan || undefined} data-kind={tape.kind} data-pen={tape.pen} dir="auto">
      <span className={s.name} style={{ '--f': fitTitle(tape.title, fan ? { max: 17, width: tape.years ? 60 : 82, min: 5.5 } : me ? { max: 19.5, lines: 2, width: 84, min: 9 } : { max: 19, lines: 2, width: 80, min: 8.5 }) }}>
        <Hand>{tape.title}</Hand>
      </span>
      {me ? (
        <span className={s.sentence}>
          <Hand>{shorten(tape.line, 82)}</Hand>
        </span>
      ) : (
        <>
          <span className={s.role}>
            <Hand>{shorten(tape.role, 48)}</Hand>
          </span>
          <span className={s.years}><bdi dir="ltr">{tape.years}</bdi></span>
          <svg className={s.doodle} viewBox="0 0 100 60" aria-hidden="true">
            <path d={doodle(tape.id)} />
          </svg>
        </>
      )}
    </div>
  )
}

// One tape as it lies in the box: in its case, out of it, or in its case and standing on edge.
// In a phone's fan only the top of each tape shows, so there the title and the years share one line.
export default function Tape({ tape, form, out, fan }) {
  if (form === 'edge')
    return (
      <div className={s.edgeOn} data-pen={tape.pen} data-out={out || undefined} dir="auto">
        <span className={s.spineName}>
          <Hand>{tape.title}</Hand>
        </span>
        <span dir="ltr">{tape.years}</span>
      </div>
    )
  if (form === 'bare') return out ? null : <Shell tape={tape} fan={fan} wound={(tape.id * 0.37) % 0.8} />
  return (
    <div className={s.case} data-fan={fan || undefined} data-out={out || undefined}>
      {tape.kind === 'blank' ? !out && <Shell tape={tape} /> : <Inlay tape={tape} fan={fan} />}
      <span className={s.plastic} />
      {tape.kind === 'blank' && <span className={s.sticker}>your turn</span>}
    </div>
  )
}
