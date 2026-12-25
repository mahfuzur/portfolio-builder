// The small engraved pieces: decorated initials, rules, the pointing hand, medallions and tailpieces.
import { useEffect, useId, useMemo, useState } from 'react'
import Engraving, { Mirrored } from './Engraving'
import { flower, hand, leaf, ruleUnit, sprig, spray, vine, wreath } from './ornament'
import s from './ornament.module.css'

// A band of one repeating unit.
export function Rule({ seed, kind, className = '' }) {
  const id = useId().replace(/[^\w-]/g, '')
  const unit = useMemo(() => ruleUnit(kind || hand(seed).rule), [kind, seed])
  return (
    <svg className={`${s.band} ${className}`} width="100%" height="14" aria-hidden="true">
      <defs>
        {/* counted from the middle, so both ends are cut alike */}
        <pattern id={id} width={unit.size} height="14" patternUnits="userSpaceOnUse">
          <path className={s.unit} d={unit.lines} />
          <path className={s.solid} d={unit.solids} />
        </pattern>
      </defs>
      <svg x="50%" overflow="visible">
        <rect x="-1200" width="2400" height="14" fill={`url(#${id})`} />
      </svg>
    </svg>
  )
}

export function Hand({ className = '' }) {
  return (
    <svg className={`${s.hand} ${className}`} viewBox="0 0 66 32" aria-hidden="true">
      <path d="M1.5 5.5L10 3.4L12.4 28L3 29.6Z" />
      <path className={s.fine} d="M4.2 5.2L5.8 29M6.4 4.7L8 28.6M8.6 4.1L10.2 28.2" />
      <path d="M11 7C17 5.4 23 3.6 29 4.6C34 3.2 39 5.2 41.5 8.2L60 8.4C64.2 8.6 64.2 14 60 14.2L42.6 14.8C45.6 15.4 45.4 19.6 42 19.8C44.4 20.6 43.8 24.4 40.4 24.4C42 25.6 40.6 28.4 37.4 28.4C28 29.8 20 28.6 12.2 26Z" />
      <path className={s.fine} d="M42.6 14.8C38 15 34 15 31 16.4M42 19.8C38 20 34.4 19.6 31.4 20.6M40.4 24.4C37 24.6 34 24.2 32 24.8M59 9.6C61.4 9.4 62.4 10.6 62.2 12" />
      <path d="M20 10.4C26 8.4 31 9.6 36.4 10.2C40.4 10.8 39.8 15 36 14.8C31.6 14.6 28.4 15.4 25.6 18.4" />
      <path className={s.fine} d="M14 23.6L18 26.6M16.4 22.4L21.4 27M19 21.8L24.6 27.3M21.8 21.4L27.6 27.4M24.6 21.2L30.4 27.2M27.6 21.4L33 26.8M46 12.8L48.6 13.8M49.6 12.8L52 13.8M53.2 12.6L55.6 13.7" />
    </svg>
  )
}

// A small lozenge between two short lines, to part one thing from the next.
export function Lozenge({ className = '' }) {
  return (
    <svg className={`${s.lozenge} ${className}`} viewBox="0 0 120 12" aria-hidden="true">
      <path className={s.unit} d="M0 6H46M74 6H120M50 6L60 1L70 6L60 11Z" />
      <path className={s.solid} d="M55 6L60 3.4L65 6L60 8.6ZM44 4.4L48 6L44 7.6ZM76 4.4L72 6L76 7.6Z" />
    </svg>
  )
}

// The bud at each end of a closed band. Its leaves stir under the pointer: this is where the border grows from.
export function Bud({ seed, className = '' }) {
  const d = useMemo(() => {
    const h = hand(seed)
    return { leaf: leaf(19, 19 * h.slender, { bend: 0.5, lobes: 2 }), flip: leaf(19, 19 * h.slender, { bend: -0.5, lobes: 2 }), bloom: flower('bud', 9) }
  }, [seed])
  return (
    <svg className={`${s.bud} ${className}`} viewBox="-6 -20 48 40" aria-hidden="true">
      <path className={s.unit} d="M-6 0H16" />
      <g transform="translate(3 0) rotate(-22)">
        <path className={s.leaf} d={d.leaf} />
      </g>
      <g transform="translate(3 0) rotate(22)">
        <path className={s.leaf} d={d.flip} />
      </g>
      <g transform="translate(18 0)">
        <path className={s.boss} d={d.bloom} />
      </g>
    </svg>
  )
}

