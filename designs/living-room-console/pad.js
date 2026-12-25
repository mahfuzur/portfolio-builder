// Reads the gamepad. Buttons go by position: south opens, east goes back, the shoulders jump between panels.
const BUTTONS = { 0: 'open', 1: 'back', 4: 'jumpBack', 5: 'jump', 8: 'menu', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }
const REPEATS = new Set(['up', 'down', 'left', 'right'])
const FIRST = 420 // a held direction waits this long before it repeats
const NEXT = 150

const pads = () => {
  try {
    return [...(navigator.getGamepads?.() || [])].filter(Boolean)
  } catch {
    return [] // a frame may not be allowed to ask
  }
}

function rumble(pad) {
  try {
    const p = pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: 140, weakMagnitude: 0.5, strongMagnitude: 0.25 })
    p?.catch?.(() => {})
  } catch {
    // not every pad or browser can
  }
}

function held(pad) {
  const now = new Set()
  pad.buttons.forEach((b, i) => BUTTONS[i] && b.pressed && now.add(BUTTONS[i]))
  const [x = 0, y = 0] = pad.axes
  if (Math.abs(x) > 0.55 && Math.abs(x) >= Math.abs(y)) now.add(x < 0 ? 'left' : 'right')
  return { now, y: Math.abs(y) > 0.2 && Math.abs(y) > Math.abs(x) ? y : 0, right: Math.abs(pad.axes[3] || 0) > 0.2 ? pad.axes[3] : 0 }
}

// onPad(true or false), onPress(name), onScroll(-1 to 1, milliseconds) which answers whether it used the stick
export function listenToPads({ onPad, onPress, onScroll }) {
  let raf = 0
  let before = 0
  const known = new Map()

  const tick = (t) => {
    raf = requestAnimationFrame(tick)
    const ms = Math.min(t - before, 50)
    before = t
    for (const pad of pads()) {
      const { now, y, right } = held(pad)
      const state = known.get(pad.index)
      if (!state) {
        // the press that woke the pad is answered with a rumble and does nothing else
        known.set(pad.index, { down: now, due: new Map([...now].map((k) => [k, Infinity])), greeted: now.size > 0 })
        if (now.size) rumble(pad)
        continue
      }
      const push = right || y
      const scrolled = push ? onScroll(push, ms) : false
      if (!scrolled && Math.abs(y) > 0.55) now.add(y < 0 ? 'up' : 'down')
      for (const k of now) {
        if (!state.down.has(k)) {
          if (!state.greeted) {
            state.greeted = true
            rumble(pad)
          }
          state.due.set(k, t + FIRST)
          onPress(k)
        } else if (REPEATS.has(k) && t >= state.due.get(k)) {
          state.due.set(k, t + NEXT)
          onPress(k)
        }
      }
      state.down = now
    }
  }

  const sync = () => {
    const there = pads()
    for (const i of known.keys()) if (!there.some((p) => p.index === i)) known.delete(i)
    cancelAnimationFrame(raf)
    if (there.length) raf = requestAnimationFrame(tick)
    onPad(there.length > 0)
  }
  window.addEventListener('gamepadconnected', sync)
  window.addEventListener('gamepaddisconnected', sync)
  if (pads().length) sync()
  return () => {
    window.removeEventListener('gamepadconnected', sync)
    window.removeEventListener('gamepaddisconnected', sync)
    cancelAnimationFrame(raf)
  }
}
