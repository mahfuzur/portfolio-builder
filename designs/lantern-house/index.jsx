import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LampContext, createLamp, useLampFrame } from './lamp'
import { Flame, Moth, Note, Title } from './bits'
import { Defs, FirstRoom, Fireside, Hall, Hills, Porch } from './drawings'
import { build } from './model'
import { fonts } from './fonts'
import Attic from './Attic'
import Fog from './Fog'
import House from './House'
import Study from './Study'
import css from './lantern.module.css'

const HEX = /^#[0-9a-f]{6}$/i
const EMBER = '#e8954a'

// A window for each room, down the side of the page. The one you are in is lit,
// and their names come up when the light passes.
function Windows({ rooms }) {
  const ref = useRef(null)
  useLampFrame(ref, (s, r) => {
    const near = s.x > r.left - 36 && s.y > r.top - 40 && s.y < r.bottom + 40
    if (String(near) !== ref.current.dataset.near) ref.current.dataset.near = near
  })
  return (
    <nav ref={ref} className={css.windows} aria-label="Rooms" data-near="false" dir="ltr">
      <ul>
        {rooms.map(([id, name, kind]) => (
          <li key={id}>
            <a href={`#${id}`} data-for={id}>
              <span>
                {name}
                <small>{kind}</small>
              </span>
              <svg viewBox="0 0 16 22" width="16" height="22" aria-hidden="true">
                <path d="M1.500 21V8a6.500 6.500 0 0 1 13 0v13z" />
                <path d="M8 2v19M1.500 12h13" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

const Texts = ({ of, className }) =>
  of.map((t, i) => (
    <p key={i} className={className} dir="auto">
      {t}
    </p>
  ))

export default function LanternHouse({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const root = useRef(null)
  const [lamp, setLamp] = useState(null)
  // The server sends the page fully lit. It only goes dark once the light works.
  const [lit, setLit] = useState(true)
  const [touch, setTouch] = useState(false)
  const [still, setStill] = useState(true)

  const remarks = settings?.remarks !== false
  const startLit = settings?.start === 'lit'
  const ember = HEX.test(settings?.colors?.ember || '') ? settings.colors.ember : EMBER
  const glow = HEX.test(settings?.colors?.lamp || '') ? settings.colors.lamp : '#ffe3b8'
  // three seconds to cross a short name, longer for a long one
  const sweep = Math.round(Math.min(5.4, 3 + Math.max(0, m.name.total - 6) * 0.16) * 10) / 10

  useEffect(() => {
    const isTouch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const engine = createLamp(root.current, { touch: isTouch, still: isStill, sweep, rtl: m.name.rtl })
    setTouch(isTouch)
    setStill(isStill)
    setLamp(engine)
    return () => {
      engine.destroy()
      setLamp(null)
    }
  }, [sweep, m])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#06080d'
    return () => {
      document.body.style.background = before
    }
  }, [])

  // the fog has drawn its first picture, or it cannot and the page stays lit
  const onReady = useCallback(
    (ok) => {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      setLit(!ok || calm || startLit)
    },
    [startLit]
  )

  useEffect(() => lamp?.setLit(lit), [lamp, lit])

  const value = useMemo(() => ({ lamp, lit, touch, still }), [lamp, lit, touch, still])
  const room = Object.fromEntries(m.rooms.map((r) => [r[0], r]))
  const { basics, name } = m
  const lines = name.lines.length

  return (
    <LampContext.Provider value={value}>
      <div
        ref={root}
        className={`${css.night} ${fonts}`}
        dir={m.rtl ? 'rtl' : undefined}
        data-lit={lit}
        data-awake={!!lamp}
        style={{ '--ember': ember, '--lamp': glow, '--sweep': `${sweep}s` }}
      >
        <Defs />
        <Fog ember={ember} onReady={onReady} />

        <button type="button" className={css.switch} aria-pressed={lit} onClick={() => setLit((v) => !v)}>
          <svg viewBox="0 0 20 28" width="15" height="21" aria-hidden="true">
            <path d="M6 7a4 4 0 0 1 8 0M4 9h12M5 9l-1 13h12L15 9M3 25h14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path className={css.wick} d="M10 12.500c2.400 2.600 2.600 6 0 7-2.600-1-2.400-4.400 0-7Z" />
          </svg>
          <span>Lights on</span>
        </button>
        {m.rooms.length > 1 && <Windows rooms={m.rooms} />}

        <main>
          <header className={css.door} data-glow="1" data-here="now">
            <h1
              className={`${css.name} ${css.lamplit}`}
              data-cast
              data-lamp
              data-face={name.face}
              dir={name.rtl ? 'rtl' : 'ltr'}
              style={{ '--wide': name.wide.toFixed(2), '--narrow': name.narrow.toFixed(2), '--lines': lines, '--step': `${name.step}em` }}
            >
              {name.lines.map((line, i) => [i ? ' ' : null, <span key={i}>{line}</span>])}
            </h1>
            <div className={css.doorFoot}>
              <div>
                {(basics.label || m.where) && (
                  <p className={css.role} dir="auto">
                    {[basics.label, m.where].filter(Boolean).join(', ')}
                  </p>
                )}
                {m.statement && (
                  <p className={css.creed} dir="auto">
                    {m.statement}
                  </p>
                )}
              </div>
              <i data-stop />
              {/* only true once the light works */}
              {lamp && !still && !lit && (
                <p className={css.hint} aria-hidden="true" dir="ltr">
                  {touch ? 'The lamp comes down the page with you.' : 'The lamp is yours. Move it, then hold it still.'}
                </p>
              )}
            </div>
            {remarks && (
              <Note className={css.noteDoor} lines={['You found the margin.', 'This said something else a moment ago.', 'Try behind the letters.', 'Come in, it is open.']} />
            )}
          </header>

          {room.about && (
            <section id="about" className={`${css.scene} ${css.hall}`} data-glow="0.8" data-fog="0.9">
              <div className={css.picture} aria-hidden="true">
                <Hall />
                <i data-stop style={{ left: '62%', top: '68%' }} />
                {remarks && <Note className={css.noteHall} lines={['Coats go there.', 'It caught by itself.', 'Wipe your feet.']} />}
              </div>
              <div>
                <Title room={room.about} />
                <div className={css.why} data-long={m.about.why.join('').length > 260}>
                  <Texts of={m.about.why} />
                </div>
                <div className={css.more}>
                  <Texts of={m.about.more} />
                </div>
              </div>
            </section>
          )}

          {room.education && (
            <section id="education" className={`${css.scene} ${css.first}`} data-glow="0.7" data-fog="0.85">
              <div>
                <Title room={room.education} />
                <ul className={css.schools}>
                  {m.schools.map((e, i) => (
                    <li key={i}>
                      {e.when && <p className={css.when}><bdi dir="ltr">{e.when}</bdi></p>}
                      <h3 dir="auto">{e.title}</h3>
                      {(e.at || e.url) && (
                        <p className={css.at} dir="auto">
                          {e.url ? (
                            <a href={e.url} className={css.link}>
                              {e.at || 'Visit'}
                            </a>
                          ) : (
                            e.at
                          )}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={css.picture} aria-hidden="true">
                <FirstRoom />
                <i data-stop style={{ left: '76%', top: '47%' }} />
                {remarks && <Note className={css.noteFirst} lines={['Still open at the same page.', 'Someone wrote in this one.', 'Read by candle, mostly.']} />}
              </div>
            </section>
          )}

          {room.experience && <House room={room.experience} jobs={m.house} cellar={m.cellar} annex={m.schools.length > 0} remarks={remarks} />}
          {room.projects && <Study room={room.projects} how={m.how} shelves={m.shelves} drawer={m.drawer} side={m.side} remarks={remarks} />}
          {room.skills && <Attic room={room.skills} skills={m.skills} remarks={remarks} />}

          {room.outside && (
            <section id="outside" className={`${css.scene} ${css.fireside}`} data-glow="0.6" data-fog="0.8">
              <div className={css.picture} aria-hidden="true">
                <Fireside />
                <i data-stop style={{ left: '36%', top: '80%' }} />
                {remarks && <Note className={css.noteFire} lines={['Sit down a minute.', 'It burns all night.', 'That chair is taken.']} />}
              </div>
              <div>
                <Title room={room.outside} />
                <div className={css.why} data-long={m.outside.join('').length > 160}>
                  <Texts of={m.outside} />
                </div>
                {m.interests.length > 0 && (
                  <ul className={css.interests}>
                    {m.interests.map((x, i) => (
                      <li key={i} data-read dir="auto">
                        {x.name}
                        {x.keywords.length > 0 && <small>{x.keywords.join(', ')}</small>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {room.contact && (
            <section id="contact" className={`${css.scene} ${css.dawn}`} data-glow="0.42" data-fog="1.35" data-dawn="1">
              <Hills />
              <Porch />
              <div className={css.dawnText}>
                <Title room={room.contact} />
                {m.next.length > 0 && (
                  <div className={css.next}>
                    {m.contact.length > 0 && <h3>What comes next</h3>}
                    <Texts of={m.next} />
                  </div>
                )}
                {m.contact.length > 0 && (
                  <ul className={css.doors}>
                    {m.contact.map(([k, text, href], i) => (
                      <li key={i}>
                        <a href={href}>
                          <b>{k}</b>
                          <span>{text}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <i data-stop />
            </section>
          )}
        </main>
        <Flame />
        <Moth />
      </div>
    </LampContext.Provider>
  )
}
