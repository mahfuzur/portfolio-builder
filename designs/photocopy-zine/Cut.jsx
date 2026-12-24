// The things a page is pasted up from: scraps, pictures, headline strips, marker lines.
import { createContext, Fragment, useContext } from 'react'
import { MARGIN, arrowBox, arrowLine, between, cutLine, dice, isLatin, isRtl } from './paper'
import outlines from './art/outlines.json'
import bolt from './art/bolt.webp'
import burst from './art/burst.webp'
import cube from './art/cube.webp'
import disc from './art/disc.webp'
import envelope from './art/envelope.webp'
import flower from './art/flower.webp'
import hand from './art/hand.webp'
import key from './art/key.webp'
import moon from './art/moon.webp'
import ring from './art/ring.webp'
import scissors from './art/scissors.webp'
import star from './art/star.webp'
import s from './zine.module.css'

const ART = { bolt, burst, cube, disc, envelope, flower, hand, key, moon, ring, scissors, star }
const NAMES = { bolt: 'a lightning bolt', burst: 'a starburst', cube: 'a cube', disc: 'a ball', envelope: 'an envelope', flower: 'a flower', hand: 'a pointing hand', key: 'a key', moon: 'a crescent moon', ring: 'a ring', scissors: 'a pair of scissors', star: 'a star' }

// { seed, page }: what the paper on this page is cut by, and the page's number
export const Page = createContext({ seed: '', page: 1 })
export const cx = (...names) => names.filter(Boolean).join(' ')

// the paper itself and the grey ghost its edge leaves on the glass
export function Paper({ kind, seed, look = 'white', className, children, as: Tag = 'div' }) {
  return (
    <>
      <span className={s.ghost} aria-hidden="true" data-line={kind} data-seed={seed} data-out="5" style={{ clipPath: cutLine(kind, seed, 0, 5) }} />
      <Tag className={cx(s.paper, s[look], className)} data-line={kind} data-seed={seed} style={{ clipPath: cutLine(kind, seed) }}>
        {children}
      </Tag>
    </>
  )
}

export function Tape({ seed, at = 'top' }) {
  const rnd = dice(`${seed}/tape`)
  return (
    <span
      className={cx(s.tape, s[`tape-${at}`])}
      aria-hidden="true"
      style={{ '--x': `${Math.round(between(rnd, 26, 66))}%`, '--turn': `${Math.round(between(rnd, -9, 9))}deg`, clipPath: cutLine('tape', `${seed}/tape`) }}
    />
  )
}

// What is pasted underneath: the owner's line, something from the résumé, or a ruler, or the bare page number.
function Under({ under, seed, page }) {
  if (under?.is === 'crossed') return <span className={cx(s.under, s.crossed)} aria-hidden="true"><s dir="auto">{under.text}</s></span>
  if (under?.is === 'note') return <span className={cx(s.under, s.jot)} aria-hidden={under.told ? undefined : 'true'}><span dir="auto">{under.text}</span></span>
  return dice(`${seed}/under`)() < 0.55 ? (
    <span className={cx(s.under, s.ruler)} aria-hidden="true">
      <span>{Array.from({ length: 24 }, (_, i) => <i key={i}>{i + 1}</i>)}</span>
    </span>
  ) : (
    <span className={cx(s.under, s.bare)} aria-hidden="true">{page}</span>
  )
}

// a headline in at most five strips
function strips(text) {
  const words = text.split(/\s+/).filter(Boolean)
  const per = Math.ceil(words.length / 5)
  return Array.from({ length: Math.ceil(words.length / per) }, (_, i) => words.slice(i * per, i * per + per).join(' '))
}

// One cut-out in its place on the page. The place stays; the cut-out can be carried off it.
export function Cut({ id, kind = 'snip', look = 'white', tilt = 1.2, z = 4, under = null, tape, staple, label, className, paper, bare, headline, children, style }) {
  const { seed: base, page } = useContext(Page)
  const seed = `${base}/${page}/${id}`
  const rnd = dice(seed)
  const lean = between(rnd, 0.35, 1) * tilt * (rnd() < 0.5 ? -1 : 1)
  return (
    <div className={cx(s.slot, bare && s.bareSlot, headline && isRtl(headline) && s.fromRight, className)} style={{ '--z': z, '--w': Math.round(between(rnd, 88, 100)), '--s': between(rnd, 0, 1).toFixed(2), '--first': headline ? strips(headline)[0].length : undefined, ...style }}>
      <Under under={under} seed={seed} page={page} />
      <div
        className={s.cut}
        data-cut=""
        data-below={under ? (under.is === 'crossed' ? `${under.text}, crossed out` : under.text) : undefined}
        tabIndex={0}
        role="group"
        aria-label={label}
        style={{ '--r': `${lean.toFixed(2)}deg` }}
      >
        {bare ? children : <Paper kind={kind} seed={seed} look={look} className={paper}>{children}</Paper>}
        {tape && <Tape seed={seed} at={tape} />}
        {staple && <span className={s.staple} aria-hidden="true" />}
      </div>
    </div>
  )
}

