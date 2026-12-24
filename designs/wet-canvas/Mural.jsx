import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Painting from './Painting'
import { boatlet, castScenes, chapterScene, RATIO, riverY, wallScene } from './river'
import s from './wet.module.css'

const WIDE = '(min-width: 1000px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)'
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function Label({ c }) {
  return (
    <div className={s.label} data-label="">
      {c.when && <p className={s.when}>{c.when}</p>}
      <h3>{c.title}</h3>
      {c.sub && <p className={s.sub}>{c.url ? <a href={c.url}>{c.sub}</a> : c.sub}</p>}
      {c.text.map((t, i) => (
        <p key={i} className={s.body}>
          {t}
        </p>
      ))}
      {c.points.length > 0 && (
        <ul className={s.points}>
          {c.points.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {c.jobs && (
        <ul className={s.early}>
          {c.jobs.map((j, i) => (
            <li key={i}>
              <b>{j.what}</b>
              {j.where && `, ${j.where}`}
              {j.when && <i> {j.when}</i>}
              {j.text && <p>{j.text}</p>}
              {j.points?.length > 0 && (
                <ul className={s.points}>
                  {j.points.map((t, k) => (
                    <li key={k}>{t}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// One canvas of the long wall.
function Panel({ P, scenes, at, ready }) {
  const strokes = useMemo(() => wallScene(P, scenes, at), [P, scenes, at])
  return <Painting strokes={strokes} clear until={ready ? Infinity : 0} className={s.panel} label={`A river landscape: ${scenes[at].label}.`} />
}

// One canvas by itself, for screens where the chapters are stacked.
function Upright({ P, scene, i, n }) {
  const strokes = useCallback(({ w, h }) => chapterScene(P, scene, i, n, w / h), [P, scene, i, n])
  return <Painting strokes={strokes} className={s.upright} label={`A river landscape: ${scene.label}. A small boat is on the river.`} />
}

/*
 * One river from the first chapter to the last. On a wide screen scrolling walks along the wall:
 * each scene is painted as it comes into view, and the boat stays with the reader.
 * Everywhere else, and whenever the labels are too long to stand under the wall, each chapter gets its own canvas.
 */
export default function Mural({ P, chapters, mirror, tags }) {
  const n = chapters.length
  const scenes = useMemo(() => castScenes(chapters, tags).map((c, index) => ({ ...c, index })), [chapters, tags])
  // the order the scenes hang in, from the left
  const wall = useMemo(() => (mirror ? [...scenes].reverse() : scenes), [scenes, mirror])
  const boatStrokes = useMemo(() => boatlet(P), [P])
  const root = useRef(null)
  const track = useRef(null)
  const wallRef = useRef(null)
  const boat = useRef(null)
  const [size, setSize] = useState(null) // { high, scene } while the wall can be walked
  const [ready, setReady] = useState(1)
  const walk = size !== null

  // Find the tallest wall that leaves room for every label. If there is none, stack the chapters.
  useEffect(() => {
    const el = root.current
    const mq = window.matchMedia(WIDE)
    let alive = true
    let timer
    const decide = () => {
      if (!alive) return
      let found = null
      if (mq.matches && n > 1) {
        const before = el.dataset.walk
        const kept = ['--high', '--scene'].map((k) => [k, el.style.getPropertyValue(k)])
        const vh = window.innerHeight
        el.dataset.walk = 'true'
        const labels = [...el.querySelectorAll('[data-label]')]
        for (let high = Math.round(vh * 0.72); high >= Math.max(230, vh * 0.38); high -= 14) {
          const scene = Math.round(high * RATIO)
          el.style.setProperty('--high', `${high}px`)
          el.style.setProperty('--scene', `${scene}px`)
          const need = Math.max(...labels.map((l) => l.offsetHeight))
          if (vh * 0.04 + high + need + 34 <= vh) {
            if (scene * n + el.clientWidth * 0.4 > el.clientWidth * 1.15) found = { high, scene }
            break
          }
        }
        if (before === undefined) delete el.dataset.walk
        kept.forEach(([k, v]) => (v ? el.style.setProperty(k, v) : el.style.removeProperty(k)))
      }
      setSize((old) => (old && found && old.high === found.high ? old : found))
    }
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(decide, 160)
    }
    document.fonts.ready.then(decide)
    window.addEventListener('resize', later)
    mq.addEventListener('change', later)
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('resize', later)
      mq.removeEventListener('change', later)
    }
  }, [chapters, n])

  useEffect(() => {
    if (!size) return
    const el = root.current
    const row = track.current
    const stage = row.parentElement
    const { high, scene } = size
    let distance, left, width, raf
    let x = null
    let last = 0
    const measure = () => {
      width = el.clientWidth
      distance = Math.max(1, row.scrollWidth - width)
      // how far the reader walks before the wall begins
      left = mirror ? row.offsetWidth - wallRef.current.offsetLeft - wallRef.current.offsetWidth : wallRef.current.offsetLeft
      el.style.height = `${distance + window.innerHeight}px`
    }
    const goal = () => clamp(-el.getBoundingClientRect().top, 0, distance)
    const place = () => {
      row.style.transform = `translate3d(${mirror ? x : -x}px, 0, 0)`
      // a scene is painted, start to finish, as soon as it comes into the window
      setReady(clamp(Math.floor((x + width - left) / scene) + 1, 1, n))
      // the boat waits at the first bank, then keeps its place in the window
      const f = clamp((x + width * (0.4 + 0.18 * (x / distance)) - left) / scene, 0.72, n - 0.2)
      const u = mirror ? n - f : f
      const slope = ((riverY(u + 0.06) - riverY(u - 0.06)) * high) / (0.12 * scene)
      boat.current.style.transform = `translate(${u * scene}px, ${(riverY(u) + 0.035) * high}px) translate(-50%, -86%) rotate(${Math.atan(slope) * 1.4}rad) scaleX(${mirror ? -1 : 1})`
    }
    const step = (now) => {
      raf = 0
      const to = goal()
      const dt = Math.min(0.05, (now - (last || now - 16)) / 1000)
      last = now
      x += (to - x) * (1 - Math.exp(-dt * 11))
      if (Math.abs(to - x) < 0.4) x = to
      place()
      if (x !== to) raf = requestAnimationFrame(step)
      else last = 0
    }
    const onScroll = () => (raf ||= requestAnimationFrame(step))
    // a link reached with the Tab key brings its scene into the window
    const onFocus = (e) => {
      stage.scrollLeft = 0
      const li = e.target.closest('li[data-i]')
      if (!li || !e.target.matches(':focus-visible')) return
      const want = left + (Number(li.dataset.i) + 0.5) * scene - width / 2
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top + clamp(want, 0, distance))
    }
    const reset = () => {
      measure()
      x = goal()
      place()
    }
    reset()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', reset)
    row.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', reset)
      row.removeEventListener('focusin', onFocus)
      row.style.transform = ''
      el.style.height = ''
    }
  }, [size, mirror, n])

  return (
    <section
      ref={root}
      id="story"
      className={s.story}
      data-walk={walk || undefined}
      style={walk ? { '--n': n, '--high': `${size.high}px`, '--scene': `${size.scene}px` } : { '--n': n }}
    >
      <div className={s.stage}>
        <div ref={track} className={s.track}>
          <h2>How I got here</h2>
          <div ref={wallRef} className={s.wall}>
            {walk && (
              <div className={s.mural} dir="ltr">
                {wall.map((c, at) => (
                  <Panel key={c.index} P={P} scenes={wall} at={at} ready={c.index < ready} />
                ))}
                <span ref={boat} className={s.boat}>
                  <Painting strokes={boatStrokes} clear className={s.fill} />
                </span>
              </div>
            )}
            <ol className={s.chapters}>
              {chapters.map((c, i) => (
                <li key={i} data-i={i}>
                  {!walk && <Upright P={P} scene={scenes[i]} i={i} n={n} />}
                  <Label c={c} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
