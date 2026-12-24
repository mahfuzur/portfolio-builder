import { useEffect, useMemo, useRef } from 'react'
import { Alegreya_Sans, Bodoni_Moda, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Hebrew, Noto_Serif_SC } from 'next/font/google'
import css from './dream.module.css'
import { startDream } from './engine'
import { model } from './model'
import { Dir, Echo } from './parts'
import { Defs } from './things/Defs'
import { gap } from './scenes/Gap'
import { ladder } from './scenes/Ladder'
import { doors } from './scenes/Doors'
import { stairs } from './scenes/Stairs'
import { flower } from './scenes/Flower'
import { windows } from './scenes/Windows'
import { night } from './scenes/Night'

const display = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--display', adjustFontFallback: false })
const text = Alegreya_Sans({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--text', adjustFontFallback: false })
// names and texts in other scripts; fetched only when the page has such letters
const serif = Noto_Serif({ subsets: ['latin'], preload: false, variable: '--noto-serif', adjustFontFallback: false })
const hebrew = Noto_Serif_Hebrew({ subsets: ['hebrew'], preload: false, variable: '--noto-hebrew', adjustFontFallback: false })
const arabic = Noto_Naskh_Arabic({ subsets: ['arabic'], preload: false, variable: '--noto-arabic', adjustFontFallback: false })
const chinese = Noto_Serif_SC({ weight: '500', preload: false, variable: '--noto-cjk', adjustFontFallback: false })
const FONTS = [display, text, serif, hebrew, arabic, chinese].map((f) => f.variable).join(' ')

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

// The light travels one way, noon to night, whichever scenes a résumé fills.
const build = (m) =>
  [
    [gap(m), ''],
    m.about && [ladder(m), 'About'],
    m.doors && [doors(m), 'Path'],
    m.skills && [stairs(m), m.skills.groups.length ? 'Skills' : 'How'],
    m.outside && [flower(m), 'Outside'],
    m.windows && [windows(m), 'Work'],
    m.contact && [night(m), 'Contact'],
  ].filter(Boolean)

export default function DreamDoors({ resume, settings }) {
  const root = useRef(null)
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const list = useMemo(() => build(m), [m])
  const scenes = useMemo(() => list.map(([def]) => def), [list])
  useEffect(() => startDream(root.current, scenes, { rtl: m.rtl }), [scenes, m])
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1a1b46'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const dir = m.rtl ? -1 : 1
  const accent = settings?.colors?.accent
  const style = { '--dir': dir, ...(HEX.test(accent || '') && { '--red': accent }) }

  return (
    <Dir.Provider value={dir}>
      <div ref={root} className={`${css.root} ${FONTS}`} data-tone="ink" data-rtl={m.rtl || undefined} style={style}>
        <div data-unit="" className={css.unit} aria-hidden="true" />
        <Defs />
        <header className={css.bar}>
          <a className={css.home} href="#hello" data-go="0">
            <span dir="auto">{m.name}</span>
          </a>
          {scenes.length > 1 && (
            <nav aria-label="Sections" className={css.nav}>
              {list.map(([def, label], i) =>
                label ? (
                  <a key={def.id} href={`#${def.id}`} data-go={i}>
                    {label}
                  </a>
                ) : null
              )}
            </nav>
          )}
        </header>
        <main data-track="" className={css.track}>
          <div data-stage="" className={css.stage}>
            {scenes.map((def, i) => {
              const { id, View, Frame, stops, rows, rowH, wrap, step, pairStep } = def
              return (
                <section
                  key={id}
                  id={id}
                  data-scene=""
                  data-stops={stops}
                  data-rows={rows > 1 ? rows : undefined}
                  style={{ zIndex: i * 2 + 1, '--stops': stops, '--rows': rows, '--row-h': rowH, '--wrap': wrap, '--step': step, '--pairs': pairStep && Math.ceil(stops / 2), '--pair-step': pairStep }}
                  aria-labelledby={`${id}-title`}
                  className={css.scene}
                >
                  <div data-cam="" className={css.cam}>
                    <Echo.Provider value={Frame && i < scenes.length - 1 ? <Frame peek={scenes[i + 1].peek} /> : null}>
                      <View m={m} last={i === scenes.length - 1} />
                    </Echo.Provider>
                  </div>
                </section>
              )
            })}
            {/* each frame hangs above the scene that is seen through it */}
            {scenes.map(({ id, Frame }, i) =>
              Frame && i < scenes.length - 1 ? (
                <div key={id} data-frame={i} aria-hidden="true" className={css.frame} style={{ zIndex: i * 2 + 4 }}>
                  <Frame peek={scenes[i + 1].peek} />
                </div>
              ) : null
            )}
            <div className={css.grain} aria-hidden="true" />
          </div>
        </main>
      </div>
    </Dir.Provider>
  )
}
