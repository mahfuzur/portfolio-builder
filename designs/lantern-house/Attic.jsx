import { useEffect, useRef } from 'react'
import { Note, Title } from './bits'
import { clamp, fitCanvas, useLamp, useLampFrame } from './lamp'
import { hash } from './model'
import css from './lantern.module.css'

// The attic window. Every skill is a star, and the stars of one group are
// joined up. Each pane of the window holds one group.

const DUST = (() => {
  let seed = 41
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: 170 }, () => ({
    x: rnd(),
    y: rnd(),
    r: 0.4 + rnd() ** 3 * 1.4,
    a: 0.2 + rnd() * 0.5,
    p: rnd() * 6.28,
    z: 0.3 + rnd() * 0.7,
  }))
})()
const STEPS = [0, 30, 10, 38, 18, 4, 26]

export default function Attic({ room, skills, remarks }) {
  const { lamp, still, lit } = useLamp()
  const sky = useRef(null)
  const canvas = useRef(null)
  const map = useRef(null)
  const shown = useRef([])

  // where every star and every line of words is, measured once per layout
  useEffect(() => {
    if (!lamp) return
    const read = () => {
      const box = sky.current.getBoundingClientRect()
      const rel = (el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
      }
      map.current = {
        groups: [...sky.current.querySelectorAll('[data-group]')].map((g) => ({
          box: rel(g),
          stars: [...g.querySelectorAll('[data-star]')].map(rel).map((r) => [r.x + r.w / 2, r.y + r.h / 2]),
        })),
        words: [...sky.current.querySelectorAll('[data-words]')].map(rel),
      }
      lamp.wake()
    }
    const ro = new ResizeObserver(read)
    ro.observe(sky.current)
    document.fonts?.ready.then(() => sky.current && read())
    return () => ro.disconnect()
  }, [lamp, skills])

  useLampFrame(sky, (s, r) => {
    if (!map.current) return
    const g = fitCanvas(canvas.current, r.width, r.height)
    g.clearRect(0, 0, r.width, r.height)
    const lx = s.x - r.left
    const ly = s.y - r.top
    const px = still ? 0 : (s.x / s.w - 0.5) * 16
    const py = still ? 0 : (s.y / s.h - 0.5) * 10
    const { groups, words } = map.current

    // loose stars; the ones near the light reach for each other
    const near = []
    for (const d of DUST) {
      const x = d.x * r.width - px * d.z
      const y = d.y * r.height - py * d.z
      // none behind the words, where they read as stray full stops
      if (words.some((w) => x > w.x - 8 && x < w.x + w.w + 8 && y > w.y - 4 && y < w.y + w.h + 4)) continue
      const lift = clamp(1 - Math.hypot(x - lx, y - ly) / 180)
      if (lift > 0) near.push([x, y, lift])
      g.globalAlpha = Math.min(1, d.a * (0.72 + 0.28 * Math.sin(s.t * 0.8 + d.p)) + lift * 0.4)
      g.fillStyle = lift > 0.2 ? '#ffdcaa' : '#c6d4ea'
      g.beginPath()
      g.arc(x, y, d.r + lift * 0.8, 0, 6.3)
      g.fill()
    }
    g.strokeStyle = '#ffcf94'
    g.lineWidth = 0.7
    for (let i = 0; i < near.length; i++)
      for (let j = i + 1; j < near.length; j++) {
        const d = Math.hypot(near[i][0] - near[j][0], near[i][1] - near[j][1])
        if (d > 90) continue
        g.globalAlpha = Math.min(near[i][2], near[j][2]) * (1 - d / 90) * 0.5
        g.beginPath()
        g.moveTo(near[i][0], near[i][1])
        g.lineTo(near[j][0], near[j][1])
        g.stroke()
      }

    // each group is joined up as it comes into view, and warms beside the light
    groups.forEach(({ box, stars }, n) => {
      const goal = still || lit ? 1 : clamp((s.h * 0.86 - (r.top + box.y)) / (s.h * 0.4))
      const v = (shown.current[n] = (shown.current[n] || 0) + (goal - (shown.current[n] || 0)) * (still ? 1 : 0.06))
      const dx = Math.max(box.x - lx, 0, lx - box.x - box.w)
      const dy = Math.max(box.y - ly, 0, ly - box.y - box.h)
      const warm = clamp(1 - Math.hypot(dx, dy) / 160)
      g.strokeStyle = `rgb(${150 + 105 * warm} ${172 + 38 * warm} ${206 - 50 * warm})`
      g.lineWidth = 1.3 + warm * 0.6
      g.globalAlpha = 0.78 + 0.2 * warm
      for (let i = 0; i < stars.length - 1; i++) {
        const q = clamp(v * (stars.length - 1) - i)
        if (!q) break
        const [ax, ay] = stars[i]
        const [bx, by] = stars[i + 1]
        const len = Math.hypot(bx - ax, by - ay)
        // the line stops a little short of each star
        const cut = Math.min(0.3, 9 / len)
        const end = Math.min(q, 1 - cut)
        if (end <= cut) continue
        g.beginPath()
        g.moveTo(ax + (bx - ax) * cut, ay + (by - ay) * cut)
        g.lineTo(ax + (bx - ax) * end, ay + (by - ay) * end)
        g.stroke()
      }
      stars.forEach(([x, y], i) => {
        const glow = g.createRadialGradient(x, y, 0, x, y, 13)
        glow.addColorStop(0, warm > 0.3 ? 'rgba(255,200,130,.55)' : 'rgba(200,216,244,.4)')
        glow.addColorStop(1, 'rgba(200,216,244,0)')
        g.globalAlpha = 0.7 + 0.3 * Math.sin(s.t * 1.1 + i * 2 + n)
        g.fillStyle = glow
        g.fillRect(x - 13, y - 13, 26, 26)
      })
    })
    g.globalAlpha = 1
  })

  return (
    <section id={room[0]} className={`${css.scene} ${css.attic}`} data-glow="0.5" data-fog="0.45">
      <Title room={room} />
      <div className={css.window}>
        <svg className={css.gable} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 100L50 2L100 100M8 100L50 18L92 100" />
        </svg>
        <div ref={sky} className={css.sky} data-count={Math.min(3, skills.length)}>
          <canvas ref={canvas} className={css.stars} aria-hidden="true" />
          {skills.map((k, i) => (
            <div key={i} className={i === skills.length - 1 && i % 2 === 0 ? `${css.pane} ${css.odd}` : css.pane} data-group>
              <h3 data-words dir="auto">
                {k.keywords.length === 0 && <i data-star className={css.star} />}
                {k.name}
              </h3>
              {k.keywords.length > 0 && (
                <ul>
                  {k.keywords.map((w, j) => (
                    <li key={j} style={{ '--step': STEPS[(hash(k.name) + j) % STEPS.length] }}>
                      <i data-star className={css.star} />
                      <span data-read data-words dir="auto">
                        {w}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <i data-stop />
            </div>
          ))}
        </div>
      </div>
      {remarks && <Note className={css.noteAttic} lines={['They were joined up already.', 'Stand here a while.', 'Clear night.', 'Count them again.']} />}
    </section>
  )
}
