import { clamp, damp, lerp, smooth } from '../engine'
import { foldBird } from './Bird'
import { poseFish } from './Fish'

// The two objects that move by themselves: the envelope that refolds into a bird
// and the fish that swims through the air of its room. `near(el)` says whether
// the room can be seen, `along(el)` how far the visitor has come with it.
export function runAlive(root) {
  const all = [...root.querySelectorAll('[data-alive]')].map((el, i) => ({
    el,
    kind: el.dataset.alive,
    parts: Object.fromEntries([...el.querySelectorAll('[data-p]')].map((n) => [n.dataset.p, n])),
    x: 0,
    way: 1,
    face: 1,
    phase: i,
    fold: 0,
  }))
  return ({ t, dt, still }, near, along) => {
    for (const a of all) {
      if (!near(a.el)) continue
      if (a.kind === 'fish') {
        // to and fro, turning slowly at each wall
        if (!still) {
          a.x += a.way * dt * 0.13
          if (Math.abs(a.x) > 1) a.way = -Math.sign(a.x)
          a.face = damp(a.face, a.way, 2.4, dt)
          a.phase += dt * 3.6
        }
        poseFish(a.parts, still ? 0.9 : a.phase, 0)
        const f = Math.abs(a.face) < 0.15 ? 0.15 * (a.way || 1) : a.face
        a.el.setAttribute('transform', `translate(${(a.x * 70).toFixed(1)} ${still ? 0 : (Math.sin(t * 0.9) * 14).toFixed(1)}) scale(${f.toFixed(2)} 1)`)
      } else {
        const goal = clamp(along(a.el) * 1.6 - 0.25)
        a.fold = still ? 1 : damp(a.fold, goal, 3, dt)
        const air = smooth(clamp(a.fold * 2 - 1))
        const beat = t * 2.3
        foldBird(a.el, a.fold, still ? 0.92 : lerp(1, 0.32 + 0.66 * (0.5 + 0.5 * Math.cos(beat)), air))
        a.el.setAttribute('transform', `translate(0 ${still ? 0 : (Math.sin(beat + 1.2) * 10 * air + Math.sin(t * 0.8) * 5).toFixed(1)}) rotate(${lerp(-6, 4, air).toFixed(1)})`)
      }
    }
  }
}
