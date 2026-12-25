// The miniatures. All of them are made up, and none is a real place. What changes with the résumé is how many
// buildings, made objects and boards there are, which one is lit, and which building has its door lamp on.
import { kit, ring, GROUND } from './solids'
import { mix } from './colour'

const CREAM = '#eadfc8', SLATE = '#46596a', BLUE = '#7f9db3', STONE = '#a9b4ba', BRICK = '#a8604a', OCHRE = '#d3a862', SAGE = '#8ba08a'
const DARK = '#2b3b48', LIT = '#ffdc8c'
const PATH = '#c3d2de'

// how large each miniature stands in the glass
const SCALE = { about: 1.17, more: 1.1, work: 1.08, projects: 1, skills: 1.04, education: 1.12, contact: 1.06 }

export function buildScene(stop, open, snow, colors, rtl) {
  const things = [], floor = [], ledges = [], hills = []
  const scale = SCALE[stop.kind]
  const { roof, pine, wood, brass } = colors
  const trunk = mix(wood, '#2a1a10', 0.35)
  // lamps, posts and rails
  const iron = mix(colors.room, '#0b1218', 0.35)

  const add = (at, make) => {
    const k = kit(snow)
    make(k)
    things.push({ ...at, parts: k.parts })
  }
  const shade = (x, z, rx, rz, a = 0.24) => floor.push({ p: ring(x + rx * 0.42, z - rz * 0.18, rx, rz), shadow: a })
  // where a flake stops: the top of something, given in globe units
  const ledge = (x, z, w, d, h) => ledges.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h].map((v) => v * scale).map((v, i) => (i === 4 ? v + GROUND : v)))
  const tree = (x, z, h, lead) => {
    shade(x, z, h * 0.32, h * 0.13)
    add({ x, z, lead, rot: x * 5 }, (k) => k.pine(h, pine, trunk))
    ledge(x, z, h * 0.3, h * 0.3, h * 0.45)
  }
  const track = (pts, c = PATH) => floor.push({ p: pts.map(([x, z]) => [x, 0.001, z]), c })
  const steps = (list) => list.forEach(([x, z], i) => floor.push({ p: ring(x + (i % 2 ? 0.018 : -0.018), z, 0.014, 0.02, 10), c: '#a9bfcf' }))

  if (stop.kind === 'about') {
    hills.push([-0.45, 0.5, 0.2, 0.25], [0.42, 0.62, 0.27, 0.42])
    tree(-0.52, -0.26, 0.78)
    tree(0.5, -0.34, 0.92)
    tree(0.62, 0.1, 0.5)
    shade(0, -0.04, 0.46, 0.24, 0.28)
    track([[-0.035, 0.2], [0.06, 0.2], [0.1, 0.42], [0.02, 0.62], [0.08, 0.9], [-0.12, 0.9], [-0.13, 0.62], [-0.03, 0.42]])
    ledge(-0.03, -0.02, 0.62, 0.5, 0.42)
    add({ x: -0.03, z: -0.03, rot: 0.42 }, (k) => {
      k.box(0.17, 0.3, -0.09, 0.085, 0.31, 0.085, BRICK)
      k.cap(0.17, 0.61, -0.09, 0.1, 0.1)
      k.box(0, 0, 0, 0.6, 0.028, 0.45, STONE)
      k.box(0, 0.028, 0, 0.56, 0.262, 0.4, CREAM)
      k.pane(-0.28, 0.12, 0.0, 0.1, 0.1, SLATE, { side: true, bars: '#f6efe0' })
      k.pane(-0.15, 0.105, 0.2, 0.12, 0.115, SLATE, { bars: '#f6efe0' })
      k.pane(0.17, 0.105, 0.2, 0.12, 0.115, LIT, { bars: '#f6efe0', glow: true })
      k.pane(0.01, 0.028, 0.2, 0.1, 0.18, pine)
      k.pane(0.04, 0.115, 0.206, 0.014, 0.014, brass)
      k.roof(0, 0.29, 0, 0.56, 0.24, 0.4, roof, CREAM, 'x', 0.05, 1)
      k.box(0.01, 0, 0.25, 0.15, 0.02, 0.09, STONE)
      k.cap(0.01, 0.02, 0.25, 0.14, 0.08, 0.4)
      // a small roof over the door
      k.slab([-0.07, 0.262, 0.2], [0.09, 0.262, 0.2], [0.09, 0.235, 0.29], [-0.07, 0.235, 0.29], 0.014, roof)
      k.drift([-0.07, 0.262, 0.2], [0.09, 0.262, 0.2], [0.09, 0.235, 0.29], [-0.07, 0.235, 0.29], 1, 0.9)
    })
    floor.push({ p: ring(0.2, 0.3, 0.17, 0.09), c: 'rgba(255,214,130,.38)' })
    // logs beside the wall
    add({ x: -0.44, z: 0.14, rot: 0.42 }, (k) => {
      for (const [x, y] of [[-0.05, 0], [0, 0], [0.05, 0], [-0.025, 0.043], [0.025, 0.043]]) {
        const p = Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * 6.283) * 0.025, y + 0.025 + Math.sin((i / 8) * 6.283) * 0.025])
        k.plank(p, 0.06, 0.12, wood)
        k.plank(p.map(([a, b]) => [x + (a - x) * 0.55, y + 0.025 + (b - y - 0.025) * 0.55]), 0.062, 0.001, OCHRE)
      }
      k.cap(0, 0.09, 0, 0.08, 0.11, 0.8)
    })
  }

  if (stop.kind === 'more') {
    hills.push([-0.2, 0.75, 0.34, 0.2], [0.55, 0.5, 0.24, 0.45])
    tree(-0.62, -0.22, 0.66)
    tree(0.36, -0.48, 0.7)
    tree(0.58, -0.36, 0.92)
    // the path goes through the gate and on over the rise
    track([[-0.16, 0.9], [0.16, 0.9], [0.1, 0.5], [0.12, 0.12], [0.2, -0.16], [0.12, -0.42], [-0.02, -0.68], [-0.08, -0.68], [0, -0.4], [0.02, -0.14], [-0.1, 0.12], [-0.12, 0.5]])
    steps([[0, 0.62], [0.01, 0.52], [-0.01, 0.42], [0, 0.32], [0.01, 0.2], [0.05, 0.06], [0.08, -0.06], [0.1, -0.2], [0.07, -0.33]])
    const fence = (x0, x1, z) => {
      const n = Math.max(2, Math.round((x1 - x0) / 0.085))
      shade((x0 + x1) / 2, z - 0.02, (x1 - x0) / 2, 0.05, 0.16)
      add({ x: (x0 + x1) / 2, z }, (k) => {
        const w = x1 - x0
        k.box(0, 0.09, -0.015, w, 0.022, 0.014, STONE)
        k.box(0, 0.19, -0.015, w, 0.022, 0.014, STONE)
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + ((i + 0.5) / n) * w
          k.plank([[x - 0.022, 0], [x + 0.022, 0], [x + 0.022, 0.25], [x, 0.285], [x - 0.022, 0.25]], 0.01, 0.014, CREAM)
          k.box(x, 0.268, 0.004, 0.03, 0.006 + 0.022 * snow, 0.022, '#snow')
        }
      })
    }
    fence(-0.76, -0.2, 0)
    fence(0.3, 0.74, 0)
    for (const x of [-0.17, 0.25])
      add({ x, z: 0.01 }, (k) => {
        k.box(0, 0, 0, 0.055, 0.4, 0.055, wood)
        k.cap(0, 0.4, 0, 0.075, 0.075, 1.2)
      })
    ledge(-0.17, 0, 0.06, 0.06, 0.42)
    // the gate itself, swung open towards us
    add({ x: -0.15, z: 0.03, rot: -1.02, lead: 0.12 }, (k) => {
      for (let i = 0; i < 4; i++) {
        const x = 0.045 + i * 0.09
        k.plank([[x - 0.026, 0.04], [x + 0.026, 0.04], [x + 0.026, 0.27 + Math.sin(i + 0.5) * 0.02], [x, 0.31 + Math.sin(i + 0.5) * 0.02], [x - 0.026, 0.27 + Math.sin(i + 0.5) * 0.02]], 0.01, 0.014, roof)
      }
      k.box(0.18, 0.09, 0.018, 0.36, 0.026, 0.012, mix(roof, '#ffffff', 0.12))
      k.box(0.18, 0.2, 0.018, 0.36, 0.026, 0.012, mix(roof, '#ffffff', 0.12))
      k.box(0.18, 0.226, 0.018, 0.35, 0.004 + 0.018 * snow, 0.02, '#snow')
    })
    shade(0.5, 0.34, 0.2, 0.07)
    ledge(0.48, 0.34, 0.34, 0.14, 0.12)
    add({ x: 0.5, z: 0.34, rot: -0.34 }, (k) => {
      for (const x of [-0.14, 0.14]) {
        k.box(x, 0, -0.06, 0.02, 0.25, 0.02, iron)
        k.box(x, 0, 0.05, 0.02, 0.11, 0.02, iron)
      }
      for (let i = 0; i < 2; i++) k.box(0, 0.155 + i * 0.055, -0.045, 0.36, 0.036, 0.014, wood)
      k.box(0, 0.25, -0.045, 0.35, 0.005 + 0.02 * snow, 0.026, '#snow')
      k.box(0, 0.105, 0, 0.36, 0.018, 0.13, wood)
      k.cap(0, 0.123, 0.004, 0.34, 0.115, 1)
    })
  }

  if (stop.kind === 'work') {
    const n = stop.entries.length
    const s = [0, 1.72, 1.5, 1.34, 1.16, 1.02][n]
    const gap = 0.272 * s * (n < 3 ? 1.12 : 1)
    hills.push([-0.4, 0.6, 0.3, 0.22], [0.5, 0.55, 0.22, 0.4])
    if (n < 5) {
      const far = Math.min(0.68, (gap * n) / 2 + 0.1)
      tree(-far, -0.2, n < 3 ? 0.76 : 0.56)
      tree(far, -0.26, n < 3 ? 0.9 : 0.66)
      if (n < 3) tree(-far - 0.1, 0.12, 0.42)
    } else {
      tree(-0.42, -0.58, 0.62)
      tree(0.16, -0.62, 0.74)
      tree(0.46, -0.55, 0.6)
    }
    // the street and its kerb
    const bend = (x) => 0.33 - x * x * 0.18
    const row = (d) => Array.from({ length: 15 }, (_, i) => [-0.86 + (i / 14) * 1.72, bend(-0.86 + (i / 14) * 1.72) + d])
    track([...row(0), ...row(0.2).reverse()], '#b4c6d4')
    track([...row(0.02), ...row(0.18).reverse()], '#c6d5e0')
    floor.push({ p: row(0.09).concat(row(0.1).reverse()).map(([x, z]) => [x, 0.002, z]), c: '#aabfce' })
    stop.entries.forEach((e, i) => {
      const at = rtl ? n - 1 - i : i
      const x = (at - (n - 1) / 2) * gap
      const z = -0.12 + x * x * 0.1
      const lit = open === e.n
      shade(x, z, 0.16 * s, 0.13 * s, 0.26)
      track([[x - 0.03 * s, z + 0.12 * s], [x + 0.03 * s, z + 0.12 * s], [x + 0.04 * s, bend(x) + 0.02], [x - 0.04 * s, bend(x) + 0.02]], '#c6d5e0')
      ledge(x, z, 0.22 * s, 0.2 * s, 0.42 * s)
      if (lit) floor.push({ p: ring(x, z + 0.2 * s, 0.13 * s, 0.07 * s), c: 'rgba(255,214,130,.42)' })
      add({ x, z, s, rot: -x * 0.35 + 0.14 }, (k) => building(k, (e.n + Math.floor(e.n / 5) * 2 + (n === 1 ? 1 : 0)) % 5, lit, e.now))
    })
  }

  // the houses of the street. `on` is the entry that is open on the tag, `now` a job without an end date
  function building(k, type, on, now) {
    const glass = on ? LIT : SLATE
    const win = (x, y, z, w = 0.045, h = 0.06, side) => k.pane(x, y, z, w, h, glass, { bars: '#f6efe0', glow: on, side })
    const door = (x, z, c) => {
      k.pane(x, 0, z, 0.058, 0.108, c)
      k.pane(x + 0.018, 0.05, z + 0.004, 0.009, 0.009, brass)
      // the lamp beside every door, burning only where the work goes on
      const lx = x + 0.052
      k.rod([lx, 0.128, z], [lx, 0.128, z + 0.03], 0.007, iron)
      k.box(lx, 0.094, z + 0.03, 0.02, 0.03, 0.02, now ? '#fff1c4' : DARK)
      if (now) k.glow(lx, 0.11, z + 0.04, 0.13, 0.95, '#ffc35c')
    }
    if (type === 0) {
      k.box(0, 0, 0, 0.21, 0.3, 0.2, BLUE)
      win(-0.045, 0.19, 0.1)
      win(0.045, 0.19, 0.1)
      win(-0.045, 0.05, 0.1)
      win(-0.105, 0.17, 0, 0.05, 0.06, true)
      k.roof(0, 0.3, 0, 0.21, 0.16, 0.2, roof, BLUE, 'z', 0.024, 1)
      win(0, 0.33, 0.1, 0.036, 0.04)
      door(0.035, 0.1, CREAM)
    } else if (type === 1) {
      k.box(0, 0, 0, 0.23, 0.2, 0.2, CREAM)
      win(-0.115, 0.07, 0, 0.055, 0.06, true)
      k.pane(-0.045, 0.045, 0.1, 0.1, 0.08, glass, { bars: wood, glow: on })
      door(0.06, 0.1, wood)
      k.box(0.06, 0.24, -0.04, 0.04, 0.17, 0.04, BRICK)
      k.cap(0.06, 0.41, -0.04, 0.05, 0.05)
      k.roof(0, 0.2, 0, 0.23, 0.15, 0.2, SLATE, CREAM, 'x', 0.026, 2)
      for (let i = 0; i < 5; i++) {
        const a = -0.11 + i * 0.026, b = a + 0.026
        k.slab([a, 0.166, 0.1], [b, 0.166, 0.1], [b, 0.136, 0.15], [a, 0.136, 0.15], 0.006, i % 2 ? CREAM : roof)
      }
    } else if (type === 2) {
      k.box(0, 0, 0, 0.21, 0.42, 0.19, BRICK)
      for (const y of [0.17, 0.29]) for (const x of [-0.06, 0, 0.06]) win(x, y, 0.095, 0.036, 0.062)
      win(-0.105, 0.29, 0, 0.05, 0.062, true)
      win(-0.055, 0.045, 0.095, 0.05, 0.062)
      door(0.035, 0.095, pine)
      k.box(0, 0.405, 0, 0.235, 0.034, 0.215, CREAM)
      k.cap(0, 0.439, 0, 0.22, 0.2, 1.1)
    } else if (type === 3) {
      k.box(0, 0, 0, 0.22, 0.25, 0.2, OCHRE)
      win(-0.055, 0.14, 0.1)
      win(0.055, 0.14, 0.1)
      win(-0.055, 0.03, 0.1)
      win(-0.11, 0.1, 0, 0.05, 0.06, true)
      door(0.035, 0.1, SLATE)
      k.turn(0, 0.25, 0, [[0.176, 0], [0, 0.17]], pine, 4, Math.PI / 4)
      k.turn(0, 0.25 + 0.17 * (0.5 - 0.3 * snow), 0, [[0.176 * (0.54 + 0.3 * snow), 0], [0, 0.17 * (0.54 + 0.3 * snow) + 0.012]], '#snow', 4, Math.PI / 4)
    } else {
      k.box(0, 0, 0, 0.22, 0.27, 0.2, SAGE)
      win(-0.05, 0.16, 0.1, 0.05, 0.062)
      win(0.05, 0.16, 0.1, 0.05, 0.062)
      win(-0.055, 0.04, 0.1, 0.05, 0.062)
      win(-0.11, 0.1, 0, 0.05, 0.06, true)
      door(0.035, 0.1, roof)
      k.box(-0.06, 0.3, -0.03, 0.036, 0.15, 0.036, BRICK)
      k.cap(-0.06, 0.45, -0.03, 0.046, 0.046)
      k.roof(0, 0.27, 0, 0.22, 0.13, 0.2, roof, SAGE, 'x', 0.026, 4)
    }
  }

  if (stop.kind === 'projects') {
    const n = stop.entries.length
    hills.push([-0.5, 0.5, 0.24, 0.35], [0.3, 0.75, 0.3, 0.2])
    tree(-0.62, -0.42, 0.72)
    tree(0.66, -0.32, 0.6)
    shade(0, 0, 0.62, 0.22, 0.26)
    ledge(0, 0, 1.16, 0.5, 0.78)
    add({ z: 0, lead: -0.3 }, (k) => {
      for (const x of [-0.53, 0.53]) k.box(x, 0, -0.17, 0.034, 0.8, 0.034, wood)
      k.box(0, 0.3, -0.17, 1.03, 0.03, 0.02, wood)
    })
    add({ z: 0.02 }, (k) => {
      for (const x of [-0.42, 0.42]) for (const z of [-0.1, 0.1]) k.box(x, 0, z, 0.036, 0.25, 0.036, trunk)
      k.box(0, 0.09, 0, 0.84, 0.02, 0.16, mix(wood, '#ffffff', 0.08))
      // boxes and planks kept under the bench
      k.box(-0.24, 0.11, 0, 0.16, 0.08, 0.12, OCHRE)
      k.box(0.22, 0.11, 0, 0.22, 0.02, 0.12, CREAM)
      k.box(0.24, 0.13, 0, 0.2, 0.02, 0.11, OCHRE)
      k.box(0, 0.25, 0, 0.98, 0.035, 0.3, mix(wood, '#ffffff', 0.2), mix(wood, '#ffffff', 0.32))
    })
    const gap = n > 1 ? Math.min(0.24, 0.8 / (n - 1)) : 0
    let last = -1
    stop.entries.forEach((e, i) => {
      const x = ((rtl ? n - 1 - i : i) - (n - 1) / 2) * gap
      const on = open === e.n
      let what = e.seed % MADE.length
      if (what === last) what = (what + 1) % MADE.length
      last = what
      const pair = [[roof, CREAM], [brass, SLATE], [pine, brass], [BLUE, roof], [CREAM, pine]][(e.seed >>> 5) % 5]
      add({ x, z: 0.06, y: 0.285, s: n < 3 ? 1.3 : 1.06, lead: 0.1, rot: 0.2 }, (k) => {
        if (on) k.turn(0, 0, 0, [[0.082, 0], [0.082, 0.022]], brass, 14)
        const j = kit(snow)
        MADE[what](j, pair[0], pair[1], { wood, brass, iron })
        // the one that is open on the tag stands on a turntable
        for (const f of j.parts) f.p = f.p.map((p) => [p[0], p[1] + (on ? 0.022 : 0), p[2]])
        k.parts.push(...j.parts)
      })
      if (on) {
        floor.push({ p: ring(x, 0.3, 0.16, 0.07), c: 'rgba(255,214,130,.36)' })
        add({ x, z: 0.06, lead: 0.2 }, (k) => {
          k.rod([0, 0.72, 0], [0, 0.55, 0], 0.007, iron)
          k.turn(0, 0.512, 0, [[0.05, 0], [0.012, 0.05]], roof, 10)
          k.glow(0, 0.5, 0, 0.24, 0.85)
        })
      }
    })
    add({ z: 0, lead: 0.5 }, (k) => {
      for (const x of [-0.53, 0.53]) k.box(x, 0, 0.23, 0.034, 0.66, 0.034, wood)
      const m = 11, w = 1.2
      for (let i = 0; i < m; i++) {
        const a = -w / 2 + (i / m) * w, b = a + w / m, c = i % 2 ? CREAM : roof
        k.slab([a, 0.82, -0.22], [b, 0.82, -0.22], [b, 0.68, 0.28], [a, 0.68, 0.28], 0.012, c)
        const q = (a + b) / 2
        k.plank([[a, 0.672], [a, 0.63], [a + 0.02, 0.612], [q, 0.604], [b - 0.02, 0.612], [b, 0.63], [b, 0.672]], 0.281, 0.006, c)
      }
      k.drift([-w / 2, 0.82, -0.22], [w / 2, 0.82, -0.22], [w / 2, 0.68, 0.28], [-w / 2, 0.68, 0.28], 3, 0.74)
    })
    add({ x: 0.6, z: 0.36, rot: 0.3 }, (k) => {
      k.turn(0, 0, 0, [[0.07, 0], [0.085, 0.07], [0.085, 0.1], [0.072, 0.17]], [wood, brass, wood], 12)
      k.turn(0, 0.17, 0, [[0.07, 0], [0.05, 0.014 + 0.024 * snow]], '#snow', 12)
    })
    shade(0.6, 0.36, 0.09, 0.05)
  }

  if (stop.kind === 'skills') {
    hills.push([-0.35, 0.6, 0.22, 0.42], [0.45, 0.6, 0.32, 0.22])
    tree(-0.6, -0.36, 0.7)
    tree(0.52, -0.5, 0.62)
    tree(0.7, -0.2, 0.44)
    // two tracks that cross under the post
    track([[-0.9, 0.12], [-0.4, 0.05], [0, -0.02], [0.4, -0.12], [0.8, -0.3], [0.86, -0.18], [0.42, 0.02], [0.02, 0.14], [-0.4, 0.22], [-0.88, 0.3]], '#bccdda')
    track([[-0.3, -0.72], [-0.18, -0.74], [-0.02, -0.2], [0.12, 0.1], [0.28, 0.5], [0.4, 0.82], [0.12, 0.92], [0.08, 0.5], [-0.05, 0.12], [-0.16, -0.2]], '#bccdda')
    steps([[0.2, 0.66], [0.17, 0.56], [0.14, 0.46], [0.11, 0.36]])
    const n = stop.entries.length
    const top = 0.86, h = n > 4 ? 0.108 : 0.13, step = h + 0.018
    shade(0, 0, 0.18, 0.06, 0.26)
    add({ x: 0, z: 0 }, (k) => {
      k.box(0, 0, 0, 0.056, top + 0.06, 0.056, wood)
      k.cap(0, top + 0.06, 0, 0.076, 0.076, 1.4)
      k.turn(0, 0, 0, [[0.11, 0], [0.06, 0.03 + 0.02 * snow]], '#snow', 12)
    })
    stop.entries.forEach((e, i) => {
      const dir = (i % 2 ? -1 : 1) * (rtl ? -1 : 1)
      const y = top - (i + 1) * step + 0.02
      const on = open === e.n
      const l = 0.46, a = -0.09, c = on ? brass : [mix(wood, '#ffffff', 0.3), mix(wood, '#ffffff', 0.18)][i % 2]
      add({ x: 0, z: 0, lead: 0.1 + i * 0.001, rot: [-0.16, 0.2, 0.1, -0.12, -0.2, 0.14][i] }, (k) => {
        const pts = [[a, y], [l, y], [l + 0.075, y + h / 2], [l, y + h], [a, y + h]].map(([x, v]) => [x * dir, v])
        k.plank(pts, 0.056, 0.026, c)
        k.box(((l + a) / 2) * dir, y + h, 0.043, l - a, 0.005 + 0.024 * snow, 0.034, '#snow')
        k.word(String(e.n + 1), ((l + a) / 2 + 0.04) * dir, y + h / 2, 0.06, h * 0.82, on ? '#2a1c08' : '#fbf3e4')
        k.pane(0, y + h / 2 - 0.006, 0.056, 0.012, 0.012, iron)
      })
      ledge(dir * 0.25, 0.04, 0.5, 0.05, y + h)
    })
    // a milestone, with nothing written on it
    shade(-0.34, 0.4, 0.07, 0.04)
    add({ x: -0.36, z: 0.42, rot: 0.3 }, (k) => {
      k.plank([[-0.055, 0], [0.055, 0], [0.055, 0.1], [0.036, 0.138], [0, 0.152], [-0.036, 0.138], [-0.055, 0.1]], 0.03, 0.06, STONE)
      k.cap(0, 0.142, 0, 0.074, 0.05, 1)
    })
  }

  if (stop.kind === 'education') {
    hills.push([-0.3, 0.7, 0.2, 0.36], [0.6, 0.45, 0.3, 0.2])
    shade(0, -0.06, 0.46, 0.22, 0.28)
    ledge(0, -0.08, 0.76, 0.42, 0.4)
    track([[-0.07, 0.2], [0.07, 0.2], [0.12, 0.5], [0.16, 0.9], [-0.16, 0.9], [-0.12, 0.5]])
    steps([[0.02, 0.76], [0, 0.66], [0.02, 0.56], [0, 0.46], [0.01, 0.36]])
    for (const [x, z, h, seed] of [[-0.55, 0.04, 0.64, 11], [0.55, -0.14, 0.74, 29]]) {
      shade(x, z, 0.2, 0.06, 0.2)
      add({ x, z, rot: 0.4 }, (k) => {
        k.turn(0, 0, 0, [[0.1, 0], [0.045, 0.02 + 0.02 * snow]], '#snow', 10)
        k.bare(h, seed, trunk)
      })
    }
    add({ x: 0, z: -0.08, rot: 0.12 }, (k) => {
      k.box(0, 0, 0, 0.74, 0.03, 0.4, STONE)
      k.box(0, 0.03, 0, 0.7, 0.25, 0.36, BRICK)
      k.pane(-0.35, 0.11, 0, 0.13, 0.11, LIT, { side: true, bars: '#f6efe0' })
      for (const x of [-0.27, -0.165, 0.165, 0.27]) k.pane(x, 0.105, 0.18, 0.075, 0.125, LIT, { bars: '#f6efe0' })
      k.roof(0, 0.28, 0, 0.7, 0.19, 0.36, SLATE, BRICK, 'x', 0.04, 5)
      // the open frame on the ridge, with the bell in it
      k.box(0, 0.44, 0, 0.15, 0.05, 0.13, CREAM)
      for (const x of [-0.06, 0.06]) k.box(x, 0.49, -0.045, 0.018, 0.14, 0.018, CREAM)
      k.rod([0, 0.62, 0], [0, 0.6, 0], 0.012, iron)
      k.turn(0, 0.51, 0, [[0.046, 0], [0.038, 0.02], [0.03, 0.062], [0.018, 0.085]], brass, 12)
      k.turn(0, 0.502, 0, [[0.011, 0], [0.011, 0.012]], iron, 6)
      for (const x of [-0.06, 0.06]) k.box(x, 0.49, 0.045, 0.018, 0.14, 0.018, CREAM)
      k.roof(0, 0.63, 0, 0.14, 0.06, 0.11, SLATE, CREAM, 'x', 0.022, 2)
      // the porch
      k.box(0, 0, 0.23, 0.22, 0.25, 0.12, CREAM)
      k.pane(-0.001, 0.02, 0.29, 0.12, 0.175, pine)
      k.pane(-0.001, 0.02, 0.292, 0.006, 0.175, CREAM)
      k.pane(-0.018, 0.1, 0.296, 0.01, 0.016, brass)
      k.pane(0.018, 0.1, 0.296, 0.01, 0.016, brass)
      k.roof(0, 0.25, 0.23, 0.22, 0.11, 0.12, roof, CREAM, 'z', 0.026, 1)
      k.box(0, 0, 0.33, 0.24, 0.022, 0.08, STONE)
      k.cap(0, 0.022, 0.33, 0.23, 0.07, 0.4)
    })
    for (const side of [-1, 1])
      add({ x: side * 0.38, z: 0.46 }, (k) => {
        for (const x of [-0.2, -0.066, 0.066, 0.2]) k.box(x, 0, 0, 0.02, 0.13, 0.02, wood)
        k.box(0, 0.075, 0.012, 0.42, 0.018, 0.01, wood)
        k.box(0, 0.115, 0.012, 0.42, 0.018, 0.01, wood)
        k.box(0, 0.133, 0.008, 0.43, 0.004 + 0.02 * snow, 0.024, '#snow')
      })
  }

  if (stop.kind === 'contact') {
    hills.push([-0.5, 0.55, 0.3, 0.22], [0.35, 0.7, 0.22, 0.42])
    tree(-0.6, -0.34, 0.82)
    tree(-0.34, -0.55, 0.6)
    tree(0.64, -0.3, 0.68)
    floor.push({ p: ring(0.06, 0.12, 0.6, 0.32, 30), c: 'rgba(255,220,150,.22)' })
    floor.push({ p: ring(0.06, 0.12, 0.4, 0.21, 30), c: 'rgba(255,220,150,.3)' })
    track([[-0.2, 0.22], [0.1, 0.22], [0.24, 0.46], [0.42, 0.8], [0.1, 0.9], [0, 0.6]], '#c8d5de')
    steps([[0.24, 0.78], [0.2, 0.68], [0.15, 0.58], [0.1, 0.48], [0.04, 0.38]])
    shade(0.34, -0.06, 0.08, 0.04, 0.24)
    shade(-0.08, 0.08, 0.2, 0.1, 0.28)
    // the lamp-post, leaning over the box
    add({ x: 0.34, z: -0.06 }, (k) => {
      k.turn(0, 0, 0, [[0.055, 0], [0.05, 0.05], [0.024, 0.08], [0.018, 0.94]], iron, 8)
      k.turn(0, 0.02, 0, [[0.09, 0], [0.056, 0.03 + 0.02 * snow]], '#snow', 10)
      const arm = Array.from({ length: 9 }, (_, i) => [-0.24 * (1 - Math.cos((i / 8) * 1.57)), 0.93 + 0.09 * Math.sin((i / 8) * 1.57), 0])
      for (let i = 0; i < 8; i++) k.rod(arm[i], arm[i + 1], 0.02, iron)
      k.rime(arm[4], arm[8], 0.02)
      k.rod([-0.24, 1.02, 0], [-0.24, 0.95, 0], 0.01, iron)
      k.glow(-0.24, 0.85, 0, 0.44, 0.75)
      k.turn(-0.24, 0.8, 0, [[0.034, 0], [0.046, 0.08]], '#fff0c2', 6)
      k.turn(-0.24, 0.88, 0, [[0.066, 0], [0.016, 0.055]], iron, 6)
      k.turn(-0.24, 0.9, 0, [[0.045, 0], [0.012, 0.04 + 0.015 * snow]], '#snow', 6)
      k.glow(-0.24, 0.84, 0.05, 0.13, 0.9, '#fff3cf')
    })
    ledge(-0.1, 0.08, 0.32, 0.26, 0.56)
    add({ x: -0.1, z: 0.08, rot: 0.34 }, (k) => {
      k.box(0, 0, 0, 0.07, 0.24, 0.07, wood)
      k.turn(0, 0, 0, [[0.12, 0], [0.06, 0.03 + 0.02 * snow]], '#snow', 12)
      k.box(0, 0.22, 0, 0.2, 0.024, 0.18, wood)
      const arch = (w, y, h, lift = 0) => [[-w, y], [w, y], [w, y + h], [w * 0.86, y + h + 0.045 + lift], [w * 0.5, y + h + 0.078 + lift], [0, y + h + 0.09 + lift], [-w * 0.5, y + h + 0.078 + lift], [-w * 0.86, y + h + 0.045 + lift], [-w, y + h]]
      k.plank(arch(0.155, 0.244, 0.2), 0.13, 0.26, roof)
      k.pane(0, 0.4, 0.13, 0.2, 0.026, '#3a1512')
      // a letter on its way in
      k.plank([[-0.055, 0.41], [0.06, 0.414], [0.057, 0.468], [-0.058, 0.464]], 0.15, 0.004, '#fbf6ea')
      k.plank([[0.032, 0.438], [0.05, 0.438], [0.05, 0.458], [0.032, 0.458]], 0.152, 0.002, BLUE)
      k.pane(0, 0.434, 0.13, 0.23, 0.014, mix(roof, '#ffffff', 0.18))
      k.pane(0, 0.275, 0.13, 0.2, 0.09, mix(roof, '#2a0d0a', 0.16))
      k.pane(0.07, 0.31, 0.135, 0.018, 0.018, brass)
      const t = 0.01 + 0.03 * snow
      k.plank([[-0.15, 0.462], [-0.138, 0.488], [-0.08, 0.522], [0, 0.534], [0.08, 0.522], [0.138, 0.488], [0.15, 0.462], [0.158, 0.468 + t], [0.09, 0.53 + t], [0, 0.544 + t], [-0.09, 0.53 + t], [-0.158, 0.468 + t]].reverse(), 0.138, 0.276, '#snow')
    })
  }

  return { things, floor, ledges, hills, scale }
}

