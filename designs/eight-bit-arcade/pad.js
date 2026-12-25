// A gamepad's directional pad (or left stick) walks, its south button confirms, east goes back, start pauses.
const NAMES = { 0: 'go', 1: 'back', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }

const pads = () => {
  try {
    return [...(navigator.getGamepads?.() || [])].filter(Boolean)
  } catch {
    return [] // a frame may not be allowed to ask
  }
}

export function watchPads(onPad, onButton) {
  let raf = 0
  let down = new Set()
  const read = () => {
    raf = requestAnimationFrame(read)
    const now = new Set()
    for (const p of pads()) {
      p.buttons.forEach((b, i) => NAMES[i] && b.pressed && now.add(NAMES[i]))
      const [x = 0, y = 0] = p.axes
      if (Math.abs(x) > 0.5 && Math.abs(x) >= Math.abs(y)) now.add(x < 0 ? 'left' : 'right')
      else if (Math.abs(y) > 0.5) now.add(y < 0 ? 'up' : 'down')
    }
    const before = down
    down = now
    for (const k of before) if (!now.has(k)) onButton(k, false)
    for (const k of now) if (!before.has(k)) onButton(k, true)
  }
  const sync = () => {
    cancelAnimationFrame(raf)
    const any = pads().length > 0
    if (any) raf = requestAnimationFrame(read)
    onPad(any)
  }
  window.addEventListener('gamepadconnected', sync)
  window.addEventListener('gamepaddisconnected', sync)
  sync()
  return () => {
    window.removeEventListener('gamepadconnected', sync)
    window.removeEventListener('gamepaddisconnected', sync)
    cancelAnimationFrame(raf)
  }
}
