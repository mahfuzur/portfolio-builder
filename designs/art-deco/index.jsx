import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model, palette } from './model'
import { layout, panel } from './geometry'
import { createStage } from './engine'
import Frame, { borderImage, Mark } from './Frames'
import { SCENES } from './scenes'
import s from './deco.module.css'

const useIsoEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function ArtDeco({ resume, settings }) {
  const scenes = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings), [settings])
  const [L, setL] = useState(null) // null until the stage is running: the page is then a plain stack of scenes
  const [reduced, setReduced] = useState(false)
  const [active, setActive] = useState(0)
  const [peek, setPeek] = useState(-1)
  const root = useRef(null)
  const canvas = useRef(null)
  const needle = useRef(null)
  const steady = useRef(null)
  const stage = useRef(null)
  const n = scenes.length

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.background
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  useIsoEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReduced(q.matches)
    const size = () => setL(layout(document.documentElement.clientWidth, window.innerHeight, n))
    motion()
    size()
    q.addEventListener('change', motion)
    window.addEventListener('resize', size)
    return () => {
      q.removeEventListener('change', motion)
      window.removeEventListener('resize', size)
    }
  }, [n])

  const live = Boolean(L)
  const latest = useRef(null)
  latest.current = L
  useIsoEffect(() => {
    if (!live) return
    const machine = createStage({
      root: root.current,
      canvas: canvas.current,
      needle: needle.current,
      scenes: [...root.current.querySelectorAll('[data-scene]')],
      colors,
      reduced,
      onScene: setActive,
    })
    stage.current = machine
    const size = () => machine.size(latest.current, steady.current.offsetHeight || latest.current.H)
    size()
    // text can change height without the window changing: a font arriving, larger letters
    const watch = new ResizeObserver(size)
    root.current.querySelectorAll('[data-roll]').forEach((el) => watch.observe(el))
    watch.observe(steady.current)
    // an address such as #act-2 opens on that scene
    const at = scenes.findIndex((x) => x.id === decodeURIComponent(window.location.hash.slice(1)))
    if (at > 0) machine.go(at, { cut: true, focus: false })
    return () => {
      watch.disconnect()
      machine.destroy()
      stage.current = null
    }
  }, [live, scenes, colors, reduced])

  useIsoEffect(() => {
    if (L) stage.current?.size(L, steady.current.offsetHeight || L.H)
  }, [L])

  const style = {
    '--black': colors.background,
    '--gold': colors.line,
    '--pale': colors.pale,
    '--panel': colors.panel,
    '--text': colors.text,
    '--bronze': colors.shadow,
    '--stepped': borderImage(colors, colors.panel),
    '--stepped-black': borderImage(colors, colors.background),
    '--count': n,
    ...(L && { '--R': `${L.R}px`, '--head': `${L.head}px` }),
  }
  const read = scenes[peek] || scenes[active] || scenes[0]

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      style={style}
      data-live={live ? '' : undefined}
      data-flat={L?.flat ? '' : undefined}
      data-phone={L?.phone ? '' : undefined}
      data-low={L && L.H < 600 ? '' : undefined}
      data-still={reduced ? '' : undefined}
    >
      <div ref={steady} className={s.steady} aria-hidden="true" />
      <div className={s.stage}>
        {n > 1 && (
          <nav className={s.dial} aria-label="Scenes">
            {L && !L.flat && <Dial L={L} n={n} active={active} />}
            <ol>
              {scenes.map((x, i) => (
                <li key={x.id} style={L && !L.flat ? { '--a': `${(i - (n - 1) / 2) * L.step}deg` } : undefined}>
                  <a
                    href={`#${x.id}`}
                    aria-current={i === active ? 'step' : undefined}
                    aria-label={[x.label, x.about, x.years].filter(Boolean).join(', ')}
                    onClick={(e) => {
                      if (!stage.current || e.metaKey || e.ctrlKey || e.shiftKey) return
                      e.preventDefault()
                      stage.current.go(i)
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setPeek(i)}
                    onPointerLeave={() => setPeek(-1)}
                    onFocus={() => setPeek(i)}
                    onBlur={() => setPeek(-1)}
                  >
                    {x.mark || <Mark kind={x.kind} />}
                  </a>
                </li>
              ))}
            </ol>
            <div ref={needle} className={s.needle} aria-hidden="true">
              {L?.flat ? (
                <svg viewBox="-6 0 12 15">
                  <path d="M0 0L4.5 9L0 15L-4.5 9Z" />
                </svg>
              ) : (
                <svg viewBox="-8 -100 16 100" preserveAspectRatio="none">
                  <path d="M0 -100L3 -72L1.6 0H-1.6L-3 -72Z" />
                </svg>
              )}
            </div>
            <p className={s.readout} aria-hidden="true">
              <span>{read.label}</span>
              {read.years && <span>{read.years}</span>}
            </p>
          </nav>
        )}
        <main>
          {scenes.map((x, i) => {
            const Body = SCENES[x.kind]
            const p = L && panel(x, L)
            const id = `ad-${x.id}`
            return (
              <section
                key={x.id}
                id={x.id}
                data-scene={x.kind}
                data-on={i === active ? '' : undefined}
                className={s.scene}
                aria-labelledby={x.kind === 'prologue' ? undefined : id}
                aria-label={x.kind === 'prologue' ? 'Prologue' : undefined}
                style={p ? { '--top': `${p.top}px`, '--bottom': `${p.bottom}px`, '--half': `${p.half}px`, '--pad': `${p.pad}px` } : undefined}
              >
                {L && <Frame scene={x} L={L} />}
                <div className={s.window} data-window="">
                  <div className={s.roll} data-roll="">
                    <div className={s.body}>
                      <Body scene={x} id={id} L={L} />
                    </div>
                  </div>
                </div>
                <svg className={s.more} viewBox="-12 -8 24 16" aria-hidden="true">
                  <path d="M-10 -5L0 1L10 -5M-6 1L0 5L6 1" />
                </svg>
              </section>
            )
          })}
        </main>
        <canvas ref={canvas} className={s.fan} aria-hidden="true" />
      </div>
    </div>
  )
}

