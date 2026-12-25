import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Libre_Franklin, Source_Code_Pro } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { Frame } from './Frame'
import { model } from './model'
import s from './diff-view.module.css'

const code = Source_Code_Pro({ subsets: ['latin', 'latin-ext', 'cyrillic', 'greek'], weight: ['400', '700'], variable: '--font-code' })
const sans = Libre_Franklin({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: 'variable', variable: '--font-sans' })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { ground: '--ground', ink: '--ink', removed: '--del', removedTint: '--del-tint', added: '--add', addedTint: '--add-tint' }

// With scripts off nothing can be dragged, so both sides stand open, before above after.
const STACKED = `
.${s.frame}{display:block!important;min-height:0!important;animation:none!important;--on:1!important;--axis:var(--edge)}
.${s.sheet}{display:block!important;clip-path:none!important;padding-block:20px!important}
.${s.side}{display:block!important}
.${s.large},.${s.rule},.${s.handle},.${s.switch},.${s.all},.${s.hint}{display:none!important}
`

function Count({ removed, added }) {
  return (
    <p className={s.count}>
      {/* the page's own words are English, also on a page that runs from right to left */}
      <bdi dir="ltr">
        {removed > 0 && <span className={s.minus}>{removed} removed</span>}
        {removed > 0 && added > 0 && ', '}
        {added > 0 && <span className={s.plus}>{added} added</span>}
      </bdi>
    </p>
  )
}

function Head({ block, as: H = 'h3', action }) {
  return (
    <div className={s.blockHead}>
      <div>
        <H className={s.title} dir="auto">
          {block.title}
        </H>
        {block.note && (
          <p className={s.note} dir="auto">
            {block.note}
          </p>
        )}
      </div>
      <div>
        {block.when && (
          <p className={s.when}>
            <bdi dir="ltr">{block.when}</bdi>
          </p>
        )}
        <Count {...block} />
        {action}
      </div>
    </div>
  )
}

const See = ({ block }) =>
  block.url && (
    <p className={s.see}>
      <a href={block.url}>{plainUrl(block.url)}</a>
    </p>
  )

export default function DiffView({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const root = useRef(null)
  const [stops, setStops] = useState({})
  const [narrow, setNarrow] = useState(false)
  const [intro, setIntro] = useState(true)

  const onStop = useCallback((id, to) => setStops((all) => ({ ...all, [id]: to })), [])
  const endIntro = useCallback(() => setIntro(false), [])
  const setAll = (to) => {
    setIntro(false)
    setStops(Object.fromEntries(m.ids.map((id) => [id, to])))
  }

  useEffect(() => {
    const q = window.matchMedia('(max-width: 699px)')
    const read = () => setNarrow(q.matches)
    read()
    q.addEventListener('change', read)
    return () => q.removeEventListener('change', read)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const style = {}
  for (const [k, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) style[name] = settings.colors[k]

  const at = (id) => {
    const stop = stops[id] || 'both'
    return narrow && stop === 'both' ? 'after' : stop
  }
  const everywhere = m.ids.every((id) => at(id) === at(m.ids[0])) ? at(m.ids[0]) : ''
  const frame = (b) => (
    <Frame
      block={b}
      stop={stops[b.id] || 'both'}
      onStop={onStop}
      narrow={narrow}
      rtl={m.rtl}
      intro={b.id === 'about' && intro}
      onIntroEnd={b.id === 'about' ? endIntro : undefined}
    />
  )
  const contact = m.groups.some((g) => g.key === 'contact')

  return (
    <div ref={root} className={`${s.root} ${code.variable} ${sans.variable}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: STACKED }} />
      </noscript>

      <header className={s.bar}>
        <Count removed={m.removed} added={m.added} />
        <div className={s.barEnd}>
          <div className={s.all} role="group" aria-label="Set every divider">
            {[
              ['before', 'Before'],
              ['both', 'Both'],
              ['after', 'After'],
            ].map(([to, label]) => (
              <button key={to} type="button" data-to={to} aria-pressed={everywhere === to} onClick={() => setAll(to)}>
                {label}
              </button>
            ))}
          </div>
          {contact && (
            <a className={s.jump} href="#contact">
              Contact
            </a>
          )}
        </div>
      </header>

      <main>
        <section aria-label="About">
          {frame(m.about)}
          <div className={s.hint}>
            <p>
              <bdi dir="ltr">Pull a line to the {m.rtl ? 'left' : 'right'} edge to see only what was there before.</bdi>
            </p>
            <p>
              <bdi dir="ltr">Pull it to the {m.rtl ? 'right' : 'left'} edge to see only what is there now, and the result.</bdi>
            </p>
            <p>
              <bdi dir="ltr">Swipe a block, or use its switch, to see it before and after.</bdi>
            </p>
          </div>
        </section>

        {m.groups.map((g) =>
          g.single ? (
            <section key={g.key} id={g.key === 'contact' ? 'contact' : undefined} className={s.block}>
              <Head block={g.blocks[0]} as="h2" />
              {frame(g.blocks[0])}
            </section>
          ) : (
            <section key={g.key} className={s.group}>
              <h2 className={s.groupTitle}>{g.title}</h2>
              {g.blocks.map((b) =>
                b.folded ? (
                  <details key={b.id} className={s.folded}>
                    <summary>
                      <Head
                        block={b}
                        action={
                          <span className={s.toggle}>
                            <span>Show</span>
                            <span>Hide</span>
                          </span>
                        }
                      />
                    </summary>
                    {frame(b)}
                    <See block={b} />
                  </details>
                ) : (
                  <article key={b.id} className={s.block}>
                    <Head block={b} />
                    {frame(b)}
                    <See block={b} />
                  </article>
                )
              )}
            </section>
          )
        )}
      </main>
    </div>
  )
}
