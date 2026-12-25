import { Fragment, memo } from 'react'
import { BASE, GAP, LEAD, TURNS } from './solve'
import s from './poster.module.css'

const LETTERS = 0.36 // em: narrower than any average letter, so the repeats always reach the end of their band

// the same band told again and again until its lines are full; a very short one takes turns with the name
function repeats(band, name, lines, em) {
  const joint = /·$/.test(band.text) ? ' ' : ' · '
  const again = band.text.length < 90 && band.key ? `${band.text} · ${name} · ` : band.text + joint
  const length = Math.ceil((lines * em) / LETTERS)
  return (joint + again.repeat(Math.ceil(length / again.length)).slice(0, length)).replace(BREAKS, '$1\u200b')
}

// an address may break after a slash, a dot or an @, as nothing else would let its line fill up
const BREAKS = /([/@]|\.(?=[a-z]))/g
const address = (t) => (/\s/.test(t) ? t : t.split(BREAKS).map((x, i) => (i % 2 ? <Fragment key={i}>{x}<wbr /></Fragment> : x)))

const Runs = ({ runs, links }) =>
  runs.map((r, i) => {
    const cls = [r.b || r.c ? s.bold : '', r.c ? s.small : '', r.when ? s.when : ''].filter(Boolean).join(' ') || undefined
    if (r.href) return <a key={i} href={r.href} className={cls} tabIndex={links ? undefined : -1}>{address(r.t)}</a>
    return cls ? <span key={i} className={cls}>{r.t}</span> : <Fragment key={i}>{r.t}</Fragment>
  })

// One band in one column. In the column that is read aloud (`real`) these are headings and paragraphs with red marks,
// in the others plain spans of exactly the same width.
function Band({ band, turn, real, links, fill }) {
  const Section = real ? 'h2' : 'span'
  const Entry = real ? 'h3' : 'span'
  const Text = real ? 'p' : 'span'
  const n = band.items.length - (band.last || 0) // what comes last stays last
  const items = band.items.map((x, i) => (i < n ? band.items[(i + turn) % n] : x))
  return (
    <>
      {band.label && <><Section className={s.section}>{band.label}</Section>{' '}</>}
      {band.head.length > 0 && (
        <>
          <i className={s.mark} aria-hidden="true" />
          <Entry className={s.run}><Runs runs={band.head} links={links} /></Entry>{' '}
        </>
      )}
      {items.map((runs, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <Text className={s.run}><Runs runs={runs} links={links} /></Text>
        </Fragment>
      ))}
      {fill && <span className={s.fill} aria-hidden="true">{fill}</span>}
    </>
  )
}

const turnOf = (col, home) => (((col - home) % TURNS) + TURNS) % TURNS

function Columns({ model, plan, real, links }) {
  const em = plan.colW / BASE
  return Array.from({ length: plan.cols }, (_, col) => (
    <div key={col} className={s.col} style={{ width: plan.colW }} data-real={col === real ? '' : undefined} aria-hidden={col === real ? undefined : true}>
      {model.bands.map((band) => (
        <div key={band.id} className={s.band} style={{ '--rows': plan.share[band.id] }}>
          <Band band={band} turn={turnOf(col, plan.home)} real={col === real} links={links && col === real} fill={repeats(band, model.name, plan.share[band.id], em)} />
        </div>
      ))}
    </div>
  ))
}

// The whole sheet of type at its layout size. Two layers of the same live text lie exactly on top of each other: the
// pale one is the document, the heavy one is for the eye only and shows through the outline of the figure.
//   lead: line height in em     gap: em between columns     real: the column that is the document
export default memo(function Microtext({ model, plan, clip, lead = LEAD, gap = GAP, real = plan.home, links = false }) {
  const size = { width: plan.colW * plan.cols + (plan.cols - 1) * gap * BASE, height: plan.rows * lead * BASE }
  const layer = { ...size, '--lead': lead, columnGap: gap * BASE }
  return (
    <div className={s.text} style={size} dir={model.rtl ? 'rtl' : 'ltr'}>
      <div className={s.pale} style={layer}>
        <Columns model={model} plan={plan} real={real} links={links} />
      </div>
      <div className={s.heavy} style={{ ...layer, clipPath: `url(#${clip})` }} aria-hidden="true">
        <Columns model={model} plan={plan} real={real} links={false} />
      </div>
    </div>
  )
})

// The text without its repeats, once for each order its statements come in: only ever measured, never seen.
export const Probe = memo(function Probe({ model, innerRef }) {
  return (
    <div className={s.probe} ref={innerRef} aria-hidden="true" dir={model.rtl ? 'rtl' : 'ltr'} hidden>
      {Array.from({ length: TURNS }, (_, turn) => (
        <div key={turn} className={s.probeCol}>
          {model.bands.map((band) => (
            <div key={band.id}><Band band={band} turn={turn} real={turn === 0} /></div>
          ))}
        </div>
      ))}
    </div>
  )
})