// Small things on the bench. They stand for "something was made", never for what it was.
const MADE = [
  // a toy boat
  (k, a, b, { wood }) => {
    k.plank([[-0.05, 0], [0.05, 0], [0.078, 0.042], [-0.078, 0.042]], 0.03, 0.06, a)
    k.rod([0, 0.04, 0], [0, 0.2, 0], 0.008, wood)
    k.face([[0.008, 0.06, 0.002], [0.068, 0.066, 0.002], [0.008, 0.19, 0.002]], b, null, { both: true, n: [-0.3, 0.6, 0.6] })
    k.face([[-0.008, 0.06, 0.002], [-0.008, 0.16, 0.002], [-0.05, 0.066, 0.002]], b, null, { both: true, n: [0.4, 0.3, 0.6] })
  },
  // a nesting box
  (k, a, b, { iron }) => {
    k.box(0, 0, 0, 0.09, 0.11, 0.08, b)
    k.pane(0, 0.056, 0.04, 0.032, 0.032, iron)
    k.rod([0, 0.035, 0.04], [0, 0.035, 0.066], 0.008, iron)
    const t = 0.012
    k.face([[-0.045, 0.11, 0.04], [0.045, 0.11, 0.04], [0, 0.165, 0.04]], b, [0, 0.12, 0])
    k.slab([0, 0.178, -0.052], [0, 0.178, 0.056], [0.064, 0.105, 0.056], [0.064, 0.105, -0.052], t, a)
    k.slab([0, 0.178, -0.052], [0, 0.178, 0.056], [-0.064, 0.105, 0.056], [-0.064, 0.105, -0.052], t, a)
  },
  // a vase
  (k, a, b) => k.turn(0, 0, 0, [[0.03, 0], [0.058, 0.045], [0.056, 0.085], [0.026, 0.13], [0.024, 0.15], [0.036, 0.168]], [a, b, a, a, b], 12),
  // a spinning top
  (k, a, b, { wood }) => k.turn(0, 0, 0, [[0.006, 0], [0.066, 0.062], [0.066, 0.082], [0.022, 0.108], [0.01, 0.112], [0.01, 0.16]], [a, b, a, wood, wood], 14),
  // a stool
  (k, a, b) => {
    for (const [x, z] of [[-0.04, -0.03], [0.04, -0.03], [-0.045, 0.035], [0.045, 0.035]]) k.rod([x, 0, z], [x * 0.7, 0.11, z * 0.7], 0.014, b)
    k.turn(0, 0.11, 0, [[0.058, 0], [0.062, 0.012], [0.056, 0.026]], a, 14)
  },
  // a box with its lid open
  (k, a, b, { brass }) => {
    k.slab([-0.065, 0.165, -0.075], [0.065, 0.165, -0.075], [0.065, 0.078, -0.04], [-0.065, 0.078, -0.04], 0.01, b)
    k.box(0, 0, 0, 0.13, 0.08, 0.085, a, mix(a, '#0b1218', 0.55))
    k.pane(0, 0.045, 0.0425, 0.02, 0.022, brass)
  },
  // a wind wheel
  (k, a, b, { wood }) => {
    k.turn(0, 0, 0, [[0.034, 0], [0.028, 0.014]], wood, 10)
    k.rod([0, 0.01, 0], [0, 0.13, 0], 0.009, wood)
    for (let i = 0; i < 4; i++) {
      const q = 0.35 + (i * Math.PI) / 2, c = Math.cos(q), s = Math.sin(q)
      const p = (u, v) => [u * c - v * s, 0.135 + u * s + v * c, 0.012]
      k.face([p(0, 0), p(0.068, 0), p(0.046, 0.044)], i % 2 ? a : b, null, { both: true, n: [-0.3, 0.6, 0.5] })
      k.face([p(0, 0), p(0.046, 0.044), p(0.018, 0.03)], mix(i % 2 ? a : b, '#0b1218', 0.25), null, { both: true, n: [-0.3, 0.6, 0.5] })
    }
    k.turn(0, 0.129, 0.014, [[0.008, 0], [0.008, 0.012]], wood, 8)
  },
  // a little stack of blocks
  (k, a, b, { brass }) => {
    k.box(-0.032, 0, 0, 0.056, 0.056, 0.056, a)
    k.box(0.034, 0, 0.004, 0.056, 0.056, 0.056, b)
    k.box(0.002, 0.056, 0, 0.056, 0.056, 0.056, brass)
    k.turn(0.002, 0.112, 0, [[0.036, 0], [0, 0.05]], a, 4, Math.PI / 4)
  },
]
