import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import { direction } from './wire'
import { fill } from './words'
import s from './wire.module.css'

const ROW = '='.repeat(72)
// a row of characters struck across the measure: a mark, not words
export const Row = ({ char = '=' }) => (
  <p className={s.row} aria-hidden="true" data-quick>
    {char === '=' ? ROW : char.repeat(72)}
  </p>
)

function Para({ p, dateline, w }) {
  const text = p.bits.join(p.by)
  return (
    <p dir={direction([p.lead, text || dateline].join(' '))} className={p.by === ' / ' && !p.lead ? s.filed : undefined}>
      {dateline && <b>{dateline} — </b>}
      {p.rank && <b className={s.word}>{w[p.rank]} </b>}
      {p.intro && <b>{p.intro} </b>}
      {p.lead && (p.href ? <a href={p.href} className={s.lead}>{p.lead}</a> : <b>{p.lead}</b>)}
      {p.lead && ' '}
      {p.quote && text ? `“${text}”` : text}
    </p>
  )
}

const nth = (w, i) => (i < 4 ? w[`add${i}`] : fill(w.addN, { n: i }))

export default function Dispatch({ d, w, latest, printing, foldable, open, onToggle, onPrint }) {
  const heading = `${d.id}-slug`
  const folded = foldable && !open
  const slug = <span data-slug="">{d.slug}</span>
  const last = d.takes.length - 1
  const shown = d.takes.length ? d.takes : [[]]

  const take = (paras, i) => (
    <>
      {paras.map((p, n) => (
        <Para key={n} p={p} dateline={!i && !n ? d.dateline : ''} w={w} />
      ))}
      {!paras.length && d.dateline && (
        <p dir={direction(d.dateline)}>
          <b>{d.dateline}</b>
        </p>
      )}
      {i >= last && d.link && (
        <p className={s.see}>
          <a href={d.link}>{plainUrl(d.link)}</a>
        </p>
      )}
      <p className={s.end} aria-hidden="true">
        {i < last ? w.more : w.end}
      </p>
    </>
  )

  return (
    <article id={d.id} className={`${s.dispatch} ${s[d.rank]} ${d.age === 1 ? s.old : ''} ${folded ? s.folded : ''}`} style={{ '--age': `${Math.round(d.age * 100)}%` }} aria-labelledby={heading} tabIndex={latest ? -1 : undefined} onClick={latest ? onPrint : undefined}>
      {printing && (
        <button
          type="button"
          className={s.rest}
          onClick={(e) => {
            e.currentTarget.closest('article').focus({ preventScroll: true })
            onPrint()
          }}
        >
          {w.printRest}
        </button>
      )}
      <div className={s.take} data-latest={latest ? '' : undefined}>
        {d.rank === 'flash' && (
          <>
            <Row />
            <p className={s.alarm}>
              <strong>{w.flash}</strong>
              <span aria-hidden="true"> {w.flash}</span>
              <span aria-hidden="true"> {w.flash}</span>
            </p>
            <Row />
          </>
        )}
        <p className={s.meta}>
          <span className={s.rank}>{d.rank === 'flash' ? w.flashNote : w[d.rank]}</span>
          <span className={s.code}>
            {d.kind} <span className={s.no}>Nr {d.no}</span>
          </span>
        </p>
        <h2 id={heading} className={s.slug} dir={direction(d.slug)}>
          {foldable ? (
            <button type="button" aria-expanded={open} onClick={() => onToggle(d.id)}>
              {slug}
              <span className={s.fold} aria-hidden="true">
                {open ? '−' : '+'}
              </span>
            </button>
          ) : (
            slug
          )}
        </h2>
        {foldable && (
          <p className={s.short} dir={direction(d.dateline)}>
            {d.dateline}
          </p>
        )}
        <div className={s.copy}>{take(shown[0], 0)}</div>
      </div>
      {latest && (
        <div className={s.carriage} data-carriage="" aria-hidden="true">
          <svg viewBox="0 0 76 24" width="76" height="24">
            <path d="M4 6h26l8-6 8 6h26l4 5v11H0V11z" fill="var(--steel)" />
            <path d="M0 14h76v3H0z" fill="var(--bulletin)" />
            <path d="M31 6l7-5 7 5v5H31z" fill="var(--machine)" />
          </svg>
        </div>
      )}
      {shown.slice(1).map((paras, i) => (
        <Fragment key={i}>
          <div className={`${s.copy} ${s.add}`}>
            <h3>
              {nth(w, i + 1)} <span>{d.slug}</span>
            </h3>
            {take(paras, i + 1)}
          </div>
        </Fragment>
      ))}
    </article>
  )
}
