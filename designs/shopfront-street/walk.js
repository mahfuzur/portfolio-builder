// Moves the figure and lets the street pass. Everything here is in pixels along the street, measured from the end
// where it starts, so a street that begins at the right-hand corner needs no sums of its own.
const PACE = 1.05 // walking pace, in street widths of 320 a second
const STEP = 15 // how far the figure goes on one frame of its walk

export function createWalk({ stage, world, far, sky, near, figure, onStop, onSetOff }) {
  const rtl = getComputedStyle(world).direction === 'rtl'
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let unit = 1
  let wide = 1
  let length = 1
  let doors = [] // { x: where the figure stands, cam: where the street stands then }
  let x = 0
  let cam = 0
  let heading = 1
  let hold = 0
  let target = null // a place to walk to; the index of a door when it is one
  let aim = -1
  let haste = 1
  let wheel = 0
  let wheelIdle = 0
  let raf = 0
  let last = 0
  let at = -1
  let gone = 0
  let dead = false

  const measure = () => {
    const style = getComputedStyle(stage)
    unit = parseFloat(getComputedStyle(figure).width) / 120 || 1
    wide = stage.clientWidth
    length = world.offsetWidth
    const anchor = parseFloat(style.getPropertyValue('--anchor')) || 0.3
    const box = world.getBoundingClientRect()
    const scale = box.width / world.offsetWidth || 1
    doors = [...world.querySelectorAll('[data-door]')].map((el) => {
      const r = el.getBoundingClientRect()
      const px = (rtl ? box.right - r.right + r.width / 2 : r.left - box.left + r.width / 2) / scale
      const end = Math.max(0, length - wide)
      return { x: px, cam: el.dataset.door === '0' && el.dataset.corner ? 0 : Math.min(end, Math.max(0, px - anchor * wide)) }
    })
  }

  // between two doors the street moves in step with the figure
  const camera = (px) => {
    if (!doors.length) return 0
    if (px <= doors[0].x) return doors[0].cam
    for (let i = 1; i < doors.length; i++) {
      const [a, b] = [doors[i - 1], doors[i]]
      if (px <= b.x) return a.cam + ((b.cam - a.cam) * (px - a.x)) / (b.x - a.x || 1)
    }
    return doors[doors.length - 1].cam
  }

  const draw = () => {
    const s = rtl ? 1 : -1
    const calm = still.matches
    cam = camera(x)
    world.style.transform = `translate3d(${(s * cam).toFixed(2)}px,0,0)`
    near.style.transform = `translate3d(${(s * cam * (calm ? 1 : 1.5)).toFixed(2)}px,0,0)`
    const back = cam * (calm ? 1 : 1 / 3)
    for (const el of [far, sky]) {
      const tile = el.offsetWidth / 3 // three lengths are laid side by side; one is always spare
      el.style.transform = `translate3d(${(s * (back % tile)).toFixed(2)}px,0,0)`
    }
    figure.style.transform = `translate3d(${(-s * x).toFixed(2)}px,0,0) scaleX(${heading * -s})`
  }

  const pose = (k) => figure.dataset.k !== String(k) && (figure.dataset.k = k)

  const arrive = (i) => {
    at = i
    target = null
    aim = -1
    pose('facing')
    onStop(i)
  }

  // the next door the way the figure is going; one just passed still counts
  const doorAhead = (dir) => {
    const slack = 26 * unit
    if (dir > 0) {
      const i = doors.findIndex((d) => d.x > x - slack)
      return i < 0 ? doors.length - 1 : i
    }
    for (let i = doors.length - 1; i >= 0; i--) if (doors[i].x < x + slack) return i
    return 0
  }

  const frame = (now) => {
    raf = 0
    // the first frame may carry a time from just before the walk began
    const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000))
    last = now
    const pace = PACE * 320 * unit
    let dx = 0
    if (hold) {
      heading = hold
      dx = hold * pace * dt
    } else if (wheel) {
      heading = Math.sign(wheel)
      dx = heading * Math.min(Math.abs(wheel), Math.max(pace, Math.abs(wheel) * 4) * dt)
      wheel -= dx
      if (Math.abs(wheel) < 0.5) wheel = 0
    } else if (wheelIdle > now) {
      // the wheel may turn again: stand for a moment before choosing a door
    } else if (target === null && doors.length) {
      aim = doorAhead(heading)
      target = doors[aim].x
      haste = 1
    }
    if (!hold && !wheel && target !== null) {
      const left = target - x
      if (Math.abs(left) > 0.5) heading = Math.sign(left)
      const step = Math.min(Math.abs(left), pace * haste * dt * Math.min(1, 0.25 + Math.abs(left) / (50 * unit * haste)))
      dx = Math.sign(left) * step
      if (Math.abs(left) <= 0.6) {
        x = target
        draw()
        return arrive(aim)
      }
    }
    const first = doors[0]?.x ?? 0
    const end = doors[doors.length - 1]?.x ?? 0
    const nx = Math.min(end, Math.max(first, x + dx))
    if (dx && nx === x && (hold || wheel)) {
      // the end of the street
      hold = 0
      wheel = 0
      wheelIdle = 0
      draw()
      return arrive(dx > 0 ? doors.length - 1 : 0)
    }
    gone += Math.abs(nx - x)
    if (nx !== x) pose(still.matches ? 5 : Math.floor(gone / (STEP * unit)) % 6)
    x = nx
    draw()
    run()
  }
  const run = () => {
    if (!raf && !dead) raf = requestAnimationFrame(frame)
  }
  const setOff = () => {
    if (at >= 0) {
      at = -1
      onSetOff()
    }
    if (!raf) last = performance.now()
    run()
  }

  const api = {
    hold(dir) {
      if (dir === hold) return
      hold = dir
      wheel = 0
      if (dir) {
        target = null
        setOff()
      }
    },
    // Walks to a door. The further it is, the brisker the walk, so that no way is longer than about two seconds.
    to(i) {
      if (!doors[i]) return
      hold = 0
      wheel = 0
      wheelIdle = 0
      if (at === i) return onStop(i)
      aim = i
      target = doors[i].x
      haste = Math.max(1.15, Math.abs(target - x) / (PACE * 320 * unit * 1.6))
      setOff()
    },
    step(dir) {
      const from = at >= 0 ? at : aim >= 0 ? aim : doorAhead(-dir)
      api.to(Math.min(doors.length - 1, Math.max(0, from + dir)))
    },
    // True when the wheel moved the figure; false at the end of the street, where the page may have the turn.
    wheel(delta) {
      const dir = Math.sign(delta)
      if (!dir || !doors.length) return false
      if ((dir > 0 && x >= doors[doors.length - 1].x - 1) || (dir < 0 && x <= doors[0].x + 1)) return false
      if (Math.sign(wheel) !== dir) wheel = 0
      const most = 420 * unit
      wheel = Math.max(-most, Math.min(most, wheel + delta * 0.9))
      target = null
      hold = 0
      wheelIdle = performance.now() + 260
      setOff()
      return true
    },
    // The window changed size: stand at the same door.
    resize() {
      const i = at >= 0 ? at : aim >= 0 ? aim : 0
      measure()
      hold = 0
      wheel = 0
      x = doors[i]?.x ?? 0
      draw()
      if (doors.length) arrive(i)
    },
    place(i) {
      at = i
      api.resize()
    },
    pause() {
      hold = 0
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    },
    resume() {
      if (at < 0) setOff()
    },
    destroy() {
      dead = true
      if (raf) cancelAnimationFrame(raf)
    },
  }
  return api
}