// A halftone picture, scissored out with a white border.
export function Picture({ id, art, look = 'white', className, z = 2, tilt = 9, ...rest }) {
  const { ratio } = outlines[art]
  return (
    <Cut
      id={id}
      kind={`shape:${art}`}
      look={look}
      tilt={tilt}
      z={z}
      label={`Loose picture: ${NAMES[art]}`}
      className={cx(s.picture, (ratio > 1.7 || ratio < 0.8) && s.thin, className)}
      style={{ '--ratio': ((1 + 2 * MARGIN) / (1 / ratio + 2 * MARGIN)).toFixed(3) }}
      {...rest}
    >
      <img src={ART[art].src} width={ART[art].width} height={ART[art].height} alt="" draggable={false} decoding="async" />
    </Cut>
  )
}

const LOOKS = [
  ['black', 'fat'],
  ['white', 'block'],
  ['white', 'typed'],
  ['white', 'fat'],
  ['black', 'block'],
  ['news', 'block'],
]

// A headline pasted together from strips, a word or two on each, clipped from different papers.
export function Strips({ text, seed, as: Tag = 'h2', id, className, pink }) {
  const { seed: base, page } = useContext(Page)
  const parts = strips(text)
  const long = Math.max(...parts.map((p) => p.length))
  const rnd = dice(`${base}/${page}/${seed}/strips`)
  let n = Math.floor(rnd() * LOOKS.length)
  return (
    <Tag className={cx(s.strips, className)} id={id} dir="auto" style={{ '--long': Math.max(5, long) }}>
      {parts.map((part, i) => {
        n = (n + 1 + Math.floor(rnd() * 3)) % LOOKS.length
        const [look, face] = LOOKS[n]
        return (
          <Fragment key={i}>
            <span className={s.strip} style={{ '--turn': `${between(rnd, -1.6, 1.6).toFixed(2)}deg`, '--drop': `${between(rnd, -0.07, 0.07).toFixed(2)}em` }}>
              <Paper as="span" kind="strip" seed={`${base}/${page}/${seed}/${i}`} look={pink === i ? 'pink' : look} className={cx(s.word, s[isLatin(part) ? face : 'noto'])}>
                {part}
              </Paper>
            </span>{' '}
          </Fragment>
        )
      })}
    </Tag>
  )
}

// A marker arrow, drawn three times over so that it can shiver.
export function Arrow({ kind, seed, className }) {
  const [w, h] = arrowBox(kind)
  return (
    <svg className={cx(s.arrow, className)} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {[0, 1, 2].map((f) => <path key={f} d={arrowLine(kind, seed, f)} />)}
    </svg>
  )
}

export function Tick({ seed }) {
  const rnd = dice(seed)
  const j = (v) => Math.round((v + (rnd() - 0.5) * 6) * 10) / 10
  return (
    <svg className={s.tick} viewBox="0 0 40 36" aria-hidden="true">
      <path d={`M${j(5)} ${j(18)}Q${j(12)} ${j(22)} ${j(15)} ${j(31)}Q${j(22)} ${j(12)} ${j(37)} ${j(3)}`} />
    </svg>
  )
}

// Typed text, one paragraph after another.
export const Typed = ({ lines, className }) => lines.map((p, i) => <p key={i} className={className} dir="auto">{p}</p>)

// Text too long for one scrap goes on to a second, taped below the first.
export function Scraps({ id, parts, label, under, kinds = ['torn', 'foot', 'torn'], head, className, tape, look }) {
  return parts.map((lines, i) => (
    <Cut key={i} id={`${id}-${i}`} kind={kinds[i % kinds.length]} look={look} tilt={1.1} z={5 + i} label={i ? `${label}, continued` : label} under={i ? null : under} tape={i ? 'top' : tape} className={cx(s.text, i && s.cont, className)} paper={s.body}>
      {i === 0 && head}
      {i > 0 && <p className={s.contd}>(cont.)</p>}
      <Typed lines={lines} />
    </Cut>
  ))
}

export function Sheet({ look, seed, className }) {
  return <span className={cx(s.sheet, s[`sheet-${look}`], className)} aria-hidden="true" style={{ clipPath: cutLine('sheet', seed) }} />
}
