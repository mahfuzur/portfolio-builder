import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import { Bullet, Hand, Star } from './Dingbats'
import { fill, shorten } from './model'
import Ring from './Ring'
import s from './classified.module.css'

// Text with the searched word underlined wherever it stands.
function Found({ text, q }) {
  if (!q || !text) return text
  const low = text.toLowerCase()
  // a few letters change length in lower case; then there is no safe place to put the line
  if (low.length !== text.length || !low.includes(q)) return text
  const out = []
  let at = 0
  for (let i = low.indexOf(q); i >= 0; i = low.indexOf(q, at)) {
    out.push(text.slice(at, i), <mark key={i}>{text.slice(i, i + q.length)}</mark>)
    at = i + q.length
  }
  return [...out, text.slice(at)].map((x, i) => <Fragment key={i}>{x}</Fragment>)
}

// One notice. `mode` is "plain" (printed long, for a page without scripts), "measure" or "live".
export default function Ad({ ad, mode, cut, open, ringed, dim, current, q, words, describedBy, onOpen, onRing, onKey }) {
  const live = mode === 'live'
  const long = mode === 'plain' || open > 0
  const all = mode === 'plain' || open > 1
  const [opener, facts, text] = long ? [ad.open, ad.long.facts, ad.long.body] : shorten(ad, cut)
  const more = live && (ad.more || cut != null)
  const items = ad.items && (long ? ad.items : ad.items.slice(0, ad.shown))
  const tab = (primary) => (live ? (primary && current ? 0 : -1) : undefined)

  const number = `${words.box} ${ad.id}`
  const box = ad.url ? (
    <a className={`${s.box} ${s.link}`} href={ad.url} data-ctl="link" tabIndex={tab(false)} aria-label={`${number}: ${plainUrl(ad.url)}`}>
      <Hand className={s.hand} />
      <Found text={number} q={q} />
    </a>
  ) : (
    <span className={s.box}>
      <Found text={number} q={q} />
    </span>
  )

  const onCopy = (e) => {
    if (!more || e.target.closest('a, [data-ctl="rest"]')) return
    if (!window.getSelection()?.isCollapsed) return // the reader is selecting text
    onOpen(ad, open ? 0 : 1)
  }

  return (
    <li
      className={[s.ad, dim && s.dim, ringed && s.ringed, more && s.opens].filter(Boolean).join(' ')}
      data-ad={ad.id}
      onKeyDown={live ? (e) => onKey(e, ad) : undefined}
    >
      <div className={s.slot}>
        <div className={s.copy} dir={ad.dir} onClick={live ? onCopy : undefined} data-copy="">
          <h3 className={s.opener}>
            {ad.star && <Star className={s.star} />}
            {more ? (
              // a span, because a real button cannot run on into the text after it
              <span role="button" tabIndex={tab(true)} data-ctl="open" aria-expanded={open > 0} aria-describedby={describedBy}>
                <Found text={opener} q={q} />
              </span>
            ) : (
              <span>
                <Found text={opener} q={q} />
              </span>
            )}
          </h3>{' '}
          {items && items.length > 0 ? (
            <ul className={s.items}>
              {items.map((k, i) => (
                <li key={i}>
                  <Bullet className={s.bullet} />
                  <Found text={k} q={q} />
                  {i === items.length - 1 && (
                    <>
                      {!long && ad.items.length > items.length && <> {fill(words.others, { n: ad.items.length - items.length })}…</>} {box}
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <>
              {facts && (
                <>
                  <span data-facts="">
                    <Found text={facts} q={q} />
                  </span>{' '}
                </>
              )}
              {text && (
                <>
                  <span data-text="">
                    <Found text={text} q={q} />
                  </span>{' '}
                </>
              )}
              {long && ad.long.rest && (
                <>
                  {all ? (
                    <Found text={ad.long.rest} q={q} />
                  ) : (
                    <span className={s.rest} role="button" tabIndex={-1} data-ctl="rest" onClick={() => onOpen(ad, 2)}>
                      {fill(words.more, { n: ad.long.left })}
                    </span>
                  )}{' '}
                </>
              )}
              {box}
            </>
          )}
        </div>
      </div>
      {live && (
        <button
          type="button"
          className={s.margin}
          data-ctl="ring"
          tabIndex={tab(!more)}
          aria-pressed={ringed}
          aria-label={fill(words.ring, { ad: `${ad.title}${ad.of && `, ${ad.of}`}, ${number}` })}
          aria-describedby={more ? undefined : describedBy}
          onClick={() => onRing(ad)}
        />
      )}
      {live && ringed && <Ring seed={ad.id} className={s.ring} />}
    </li>
  )
}
