// What one station says. `faint` is the same text half caught: it keeps its exact place on the cloth,
// and each letter waits as a dot until the signal is strong enough for it.
import { memo } from 'react'
import s from './radio.module.css'

// scripts whose letters join or stack are cut into words instead of letters
const JOINED = /[\u0590-\u109f\u1780-\u17ff]/
// a steady number between 0 and 1 for each letter: words come through unevenly, and letters within them
const roll = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

function Faint({ text, seed }) {
  let n = seed * 997
  return text.split(/(\s+)/).map((word, w) => {
    if (!word.trim()) return word
    const base = roll(seed * 31 + w)
    const parts = JOINED.test(word) ? [word] : word.match(/\P{M}\p{M}*/gu) || [word]
    return parts.map((c, i) => (
      <i key={`${w}-${i}`} data-t={(0.35 * base + 0.65 * roll(++n)).toFixed(3)}>
        {c}
      </i>
    ))
  })
}

export default memo(function Story({ st, page = [], faint, Head = 'h2', id }) {
  let seed = 0
  const T = (text) => (faint ? <Faint text={text} seed={++seed} /> : text)
  const Url = ({ href, children }) => (href && !faint ? <a href={href}>{children}</a> : <span className={href ? s.url : undefined}>{children}</span>)
  const sub = [st.sub, st.years].filter(Boolean)
  const links = page.filter((b) => b.kind === 'link')
  return (
    <article className={s.story} data-bare={page.length ? undefined : ''}>
      {st.kicker !== st.title && <p className={s.kicker}>{st.kicker}</p>}
      <Head id={id} dir="auto" className={st.title.length > 60 ? `${s.title} ${s.longTitle}` : s.title}>
        {T(st.title)}
      </Head>
      {sub.length > 0 && (
        <p className={s.sub} dir="auto">
          {st.sub && Url({ href: st.subUrl, children: T(st.sub) })}
          {st.years && <span className={s.years}>{T(st.years)}</span>}
        </p>
      )}
      {page.map((b, i) =>
        b.kind === 'link' ? null : (
          <p key={i} dir="auto" className={b.kind === 'li' && !b.more ? s.point : undefined}>
            {T(b.text)}
          </p>
        ),
      )}
      {links.length > 0 && (
        <ul className={s.links}>
          {links.map((b, i) => (
            <li key={i}>
              {b.label && <span className={s.what}>{T(b.label)}</span>}
              {Url({ href: b.href, children: T(b.text) })}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
})
