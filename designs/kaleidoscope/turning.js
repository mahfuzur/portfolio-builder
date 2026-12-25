// What moves. The collar is where the hand puts it; the glass follows at its own pace and never faster than the eye
// can take, however hard the collar is spun. One number, `turn`, counts whole turns and never jumps.
import { createPainter } from './painter.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const COLLAR = 0.17 // turns a second, when a button or a key sends it somewhere
const GLASS = 0.14 // turns a second at most: fifty degrees
const UNFOLD = 1.9 // seconds for the opening fan
const HOLD = 200 // the least time a text stands before another replaces it
const FADE = 1000 // with reduced motion: from one still to the next. The transition in the style sheet is a little shorter

export function createTurning({ glass, dir, front, back, root, onStop }) {
  const { stops } = glass.dial
  const front_ = createPainter(front)
  if (!front_) return null
  let back_ = null
  let top = front_
  let still = false
  let side = 0
  const L = { turn: stops[0].turn, vel: 0, to: stops[0].turn, seen: stops[0].turn, calm: 1, open: 1, held: false, want: null, shown: 0, since: -1e4, frame: 0, away: false, last: 0, hurry: false, next: null, fading: 0 }

  const nearest = (turn) => {
    let best = 0
    let d = 9
    stops.forEach((s, i) => {
      const off = Math.abs(turn - s.turn - Math.round(turn - s.turn))
      if (off < d) {
        d = off
        best = i
      }
    })
    return best
  }
  // the turn at which stop i stands under the mark, by the shorter way round, or by the way asked for
  const reach = (i, way = 0) => {
    const s = stops[i].turn
    let t = s + Math.round(L.to - s)
    if (way > 0 && t <= L.to + 1e-6) t += 1
    if (way < 0 && t >= L.to - 1e-6) t -= 1
    return t
  }

  const collar = () => {
    root.style.setProperty('--collar', `${(-L.turn * 360 * dir).toFixed(3)}deg`)
    root.style.setProperty('--slide', `${(-L.turn * dir * 900).toFixed(1)}px`)
  }
  const ease = (t) => 1 - (1 - t) ** 3
  const paint = () => {
    collar()
    if (!still) front_.draw(glass, L.seen, L.open >= 1 ? 1 : ease(L.open), L.calm)
  }
  const tell = (i, now) => {
    if (i === L.shown) return
    L.shown = i
    L.since = now
    onStop(i)
  }

  // with reduced motion the next pattern is drawn behind the scenes and comes up slowly over the last
  function dissolve(i) {
    if (!back_) {
      back_ = createPainter(back)
      if (!back_) return front_.draw(glass, stops[i].turn)
      back_.size(side, density())
    }
    const next = top === front_ ? back_ : front_
    next.draw(glass, stops[i].turn)
    back.style.opacity = next === back_ ? '1' : '0'
    top = next
  }
  // One fade is always finished before the next begins, and only the last stop asked for is kept: a key held down
  // must not make the glass blink. The words and the collar wait with it.
  function still_(i) {
    L.next = i
    if (L.fading || L.away) return
    if (!L.held) L.turn = L.seen = L.to
    collar()
    if (i === L.shown) {
      L.next = null
      return
    }
    tell(i, 0)
    dissolve(i)
    L.fading = setTimeout(() => {
      L.fading = 0
      if (L.next !== null) still_(L.next)
    }, FADE)
  }

  function step(now) {
    const dt = clamp((now - L.last) / 1000, 0.001, 0.05)
    L.last = now
    if (L.open < 1) L.open = Math.min(1, L.open + dt / (L.hurry ? 0.4 : UNFOLD))
    if (!L.held) {
      // a spring with no overshoot: the collar drops into its notch
      const pull = 10
      L.vel += ((L.to - L.turn) * pull * pull - 2 * pull * L.vel) * dt
      L.vel = clamp(L.vel, -COLLAR, COLLAR)
      L.turn += L.vel * dt
      if (Math.abs(L.to - L.turn) < 2e-5 && Math.abs(L.vel) < 4e-4) {
        L.turn = L.to
        L.vel = 0
      }
    }
    // a whole turn ends where it began, so the glass need not go round again to catch up
    if (Math.abs(L.turn - L.seen) > 0.5) L.seen += Math.round(L.turn - L.seen)
    const was = L.seen
    const gap = L.turn - L.seen
    L.seen = Math.abs(gap) < 2e-5 ? L.turn : L.seen + clamp(gap * (1 - Math.exp(-dt / 0.06)), -GLASS * dt, GLASS * dt)
    // the outlined piece only comes forward when the turning is slow; otherwise every stop passed would blink
    const pace = Math.abs(L.seen - was) / dt
    const calm = clamp(1.3 - pace / 0.09, 0, 1)
    L.calm += clamp(calm - L.calm, -dt / 0.45, dt / 0.45)
    if (Math.abs(calm - L.calm) < 0.002) L.calm = calm

    const i = L.want ?? nearest(L.turn)
    if (now - L.since > HOLD) tell(i, now)
    paint()
    const busy = L.open < 1 || L.turn !== L.seen || (!L.held && L.turn !== L.to) || L.calm < 1 || L.shown !== i
    if (busy) L.frame = requestAnimationFrame(step)
    else {
      L.frame = 0
      L.want = null
    }
  }
  function run() {
    if (L.away) return
    if (still) {
      if (L.held) collar() // it stays under the hand
      const i = L.want ?? L.next ?? nearest(L.held ? L.turn : L.to)
      L.want = null
      still_(L.held ? nearest(L.turn) : i)
      return
    }
    if (L.frame) return
    L.last = performance.now()
    L.frame = requestAnimationFrame(step)
  }
  const pause = () => {
    cancelAnimationFrame(L.frame)
    L.frame = 0
  }
  const density = () => clamp(window.devicePixelRatio || 1, 1, 2)

  return {
    get shown() {
      return L.want ?? L.next ?? L.shown
    },
    size(px) {
      side = px
      front_.size(px, density())
      back_?.size(px, density())
      if (still) {
        front_.draw(glass, stops[L.shown].turn)
        back_?.draw(glass, stops[L.shown].turn)
        collar()
      } else paint()
    },
    quiet(on) {
      if (still === on) return
      still = on
      pause()
      clearTimeout(L.fading)
      L.fading = 0
      L.next = L.want = null
      L.open = 1
      L.calm = 1
      L.seen = L.turn = L.to
      back.style.opacity = '0'
      top = front_
      if (side) front_.draw(glass, L.seen)
      collar()
    },
    unfold() {
      if (still) return
      L.open = 0
      L.hurry = false // it is finished quickly if the visitor does not wait for it
      run()
    },
    // to a stop. `way` is 1 or -1 when it must be reached going forward or back
    go(i, { way = 0, now = false } = {}) {
      L.held = false
      L.hurry = true
      L.to = reach(i, way)
      L.want = i
      if (now) {
        L.open = 1
        L.turn = L.seen = L.to
        L.vel = 0
        L.want = null
        tell(i, 0)
        paint()
        if (still) front_.draw(glass, L.seen)
        return
      }
      if (!still) tell(i, performance.now())
      run()
    },
    hold() {
      L.held = true
      L.want = null
      L.vel = 0
      L.hurry = true
    },
    by(turns) {
      L.turn += turns
      run()
    },
    release() {
      if (!L.held) return
      L.held = false
      const i = nearest(L.turn)
      L.to = L.turn
      L.to = reach(i)
      L.want = i
      run()
    },
    away(on) {
      if (L.away === on) return
      L.away = on
      if (on) pause()
      else run()
    },
    end() {
      pause()
      clearTimeout(L.fading)
    },
  }
}
