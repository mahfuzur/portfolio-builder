// The words on the wall. These are ordinary headings, paragraphs, lists and links; the paint and paper are laid round them.
import { useEffect, useRef } from 'react'
import { sheet } from './draw'
import { EDGE, paintBit, paintPoster, paintSticker } from './paper'
import s from './wall.module.css'

// a sheet of paper drawn behind the words
export function Skin({ paint, box, colors }) {
  const ref = useRef(null)
  const { w, h } = box
  useEffect(() => {
    const at = sheet(w + EDGE * 2, h + EDGE * 2, Math.min(2, window.devicePixelRatio || 1))
    if (!at || !ref.current) return
    paint(at, colors, w, h)
    ref.current.replaceChildren(at.c)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, colors])
  return <span ref={ref} className={s.skin} aria-hidden="true" style={{ inset: -EDGE }} />
}

function Body({ item: i, open, head: Head }) {
  const quiet = open ? undefined : -1
  return (
    <>
      {i.when && <p className={s.when} dir="ltr">{i.when}</p>}
      <Head dir="auto">{i.url && !i.link ? <a href={i.url} tabIndex={quiet} draggable={false}>{i.title || i.say}</a> : i.title || i.say}</Head>
      {i.sub && <p className={s.sub} dir="auto">{i.sub}</p>}
      {i.rows && (
        <ul className={s.rows}>
          {i.rows.map((r, n) => (
            <li key={n} dir="auto">
              {r.title}
              {r.when && (
                <>
                  , <span dir="ltr">{r.when}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {i.text?.map((t, n) => (
        <p key={n} dir="auto">{t}</p>
      ))}
      {i.points?.length > 0 && (
        <ul className={s.points}>
          {i.points.map((t, n) => (
            <li key={n} dir="auto">
              <i aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      )}
      {i.words?.length > 0 && <p className={s.words} dir="auto">{i.words.join(', ')}</p>}
      {i.link && (
        <p className={s.go}>
          <a href={i.url} tabIndex={quiet} draggable={false}>{i.link}</a>
        </p>
      )}
    </>
  )
}

export function Stencil({ item, down, live, head = 'h3', onSpray, onFocus }) {
  // a card with little to say says it larger
  const brief = item.look === 'square' && [item.title, item.link, ...item.text, ...item.points, ...item.words].join('').length < 90
  return (
    <article className={s.stencil} data-look={item.look} data-brief={brief || undefined} data-down={down || undefined} tabIndex={-1} aria-label={item.say}>
      {live && !down && (
        <button type="button" className={s.press} onClick={(e) => e.detail === 0 && onSpray(item.id)} onFocus={onFocus} aria-label={`Spray the stencil: ${item.say}`} />
      )}
      <div className={s.cut} data-words="">
        <Body item={item} open={down || !live} head={head} />
      </div>
      {live && <div className={s.host} data-host="" aria-hidden="true" />}
    </article>
  )
}

export function Poster({ item, box, colors, live, head: Head = 'h3', onFocus }) {
  const art = item.big ? 132 : 88
  return (
    <article className={s.poster} data-big={item.big || undefined} style={{ '--art': `${art}px` }} onFocus={onFocus}>
      {box && <Skin box={box} colors={colors} paint={(at, c, w, h) => paintPoster(at, { w, h, seed: item.id, look: item.look, art }, c)} />}
      <div>
        {item.title && <Head>{item.title}</Head>}
        {item.name && <p className={s.lead} dir="auto">{item.name}</p>}
        {item.text.map((t, n) => (
          <p key={n} dir="auto">{t}</p>
        ))}
        {item.url && (
          <p className={s.go}>
            <a href={item.url} draggable={false}>{item.link}</a>
          </p>
        )}
      </div>
      {live && <div className={s.host} data-host="" aria-hidden="true" />}
    </article>
  )
}

export function Tags({ item }) {
  return (
    <div className={s.tags} data-tone={item.tone}>
      {item.name && <h3 dir="auto">{item.name}</h3>}
      <ul>
        {item.tags.map((t, n) => (
          <li key={n} dir="auto" style={{ '--turn': `${((n * 47 + item.tone * 13) % 9) - 4}deg` }}>
            {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Sticker({ item, box, colors, live, onFocus }) {
  return (
    <a href={item.href} className={s.sticker} data-shape={item.shape} draggable={false} onFocus={onFocus}>
      {box && <Skin box={box} colors={colors} paint={(at, c, w, h) => paintSticker(at, { w, h, shape: item.shape, seed: item.id }, c)} />}
      <b dir="auto">{item.name}</b>
      <span dir="auto">{item.text}</span>
      {live && <span className={s.host} data-host="" aria-hidden="true" />}
    </a>
  )
}

export function Bit({ bit, colors }) {
  return (
    <div className={s.bit} aria-hidden="true" style={{ left: bit.x, top: bit.y, width: bit.w, height: bit.h, transform: `rotate(${bit.turn}deg)${bit.flip ? ' scaleX(-1)' : ''}` }}>
      <Skin box={{ w: bit.w - EDGE * 2, h: bit.h - EDGE * 2 }} colors={colors} paint={(at, c) => paintBit(at, { w: bit.w, h: bit.h, kind: bit.kind, seed: `${bit.x}${bit.kind}` }, c)} />
    </div>
  )
}