// The face of the indicator: a half circle on a stepped plate.
function Dial({ L, n, active }) {
  const { R, step } = L
  const w = R + 34
  const arc = (r) => `M${-r} 0A${r} ${r} 0 0 1 ${r} 0`
  const ray = (deg, r0, r1) => {
    const a = (deg * Math.PI) / 180
    return `M${(Math.sin(a) * r0).toFixed(1)} ${(-Math.cos(a) * r0).toFixed(1)}L${(Math.sin(a) * r1).toFixed(1)} ${(-Math.cos(a) * r1).toFixed(1)}`
  }
  const ticks = []
  for (let i = 0; i < n - 1; i++) for (const k of [0.25, 0.5, 0.75]) ticks.push(ray((i + k - (n - 1) / 2) * step, R - (k === 0.5 ? 14 : 8), R - 4))
  const inner = []
  for (let a = -84; a <= 84; a += 12) inner.push(ray(a, 20, R * 0.46))
  return (
    <svg className={s.face} width={w * 2} height={R + 44} viewBox={`${-w} ${-R - 3} ${w * 2} ${R + 44}`} aria-hidden="true">
      <path className={s.k} d={`M${-R} 0A${R} ${R} 0 0 1 ${R} 0H${R + 14}V8H${R + 30}V38H${-R - 30}V8H${-R - 14}V0Z`} />
      <path className={s.h} d={`M${-R - 24} 32H${R + 24}M${-R - 24} 14H${R + 24}`} />
      <path className={s.g} d={arc(R - 4)} />
      <path className={s.h} d={arc(R - 42) + arc(R * 0.46) + inner.join('')} />
      <path className={s.h} d={ticks.join('')} />
      <path className={s.on} d={ray((active - (n - 1) / 2) * step, R - 4, R + 2)} />
      <path className={s.b} d={`${arc(13)}Z`} />
    </svg>
  )
}
