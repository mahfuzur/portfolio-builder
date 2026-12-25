// Turns scrolling into time. The whole view is worked out from one number, how far down the page
// the visitor is, so scrolling back runs the year backwards and a still page is a still picture.
import { hillY } from './land'
import { clamp, createPainter, smooth } from './paint'
import { through } from './colour'

const BLOOM_ORDER = [3, 1, 7, 9, 5, 0, 6, 10, 8, 2, 4, 11] // boughs in flower, from the words outwards
const list = (n, f) => Array.from({ length: n }, (_, i) => f(i))

export function startYear({ root, stage, world, back, front, model: m, onSeason }) {
  const painter = createPainter({ back, front, colors: m.colors })
  if (!painter) return null
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const all = (key) => [...root.querySelectorAll(`[data-grow^="${key}:"]`)]
  const sections = ['spring', 'summer', 'autumn', 'winter'].map((id) => root.querySelector(`[data-season="${id}"]`))
  let at = null // where everything on the page is
  let shown = window.scrollY
  let first = shown > window.innerHeight * 0.3 ? 1 : 0
  let frame = 0
  let last = 0
  let drawn = ''
  let season = ''
  let tint = ''

  function measure() {
    const y = window.scrollY
    const h = window.innerHeight
    const box = (el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top + y, bottom: r.bottom + y, h: r.height }
    }
    const [w, sh] = [stage.offsetWidth, stage.offsetHeight]
    const k = world.offsetWidth / 2900
    const ox = world.offsetLeft + 1900 * k
    const oy = world.offsetTop + 760 * k
    const small = sh < h * 0.9
    const dpr = Math.min(window.devicePixelRatio || 1, w * sh > 2200000 ? 1.25 : 2)
    painter.fit({ k, ox, oy, w, h: sh, dpr })
    // the band of the screen words are read in: above the hill, or under the picture on a phone
    const top = small ? sh : 0
    const reach = small ? h - sh : Math.min(h, oy + hillY((w * 0.06 - ox) / k) * k)
    const about = root.querySelector('[data-about]')
    at = {
      h,
      top,
      reach,
      seasons: sections.map(box),
      about: about && box(about),
      edu: all('edu').map(box),
      job: all('job').map(box),
      made: all('made').map(box),
      drift: all('drift').map(box),
      basket: all('basket').map(box),
      end: document.documentElement.scrollHeight - h,
    }
    drawn = ''
  }

  // how far something has come up the reading band: 0 as it clears the grass, 1 before the middle
  const come = (y, b, from = 0.92, to = 0.5) => clamp((y - (b.top - at.top - from * at.reach)) / ((from - to) * at.reach))
  const reading = (y, b) => {
    const line = y + at.top + 0.4 * at.reach
    return smooth(Math.min(line - b.top + 50, b.bottom + 50 - line) / 60)
  }

  function moment(y) {
    const [spring, summerBox, autumnBox, winterBox] = at.seasons
    const still = calm.matches
    const turn = (b) => {
      const t = clamp((y - (b.top - at.top - 1.2 * at.reach)) / (0.85 * at.reach))
      return still ? (t > 0.5 ? 1 : 0) : t
    }
    const whole = (t) => (still ? (t > 0 ? 1 : 0) : t)
    const summer = turn(summerBox)
    const autumn = turn(autumnBox)
    const winter = turn(winterBox)

    const early = Math.max(at.h * 0.32, Math.min(at.edu.length ? at.edu[0].top - at.top - 0.6 * at.reach : Infinity, summerBox.top - at.top - 1.2 * at.reach, spring.top + at.h * 1.1))
    const edu = at.edu.map((b) => whole(come(y, b)))
    const bloom = list(12, () => 0)
    if (edu.length) BLOOM_ORDER.forEach((spot, i) => (bloom[spot] = edu[Math.min(edu.length - 1, Math.floor((i * edu.length) / 12))]))
    edu.slice(12).forEach((t, i) => (bloom[BLOOM_ORDER[i % 12]] = Math.max(t, bloom[BLOOM_ORDER[i % 12]])))

    const job = at.job.map((b) => (still ? summer : come(y, b)))
    const cluster = list(12, () => 0)
    const read = list(12, () => 0)
    if (job.length)
      m.crown.forEach((jobs, i) => {
        cluster[i] = jobs.reduce((s, j) => s + job[j], 0) / jobs.length
        read[i] = still || summer < 1 || autumn > 0 ? 0 : Math.max(...jobs.map((j) => reading(y, at.job[j])))
      })
    // with no jobs to count, the crown fills because it is summer
    else for (let i = 0; i < 7; i++) cluster[i] = summer

    const autumnFrom = autumnBox.top - at.top - 0.35 * at.reach
    const autumnTo = Math.max(autumnFrom + 1, winterBox.top - at.top - 1.2 * at.reach)
    const along = still ? autumn : clamp((y - autumnFrom) / (autumnTo - autumnFrom))
    const drift = m.drifts.map((d) => (still ? autumn : Math.max(...d.groups.map((g) => come(y, at.drift[g])))))
    const made = at.made.map((b) => (still ? autumn : come(y, b)))
    return {
      at: summer + autumn + winter,
      first: still ? 1 : first,
      leaf: still ? 1 : clamp((y - 6) / early),
      bloom,
      bloomed: bloom.reduce((a, b) => a + b, 0) / 12,
      summer,
      cluster,
      read,
      autumn,
      thin: 0.5 * along + 0.5 * clamp(winter * 1.6),
      fruit: made.slice(0, 9),
      pick: at.made.map((b) => (still || winter > 0 ? 0 : reading(y, b))),
      drift,
      driftSize: m.drifts.map((d) => d.size),
      basket: at.basket.length ? (still ? autumn : come(y, at.basket[0])) : 0,
      heap: m.basket.length,
      snow: clamp((winter - 0.22) / 0.78),
    }
  }

  function tell() {
    const line = window.scrollY + at.top + 0.5 * at.reach
    const i = at.seasons.reduce((n, b, k) => (b.top <= line ? k : n), 0)
    const id = sections[i].dataset.season
    if (id !== season) onSeason((season = id))
  }

  function step(now) {
    frame = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    const goal = window.scrollY
    if (calm.matches) {
      shown = goal
      first = 1
    } else {
      // The first scroll opens one bud alone; the rest wait for it. A long jump does not stop to look.
      const far = goal > at.h * 0.5
      first = clamp(first + (goal > 2 ? dt * (far ? 5 : 1.25) : shown < 8 ? -dt * 2.5 : 0))
      const to = first < 0.8 && !far ? Math.min(goal, 6) : goal
      // the year follows the page a little behind, and never faster than a season in half a second
      const most = (Math.max(at.h, at.end) / 2) * dt
      const move = (to - shown) * (1 - Math.exp(-dt * 8))
      shown += Math.max(-most, Math.min(most, move))
      if (Math.abs(to - shown) < 0.4) shown = to
    }
    const now2 = moment(shown)
    const key = JSON.stringify(now2)
    if (key !== drawn) {
      drawn = key
      painter.paint(now2)
      const t = through(m.colors.low, now2.at)
      if (t !== tint) root.style.setProperty('--tint', (tint = t))
    }
    tell()
    if (!calm.matches && (shown !== goal || (goal > 2 && first < 1) || (goal <= 2 && first > 0))) wake()
    else last = 0
  }
  const wake = () => (frame ||= requestAnimationFrame(step))
  const again = () => {
    measure()
    wake()
  }

  measure()
  step(performance.now())
  const seen = new ResizeObserver(again)
  seen.observe(root)
  seen.observe(stage)
  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('resize', again)
  calm.addEventListener('change', wake)
  document.fonts?.ready.then(() => at && again())

  return {
    band: () => [at.top, at.top + at.reach],
    stop() {
      at = null
      cancelAnimationFrame(frame)
      frame = 1 // nothing may start again
      seen.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', again)
      calm.removeEventListener('change', wake)
      root.style.removeProperty('--tint')
    },
  }
}