const DROPS = /^(["'“‘«„([¿¡]*)((?:\p{Script=Latin}|\p{Script=Greek}|\p{Script=Cyrillic}|\p{Script=Hebrew}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Armenian}|\p{Script=Georgian}|\p{N})\p{M}*)/u

// A paragraph that opens with a letter in a hatched square, a vine wound through it. The letter is a picture: the whole
// first word stays in the text for screen readers. Scripts whose letters join keep their first word whole.
export function Opening({ text, tall = 5, className = '', as: Tag = 'p' }) {
  const m = text.match(DROPS)
  const short = text.length < 115
  if (!m) return <Tag dir="auto" className={className}>{text}</Tag>
  const letter = m[2].toLocaleUpperCase()
  const first = text.match(/^\S+/)[0]
  const word = first.length > 18 ? m[0] : first
  return (
    <Tag dir="auto" className={`${s.opening} ${short ? s.lead : ''} ${className}`} data-tall={short ? 5 : tall}>
      <Initial letter={letter} seed={text.slice(0, 40)} />
      <span className={short ? s.leadText : undefined}>
        <span className={s.sr}>{word}</span>
        <span aria-hidden="true" className={s.first}>{word.slice(m[0].length)}</span>
        {text.slice(word.length)}
      </span>
    </Tag>
  )
}

function Initial({ letter, seed }) {
  const id = useId().replace(/[^\w-]/g, '')
  const art = useMemo(() => vine(seed), [seed])
  const wide = /[MWQŒÆ]/.test(letter) || /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(letter)
  return (
    <span className={s.initial} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <defs>
          <pattern id={id} width="4" height="2.5" patternUnits="userSpaceOnUse">
            <path className={s.hatch} d="M0 1H4" />
          </pattern>
        </defs>
        <rect x="5" y="5" width="90" height="90" fill={`url(#${id})`} />
        <svg x="5" y="5" width="90" height="90" viewBox="0 0 100 100">
          <Engraving parts={art.behind} />
          <text className={s.letter} x="50" y={wide ? 79 : 84} fontSize={wide ? 80 : 96} textAnchor="middle">
            {letter}
          </text>
          <Engraving parts={art.before} />
        </svg>
        <path className={s.box} d="M1.2 1.2H98.8V98.8H1.2Z" strokeWidth="2.4" />
        <path className={s.box} d="M5 5H95V95H5Z" strokeWidth="1" />
      </svg>
    </span>
  )
}

// An oval in a wreath. What it holds is set over it by whoever uses it.
export function Oval({ seed, children, className = '' }) {
  const art = useMemo(() => wreath(hand(seed), 108, 82, 23), [seed])
  return (
    <div className={`${s.oval} ${className}`}>
      <svg viewBox="-126 -100 252 200" aria-hidden="true">
        <ellipse className={s.oval0} rx="108" ry="82" />
        <Mirrored parts={art} />
        <ellipse className={s.line} rx="91" ry="65.5" strokeWidth="1.8" />
        <ellipse className={s.line} rx="87" ry="61.5" strokeWidth="0.8" />
      </svg>
      <div className={s.inside}>{children}</div>
    </div>
  )
}

// The person's medallion on the title page: a portrait if there is one, engraved initials if not, sprigs on both sides.
export function Frontispiece({ image, letters, seed }) {
  const id = useId().replace(/[^\w-]/g, '')
  const [broken, setBroken] = useState(false)
  // a picture that will not load gives way to the initials, also when it failed before this code ran
  useEffect(() => {
    if (!image) return
    const test = new Image()
    test.onerror = () => setBroken(true)
    test.src = image
    return () => {
      test.onerror = null
    }
  }, [image])
  const art = useMemo(() => {
    const h = hand(seed)
    return [sprig(h, 128, 27, 0.12), sprig(h, 92, 22, -0.3)]
  }, [seed])
  const photo = image && !broken
  return (
    <svg className={s.frontispiece} viewBox="-210 -62 420 124" role={photo ? 'img' : undefined} aria-label={photo ? 'Portrait' : undefined} aria-hidden={photo ? undefined : 'true'}>
      <defs>
        <pattern id={id} width="4" height="2.6" patternUnits="userSpaceOnUse">
          <path className={s.hatch} d="M0 1H4" />
        </pattern>
        <clipPath id={`${id}c`}>
          <ellipse rx="42" ry="52" />
        </clipPath>
      </defs>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g transform="translate(50 20) rotate(-14)">
            <Engraving parts={art[0]} />
          </g>
          <g transform="translate(50 -6) rotate(-26)">
            <Engraving parts={art[1]} />
          </g>
        </g>
      ))}
      <ellipse className={s.oval0} rx="50" ry="60" />
      <ellipse className={s.line} rx="49" ry="59" strokeWidth="2.6" />
      <ellipse className={s.beads} rx="45.5" ry="55.5" />
      <ellipse rx="42" ry="52" fill={`url(#${id})`} />
      {photo ? (
        <image href={image} x="-42" y="-52" width="84" height="104" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} className={s.photo} />
      ) : (
        <text className={s.letter} y={letters.length > 1 ? 17 : 21} fontSize={letters.length > 1 ? 48 : 62} textAnchor="middle">
          {letters}
        </text>
      )}
      <ellipse className={s.line} rx="42" ry="52" strokeWidth="1" />
    </svg>
  )
}

export function Tailpiece({ seed, className = '', slow = 1 }) {
  const art = useMemo(() => spray(hand(seed), 1, slow), [seed, slow])
  return (
    <svg className={`${s.tailpiece} ${className}`} viewBox="-252 -84 504 194" aria-hidden="true">
      <Mirrored parts={art.right} />
      <Engraving parts={art.middle} />
    </svg>
  )
}
