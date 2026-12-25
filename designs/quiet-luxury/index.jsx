import { useEffect, useMemo, useRef, useState } from 'react'
import { Amiri, Bodoni_Moda, Frank_Ruhl_Libre, Hanken_Grotesk, Noto_Serif_Display } from 'next/font/google'
import { model, readSettings } from './model'
import { Ground, Plate } from './plates'
import { useBackdrop, useLens } from './lens'
import s from './quiet.module.css'

const bodoni = Bodoni_Moda({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], variable: '--ql-bodoni', adjustFontFallback: false })
const hanken = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--ql-hanken', adjustFontFallback: false })
// high-contrast display serifs for the scripts Bodoni Moda does not have; fetched only when a page needs them
const noto = Noto_Serif_Display({ subsets: ['cyrillic', 'greek', 'vietnamese'], weight: '400', variable: '--ql-noto', preload: false, adjustFontFallback: false })
const amiri = Amiri({ subsets: ['arabic'], weight: '400', variable: '--ql-amiri', preload: false, adjustFontFallback: false })
const frank = Frank_Ruhl_Libre({ subsets: ['hebrew'], weight: '400', variable: '--ql-frank', preload: false, adjustFontFallback: false })

const roman = (n) => {
  let out = ''
  for (const [v, r] of [[50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) [out, n] = [out + r, n - v]
  return out
}

function Label({ list }) {
  if (!list?.length) return null
  return (
    <p className={s.label}>
      {list.map((t, i) => (
        <bdi key={i}>{t}</bdi>
      ))}
    </p>
  )
}

// The small text of a scene: up to four short lines, and a word that opens the rest in place.
function Small({ scene, words }) {
  const [open, setOpen] = useState(false)
  const { parts, url, urlName } = scene
  const more = parts.some((p) => p.rest || p.tail)
  if (!parts.length && !url) return null
  return (
    <div className={s.small} data-open={open || undefined}>
      {parts.map((p, i) => (
        <p key={i} className={p.rest ? s.rest : undefined} dir="auto">
          {p.name && <strong className={s.inset}>{p.name}</strong>}
          {p.text}
          {p.tail && !open && !/[.!?。！？]$/.test(p.text) && <span className={s.more}>…</span>}
          {p.tail && <span className={s.rest}> {p.tail}</span>}
        </p>
      ))}
      {(more || url) && (
        <p className={s.words}>
          {url && (
            <a href={url} className={s.word} aria-label={`${words.visit}: ${urlName}`}>
              {words.visit}
            </a>
          )}
          {more && (
            <button type="button" className={`${s.word} ${s.more}`} aria-expanded={open} aria-label={`${open ? words.less : words.more}: ${scene.nav}`} onClick={() => setOpen(!open)}>
              {open ? words.less : words.more}
            </button>
          )}
        </p>
      )}
    </div>
  )
}

const Linked = ({ url, children }) => (url ? <a href={url} className={s.word}>{children}</a> : children)

function Body({ scene, words }) {
  if (scene.kind === 'also')
    return (
      <div className={s.lists} data-lists={scene.lists.length}>
        {scene.lists.map((l) => (
          <div key={l.name}>
            <h3 className={s.inset}>{l.name}</h3>
            <ul>
              {l.items.map((x, i) => (
                <li key={i}>
                  <span>
                    <Linked url={x.url}>{x.text}</Linked>
                  </span>
                  {x.when && <span className={s.when}>{x.when}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  if (scene.kind === 'skills')
    return (
      <dl className={s.rows}>
        {scene.rows.map((r, i) => (
          <div key={i}>
            <dt>{r.name}</dt>
            {r.words.length > 0 && (
              <dd>
                {r.words.map((w, n) => (
                  <bdi key={n}>{w}</bdi>
                ))}
              </dd>
            )}
          </div>
        ))}
      </dl>
    )
  if (scene.kind === 'education')
    return (
      <ul className={s.schools}>
        {scene.schools.map((e, i) => (
          <li key={i}>
            <h3 dir="auto">{e.title}</h3>
            {(e.school || e.when) && (
              <p>
                {e.school ? <Linked url={e.url}>{e.school}</Linked> : null}
                {e.when && <span className={s.when}>{e.when}</span>}
              </p>
            )}
          </li>
        ))}
      </ul>
    )
  if (scene.kind === 'contact')
    return scene.links.length ? (
      <ul className={s.links}>
        {scene.links.map((l, i) => (
          <li key={i}>
            <a href={l.url} className={s.word} title={l.note || undefined}>
              {l.text}
            </a>
          </li>
        ))}
      </ul>
    ) : null
  return <Small scene={scene} words={words} />
}

function Scene({ scene, first, depth, colors, words }) {
  const Title = first ? 'h1' : 'h2'
  const vars = { zIndex: depth } // each scene lies above the one after it
  for (const [k, v] of Object.entries(scene.size)) {
    vars[`--${k}`] = v.size
    vars[`--${k}-lines`] = v.lines
  }
  if (scene.plate) {
    // plates never sit in quite the same place twice
    vars['--px'] = ((scene.seed % 7) - 3) * 0.9
    vars['--py'] = ((Math.floor(scene.seed / 7) % 5) - 2) * 1.1
  }
  return (
    <section id={scene.id} className={s.scene} data-scene={scene.kind} data-first={first || undefined} aria-label={scene.kind === 'contact' ? words.contact : undefined} style={vars}>
      <div className={s.stage} data-stage>
        {scene.plate && (
          <div className={s.layer} data-layer>
            <Plate kind={scene.plate} seed={scene.seed} id={scene.id} colors={colors} className={s.plate} />
          </div>
        )}
        {scene.kind === 'contact' && (
          <div className={s.disc} data-layer>
            <Ground id={scene.id} colors={colors} />
          </div>
        )}
        <div className={s.text} data-text>
          <div className={s.inner} data-inner>
            <div className={s.head} data-head>
              <Label list={scene.label} />
              <Title className={s.title} tabIndex={-1} dir="auto" data-tall={/[\u0600-\u08ff]/.test(scene.title) || undefined}>
                {scene.title}
              </Title>
            </div>
            <Body scene={scene} words={words} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default function QuietLuxury({ resume, settings }) {
  const set = useMemo(() => readSettings(settings), [settings])
  const { scenes, dir } = useMemo(() => model(resume, set), [resume, set])
  const { colors, words } = set
  const root = useRef(null)
  const strip = useRef(null)
  const { mode, current, ground, go } = useLens(root, scenes)
  useBackdrop(ground ? colors.shadow : colors.field)

  // where the numerals do not all fit, the strip keeps the present one in the middle
  useEffect(() => {
    const el = strip.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const li = el.children[current]
    const a = li.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    el.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: mode === 'still' ? 'auto' : 'smooth' })
  }, [current, mode])

  const jump = (e, i) => {
    if (!mode || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    go(i)
    // the keyboard goes along, so Tab carries on inside the scene
    if (e.detail === 0) root.current.querySelectorAll('[data-scene]')[i].querySelector('h1, h2').focus({ preventScroll: true })
  }

  const style = {}
  for (const [k, v] of Object.entries(colors)) style[`--${k}`] = v

  return (
    <div ref={root} className={`${s.root} ${bodoni.variable} ${hanken.variable} ${noto.variable} ${amiri.variable} ${frank.variable}`} style={style} dir={dir} data-mode={mode || 'plain'} data-ground={ground || undefined}>
      <noscript>
        <style>{`.${s.rest}{display:inline!important}p.${s.rest}{display:block!important}.${s.more}{display:none!important}`}</style>
      </noscript>
      <div className={s.probe} data-probe aria-hidden="true" />
      <main className={s.main}>
        {scenes.map((scene, i) => (
          <Scene key={scene.id} scene={scene} first={i === 0} depth={scenes.length - i} colors={colors} words={words} />
        ))}
      </main>
      <nav className={s.foot} aria-label={words.scenes} hidden={scenes.length < 2}>
        <div className={s.rule}>
          <div data-line />
        </div>
        <ol ref={strip}>
          {scenes.map((scene, i) => (
            <li key={scene.id}>
              <a href={`#${scene.id}`} aria-current={i === current ? 'true' : undefined} onClick={(e) => jump(e, i)}>
                <span className={s.num}>{roman(i + 1)}</span>
                <span className={s.tip}>{scene.nav}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  )
}
