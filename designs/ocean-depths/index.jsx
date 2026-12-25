import { useEffect, useMemo, useRef, useState } from 'react'
import { gradient, waterOf } from './colour'
import { Floor, Lander } from './Floor'
import { fonts } from './fonts'
import { build } from './model'
import { createDive } from './scene'
import { float } from './surface'
import s from './ocean-depths.module.css'

// Bare text in open water is marked data-clear: no animal is drawn there.

function Heading({ zone }) {
  return (
    <header className={s.heading} data-clear>
      <h2 id={`${zone.id}-title`} tabIndex={-1}>
        {zone.zone}
        {!['abyss', 'floor'].includes(zone.id) && ' zone'}
        <span>{zone.part}</span>
      </h2>
      <p className={s.range}>
        <bdi dir="ltr">{zone.range}</bdi>
      </p>
    </header>
  )
}

const Text = ({ of }) => of.map((p, i) => <p key={i}>{p}</p>)

const Out = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)

function Card({ card, metres, dark }) {
  return (
    <article className={dark ? `${s.card} ${s.dark}` : s.card} data-depth={card.depth}>
      {metres && (
        <span className={s.depth} aria-hidden="true">
          <bdi dir="ltr">{card.depth.toLocaleString('en')} m</bdi>
        </span>
      )}
      <h3 dir="auto">
        <Out href={card.at ? '' : card.url}>{card.title}</Out>
      </h3>
      {(card.at || card.when || card.side) && (
        <p className={s.at}>
          {card.at && (
            <b dir="auto">
              <Out href={card.url}>{card.at}</Out>
            </b>
          )}
          {card.side && <b>On the side</b>}
          {card.when && <span>{card.when}</span>}
        </p>
      )}
      <Text of={card.text} />
      {card.points.length > 0 && (
        <ul className={s.points}>
          {card.points.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {card.tags?.length > 0 && <p className={s.tags}>{card.tags.join(', ')}</p>}
    </article>
  )
}

// a card, and beside it the open water where its animal swims
const Hung = ({ i, animal, children }) => (
  <li className={s.hung} data-turn={i % 4}>
    {children}
    <div className={s.berth} data-animal={animal} data-left={i % 2 ? 1 : undefined} aria-hidden="true" />
  </li>
)

export default function OceanDepths({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const water = useMemo(() => waterOf(m.colors), [m])
  const [live, setLive] = useState(false) // the canvas is running
  const [here, setHere] = useState('surface')
  const root = useRef(null)
  const canvas = useRef(null)
  const gauge = useRef(null)
  const zones = Object.fromEntries(m.zones.map((z) => [z.id, z]))
  const marks = m.zones.filter((z) => z.on || z.id === 'floor') // the dive always ends on the floor

  useEffect(() => {
    const dive = createDive({ root: root.current, canvas: canvas.current, gauge: gauge.current, water, colors: m.colors, life: m.life, onZone: setHere })
    const afloat = float(root.current)
    if (dive) setLive(true)
    return () => {
      dive?.stop()
      afloat.stop()
      setLive(false)
    }
  }, [m, water])

  // past either end of the page there is sky, or the dark
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = here === 'surface' ? m.colors.pale : m.colors.midnight
    return () => {
      document.body.style.background = before
    }
  }, [here, m])

  const go = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    const el = root.current.querySelector(`[data-zone="${id}"]`)
    if (!el) return
    e.preventDefault()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: id === 'surface' ? 0 : el.getBoundingClientRect().top + window.scrollY, behavior: still ? 'auto' : 'smooth' })
    root.current.querySelector(`#${id}-title`)?.focus({ preventScroll: true })
    window.history.replaceState(window.history.state, '', `#${id}`)
  }

  const Water = ({ of }) => <div className={s.water} data-water={of} style={{ background: gradient(water[of]) }} aria-hidden="true" />
  const style = { ...m.fit, ...Object.fromEntries(Object.entries(m.colors).map(([k, v]) => [`--${k}`, v])) }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={m.dir} style={style} data-live={live || undefined}>
      <canvas ref={canvas} className={s.life} aria-hidden="true" />

      <nav ref={gauge} className={s.gauge} aria-label="Depth">
        <p className={s.now} aria-hidden="true">
          <bdi dir="ltr">
            <b data-metres>0</b> m
          </bdi>
        </p>
        <ol style={{ '--n': marks.length }}>
          {marks.map((z) => (
            <li key={z.id}>
              <a href={`#${z.id}`} data-mark={z.id} aria-current={here === z.id ? 'location' : undefined} onClick={(e) => go(e, z.id)}>
                <i aria-hidden="true" />
                <span>
                  {z.zone}
                  {z.part && <small>{z.part}</small>}
                </span>
              </a>
            </li>
          ))}
          <li className={s.needle} data-needle aria-hidden="true" />
        </ol>
      </nav>

      <main>
        <section className={s.surface} data-zone="surface" id="surface" aria-labelledby="surface-title">
          <div className={s.sky}>
            <svg className={s.clouds} aria-hidden="true" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
              <path d="M-20 214C80 206 118 196 196 197C262 172 338 178 384 196C470 192 520 206 640 212C520 220 120 222 -20 214Z" />
              <path d="M900 150C990 143 1040 132 1096 134C1150 108 1238 114 1282 134C1350 130 1404 143 1490 149C1360 157 1010 158 900 150Z" />
              <path d="M1240 238C1310 233 1350 226 1400 227C1444 212 1500 214 1534 227C1580 226 1610 233 1660 237C1560 243 1320 244 1240 238Z" />
            </svg>
            {(m.label || m.where) && (
              <p className={s.role}>
                {m.label && <b dir="auto">{m.label}</b>}
                {m.where && <span dir="auto">{m.where}</span>}
              </p>
            )}
            <div className={s.offing} aria-hidden="true">
              {m.short && (
                <svg viewBox="0 0 120 34" width="120" height="34">
                  <path d="M4 22H116L108 33H13Z" />
                  <path d="M22 22V13H34V8H52V13H62V22Z" />
                  <path d="M41 8V0H43V8ZM74 22L98 3L100 5L82 22Z" />
                </svg>
              )}
            </div>
            <svg className={s.waves} data-waves aria-hidden="true">
              <path d="M0 30H4000V80H0Z" />
            </svg>
            <h1 id="surface-title" className={s.name} tabIndex={-1} data-afloat>
              <span className={s.dry}>{m.name}</span>
              <span className={s.wet} aria-hidden="true">
                {m.name}
              </span>
            </h1>
            <svg className={s.film} data-film aria-hidden="true">
              <path d="M0 30H4000" />
            </svg>
          </div>
          <svg width="0" height="0" className={s.off} aria-hidden="true">
            <filter id="od-bend" x="-5%" y="-10%" width="110%" height="130%">
              <feTurbulence data-bend type="fractalNoise" baseFrequency="0.006 0.045" numOctaves="1" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>

          <div className={s.shallows}>
            <Water of="shallows" />
            <div className={s.under} data-waterline>
              {m.sentence && (
                <p className={m.sentence.length > 150 ? `${s.sentence} ${s.longer}` : s.sentence} dir="auto" data-clear>
                  {m.sentence.split(' ').map((w, i) => (
                    <span key={i}>
                      <span style={{ '--i': i % 13 }}>{w}</span>{' '}
                    </span>
                  ))}
                </p>
              )}
              <div className={s.berth} data-animal="ball" aria-hidden="true" />
            </div>
            {m.more.length + m.why.length > 0 && (
              <div className={s.pair}>
                {m.more.length > 0 && (
                  <div className={s.card} dir="auto">
                    <Text of={m.more} />
                  </div>
                )}
                {m.why.length > 0 && (
                  <div className={s.card}>
                    <h2>Why I do this</h2>
                    <Text of={m.why} />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {m.jobs.length > 0 ? (
          <section className={s.zone} data-zone="sunlight" id="sunlight" aria-labelledby="sunlight-title">
            <Water of="sunlight" />
            <Heading zone={zones.sunlight} />
            <ol className={s.line}>
              {m.jobs.map((j, i) => (
                <Hung key={i} i={i} animal={`job:${i}`}>
                  <Card card={j} metres={m.metres} />
                </Hung>
              ))}
            </ol>
          </section>
        ) : (
          <div className={s.stretch} data-stretch="200" aria-hidden="true">
            <Water of="sunlight" />
          </div>
        )}

        {m.made.length > 0 ? (
          <section className={`${s.zone} ${s.dim}`} data-zone="twilight" id="twilight" aria-labelledby="twilight-title">
            <Water of="twilight" />
            <Heading zone={zones.twilight} />
            <ol className={s.line}>
              {m.made.map((p, i) => (
                <Hung key={i} i={i + 1} animal={`made:${i}`}>
                  <Card card={p} metres={m.metres} dark />
                </Hung>
              ))}
            </ol>
          </section>
        ) : (
          <div className={s.stretch} data-stretch="1000" aria-hidden="true">
            <Water of="twilight" />
          </div>
        )}

        <div className={s.crossing} data-crossing aria-hidden="true">
          <Water of="crossing" />
        </div>

        {zones.midnight.on ? (
          <section className={`${s.zone} ${s.dim} ${s.midnight}`} data-zone="midnight" id="midnight" aria-labelledby="midnight-title">
            <Water of="midnight" />
            {m.kinds.length > 0 && (
              <div className={s.swim}>
                <div className={s.stage} data-stage>
                  <Heading zone={zones.midnight} />
                  <p className={s.hint} data-clear>
                    <bdi dir="ltr">Hold still and they come to you.</bdi>
                  </p>
                  <div className={s.kinds} data-shoals={m.shoals || undefined}>
                    {m.kinds.map((k, i) => (
                      <div key={i} className={s.kind} data-kind={k.lights}>
                        {k.name && <h3 dir="auto">{k.name}</h3>}
                        {m.shoals && <i className={s.band} data-band aria-hidden="true" />}
                        <ul>
                          {k.names.map((n, j) => (
                            <li key={j}>
                              {!m.shoals && <i data-slot aria-hidden="true" />}
                              <span dir="auto">{n}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {m.how.length > 0 && (
              <div className={s.alone}>
                {m.kinds.length ? (
                  <div className={`${s.card} ${s.dark}`} data-depth="3800">
                    <h3>How I work</h3>
                    <Text of={m.how} />
                  </div>
                ) : (
                  <>
                    <Heading zone={zones.midnight} />
                    <div className={`${s.card} ${s.dark}`} data-depth="3000">
                      <Text of={m.how} />
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        ) : (
          <div className={s.stretch} data-stretch="4000" aria-hidden="true">
            <Water of="midnight" />
          </div>
        )}

        {zones.abyss.on ? (
          <section className={`${s.zone} ${s.dim}`} data-zone="abyss" id="abyss" aria-labelledby="abyss-title">
            <Water of="abyss" />
            <Heading zone={zones.abyss} />
            <ol className={s.line}>
              {m.learned.map((e, i) => (
                <Hung key={i} i={i} animal={`pale:${i}`}>
                  <Card card={e} metres={m.metres} dark />
                </Hung>
              ))}
              {m.away && (
                <Hung i={m.learned.length} animal={`pale:${m.learned.length}`}>
                  <div className={`${s.card} ${s.dark}`}>
                    {m.learned.length > 0 && <h3>Away from work</h3>}
                    <Text of={m.outside} />
                    {m.likes.length > 0 && (
                      <ul className={s.points}>
                        {m.likes.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </Hung>
              )}
            </ol>
          </section>
        ) : (
          <div className={s.stretch} data-stretch="6000" aria-hidden="true">
            <Water of="abyss" />
          </div>
        )}

        <section className={`${s.zone} ${s.dim} ${s.floor}`} data-zone="floor" id="floor" aria-labelledby={zones.floor.on ? 'floor-title' : undefined} aria-label={zones.floor.on ? undefined : 'Sea floor'}>
          <Water of="floor" />
          <Floor />
          <div className={s.landing}>
            <div className={s.words}>
              {zones.floor.on && <Heading zone={zones.floor} />}
              {m.next.length > 0 && (
                <div className={s.next} data-clear>
                  {m.links.length > 0 && <h3>What comes next</h3>}
                  <Text of={m.next} />
                </div>
              )}
              <a className={s.up} href="#surface" onClick={(e) => go(e, 'surface')}>
                Back to the surface
              </a>
            </div>
            <Lander links={m.links} />
          </div>
        </section>
      </main>
    </div>
  )
}
