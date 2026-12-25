// Every line of the section is worked out here from a seed, so the same résumé always gives the same rock.
// Numbers are rounded, because the page is drawn once when it is built and checked again in the browser.
const r1 = (v) => Math.round(v * 10) / 10

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const line = (pts, close) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}${close ? 'z' : ''}`

// ---------------------------------------------------------------- the patterns, one tile each
export const TILE = { w: 280, h: 192 }

const TILES = {
  // sand: loose dots
  sandstone(rnd) {
    let d = ''
    for (let y = 6; y < TILE.h; y += 12)
      for (let x = 7; x < TILE.w; x += 14) if (rnd() > 0.12) d += `M${r1(x + (rnd() - 0.5) * 10)} ${r1(y + (rnd() - 0.5) * 8)}h.01`
    return [{ d, w: 2.1 }]
  },
  // shale: thin dashes along the bedding
  shale(rnd) {
    let d = ''
    for (let y = 6; y < TILE.h; y += 12) {
      let x = rnd() * 16
      while (x < TILE.w - 10) {
        const len = Math.min(12 + rnd() * 26, TILE.w - 3 - x)
        d += `M${r1(x)} ${r1(y + (rnd() - 0.5) * 2)}l${r1(len)} ${r1((rnd() - 0.5) * 1.6)}`
        x += len + 7 + rnd() * 9
      }
    }
    return [{ d, w: 1.2 }]
  },
  // mudstone: short lapping waves
  mudstone(rnd) {
    let d = ''
    for (let row = 0; row < 8; row++)
      for (let x = row % 2 ? 24 : 4; x < TILE.w - 24; x += 40) {
        const y = 12 + row * 24 + (rnd() - 0.5) * 5
        const x0 = x + (rnd() - 0.5) * 8
        d += `M${r1(x0)} ${r1(y)}q5 ${r1(-5 - rnd() * 2)} 10 0t10 0`
      }
    return [{ d, w: 1.3 }]
  },
  // limestone: courses of blocks
  limestone(rnd) {
    let d = ''
    for (let row = 0; row < 8; row++) {
      const y = row * 24 + 1
      const pts = [[0, y]]
      for (let x = 28; x < TILE.w; x += 28) pts.push([x, y + (rnd() - 0.5) * 2])
      d += line([...pts, [TILE.w, y]])
      for (let x = row % 2 ? 28 : 56; x < TILE.w + 1; x += 56) {
        const a = x - 4 + (rnd() - 0.5) * 8
        d += `M${r1(a)} ${y}l${r1((rnd() - 0.5) * 3)} 24`
      }
    }
    return [{ d, w: 1.1 }]
  },
  // conglomerate: rounded pebbles in sand
  conglomerate(rnd) {
    let d = ''
    let dots = ''
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 6; k++) {
        const cx = 26 + k * 46 + (row % 2) * 12 + (rnd() - 0.5) * 10
        const cy = 24 + row * 48 + (rnd() - 0.5) * 14
        const [rx, ry] = [5 + rnd() * 10, 4 + rnd() * 6]
        const turn = r1((rnd() - 0.5) * 40)
        if (cx + rx < TILE.w - 2) d += `M${r1(cx - rx)} ${r1(cy)}a${r1(rx)} ${r1(ry)} ${turn} 1 0 ${r1(2 * rx)} 0a${r1(rx)} ${r1(ry)} ${turn} 1 0 ${r1(-2 * rx)} 0`
        dots += `M${r1(cx + 20 + rnd() * 6 - 4)} ${r1(cy + 16 * (rnd() - 0.2))}h.01`
      }
    return [
      { d, w: 1.2 },
      { d: dots, w: 2 },
    ]
  },
  // siltstone: a row of dots, a row of dashes
  siltstone(rnd) {
    let dots = ''
    let d = ''
    for (let row = 0; row < 12; row++) {
      const y = 8 + row * 16
      for (let x = 8 + (row % 4) * 5; x < TILE.w - 16; x += row % 2 ? 11 : 30) {
        const at = `M${r1(x + (rnd() - 0.5) * 4)} ${r1(y + (rnd() - 0.5) * 2)}`
        if (row % 2) dots += `${at}h.01`
        else d += `${at}h${r1(12 + rnd() * 7)}`
      }
    }
    return [
      { d, w: 1.1 },
      { d: dots, w: 1.9 },
    ]
  },
  // the basement: crystals, drawn as crosses
  basement(rnd) {
    let d = ''
    for (let row = 0; row < 6; row++)
      for (let x = row % 2 ? 34 : 14; x < TILE.w - 8; x += 40) {
        const [cx, cy] = [x + (rnd() - 0.5) * 9, 16 + row * 32 + (rnd() - 0.5) * 8]
        const t = (rnd() - 0.5) * 0.5
        const [a, b] = [Math.cos(t) * 5.5, Math.sin(t) * 5.5]
        d += `M${r1(cx - a)} ${r1(cy - b)}L${r1(cx + a)} ${r1(cy + b)}M${r1(cx + b)} ${r1(cy - a)}L${r1(cx - b)} ${r1(cy + a)}`
      }
    return [{ d, w: 1.3 }]
  },
}
export const PATTERNS = Object.fromEntries(Object.entries(TILES).map(([name, make]) => [name, make(random(hash(name)))]))

// ---------------------------------------------------------------- where two beds meet
// Points across the bed: x in per cent, y in px within a strip EDGE high.
export const EDGE = 28
export function edge(kind, seed) {
  const rnd = random(hash(seed))
  const pts = []
  if (kind === 'overlap') {
    for (let k = 0; k <= 26; k++) pts.push([(k * 100) / 26, k % 2 ? 2 + rnd() * 4 : 22 + rnd() * 4])
  } else if (kind === 'break') {
    for (let k = 0; k <= 96; k++) pts.push([(k * 100) / 96, 14 + Math.sin((k / 96) * Math.PI * 14 + 1) * 8.5 + (rnd() - 0.5) * 1.6])
  } else {
    let y = 14
    for (let k = 0; k <= 44; k++) {
      y += (rnd() - 0.5) * 4.6 + (14 - y) * 0.18
      pts.push([(k * 100) / 44, y])
    }
  }
  return pts.map(([x, y]) => [Math.round(x * 100) / 100, r1(y)])
}
export const clip = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}px`).join(',')},100% 100%,0% 100%)`
export const contact = (pts) => `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}`

// ---------------------------------------------------------------- fossils, in a 120 by 120 box
// Each has one rib, vein, bone or segment for every letter of the project's name, within reason.
export const KINDS = ['Coiled shell', 'Leaf', 'Fish spine', 'Segmented shell']

export function fossil(kind, name) {
  const rnd = random(hash(name))
  const n = Math.min(26, Math.max(7, (name.match(/[\p{L}\p{N}]/gu) || []).length))
  if (kind === 0) {
    const turns = 3.1
    const at = (t) => 3 * Math.exp((t / turns) * Math.log(57 / 3)) // radius after t turns
    const spot = (t, k = 1) => {
      const a = t * Math.PI * 2 + 0.5
      return [58 + Math.cos(a) * at(t) * k, 62 + Math.sin(a) * at(t) * k]
    }
    const coil = []
    for (let t = 0; t <= turns + 0.001; t += 1 / 36) coil.push(spot(t))
    const outer = []
    for (let t = turns - 1; t <= turns + 0.001; t += 1 / 36) outer.push(spot(t))
    let ribs = ''
    for (let k = 0; k < n; k++) {
      const t = turns - 0.02 - (k * 1.75) / n
      const inner = at(Math.max(0, t - 1)) / at(t)
      const [a, b, c] = [spot(t, 0.97), spot(t - 0.018, (1 + inner) / 2), spot(t + 0.01, inner * 1.06)]
      ribs += `M${r1(a[0])} ${r1(a[1])}Q${r1(b[0])} ${r1(b[1])} ${r1(c[0])} ${r1(c[1])}`
    }
    const mouth = `M${spot(turns).map(r1).join(' ')}L${spot(turns - 1).map(r1).join(' ')}`
    return { body: line(outer, true), lines: line(coil) + mouth, fine: ribs }
  }
  if (kind === 1) {
    const lean = 8 + rnd() * 8
    const mid = (t) => [60 + Math.sin(t * 2.6) * lean - lean / 2, 8 + t * 88]
    const wide = (t) => Math.sin(Math.min(1, t * 1.02) ** 0.85 * Math.PI) * 31
    const left = []
    const right = []
    for (let k = 0; k <= 24; k++) {
      const [x, y] = mid(k / 24)
      const w = wide(k / 24)
      left.push([x - w, y + w * 0.12])
      right.unshift([x + w, y + w * 0.12])
    }
    const pairs = Math.max(4, Math.round(n / 2))
    let veins = ''
    for (let k = 0; k < pairs; k++) {
      const t = 0.2 + (k * 0.7) / pairs
      const [x, y] = mid(t)
      for (const side of [-1, 1]) {
        if (side === 1 && k === pairs - 1 && n % 2) continue
        const up = Math.max(0.03, t - 0.13)
        const w = wide(up) * 0.9
        veins += `M${r1(x)} ${r1(y)}Q${r1(x + side * w * 0.6)} ${r1(y - 3)} ${r1(mid(up)[0] + side * w)} ${r1(mid(up)[1] + 2)}`
      }
    }
    const rib = []
    for (let k = 0; k <= 14; k++) rib.push(mid((k / 14) * 1.2))
    return { body: line([...left, ...right], true), lines: line([...left, ...right], true) + line(rib), fine: veins }
  }
  if (kind === 2) {
    const bend = 5 + rnd() * 6
    const at = (t) => [34 + t * 66, 60 - Math.sin(t * Math.PI) * bend]
    const spine = []
    for (let k = 0; k <= 20; k++) spine.push(at(k / 20))
    let bones = ''
    const pairs = Math.ceil(n / 2)
    for (let k = 0; k < pairs; k++) {
      const t = 0.05 + (k * 0.86) / pairs
      const [x, y] = at(t)
      const len = 25 * (1 - t) ** 0.75 + 3
      bones += `M${r1(x)} ${r1(y)}q${r1(len * 0.16)} ${r1(-len * 0.7)} ${r1(len * 0.55)} ${r1(-len)}`
      if (k < pairs - (n % 2)) bones += `M${r1(x)} ${r1(y)}q${r1(len * 0.16)} ${r1(len * 0.7)} ${r1(len * 0.55)} ${r1(len)}`
    }
    const head = 'M36 44C24 41 12 50 5 62C13 71 24 77 36 76C41 66 41 54 36 44z'
    const [tx, ty] = at(1)
    const tail = `M${r1(tx - 2)} ${r1(ty)}L${r1(tx + 15)} ${r1(ty - 17)}Q${r1(tx + 9)} ${r1(ty)} ${r1(tx + 16)} ${r1(ty + 16)}z`
    return { body: head + tail, lines: head + tail + line(spine), fine: `${bones}M20 57a3 3 0 1 0 .1 0M13 66l9 1` }
  }
  const segs = Math.min(14, n)
  const half = (t) => 29 - t * t * 15
  const [top, foot] = [42, 98]
  const step = (foot - top) / segs
  const left = []
  const right = []
  let cross = ''
  for (let k = 0; k <= segs; k++) {
    const y = top + k * step
    const w = half(k / segs)
    left.push([60 - w, y + 3])
    right.unshift([60 + w, y + 3])
    if (k) cross += `M${r1(60 - w)} ${r1(y + 3)}Q${r1(60 - w * 0.5)} ${r1(y - 3)} ${r1(60 - w * 0.33)} ${r1(y)}Q60 ${r1(y - 4)} ${r1(60 + w * 0.33)} ${r1(y)}Q${r1(60 + w * 0.5)} ${r1(y - 3)} ${r1(60 + w)} ${r1(y + 3)}`
  }
  const shield = 'M25 50C24 24 42 11 60 11C78 11 96 24 95 50Q88 41 76 42L44 42Q32 41 25 50z'
  const tail = `M${r1(60 - half(1))} ${foot + 3}Q60 ${foot + 21} ${r1(60 + half(1))} ${foot + 3}`
  const lobe = `M50 42L55 ${foot + 7}M70 42L65 ${foot + 7}M50 42C47 26 52 20 60 20C68 20 73 26 70 42`
  return {
    body: `${line([...left, ...right], true)}${shield}${tail}z`,
    lines: line(left) + line(right) + shield + tail,
    fine: `${cross}${lobe}M38 31q4 -4 6 1M82 31q-4 -4 -6 1`,
  }
}

// The hollow a fossil lies in: a rough patch with no pattern on it.
export function hollow(name) {
  const rnd = random(hash(name) ^ 77)
  const pts = []
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2
    const r = 59 + rnd() * 11
    pts.push([60 + Math.cos(a) * r, 60 + Math.sin(a) * r])
  }
  return line(pts, true)
}

// ---------------------------------------------------------------- the surface
// The far cliff is the whole column seen from outside: the same beds in the same order and proportion.
export function cliff(beds, basement, seed) {
  const rnd = random(hash(seed))
  const [W, H, top] = [460, 300, 34]
  const parts = beds.map((b) => ({ rock: b.rock, size: Math.max(0.6, b.years || 2) }))
  const total = parts.reduce((n, p) => n + p.size, 0)
  const room = H - top - (basement ? 52 : 0)
  const list = parts.map((p) => ({ rock: p.rock, size: (p.size / total) * room }))
  if (basement) list.push({ rock: 'basement', size: 52 })
  const dip = 16 // the beds fall gently towards the open side
  let y = top
  let face = 150
  const wall = []
  const layers = []
  // a bed's lower line is the next one's upper line, so they are kept
  const course = (y0, x0) => {
    const pts = []
    for (let k = 0; k <= 9; k++) {
      const x = x0 + ((W - x0) * k) / 9
      pts.push([x, y0 - (dip * (x - 150)) / (W - 150) + (k && k < 9 ? (rnd() - 0.5) * 3 : 0)])
    }
    return pts
  }
  let upper = course(y, face)
  for (const p of list) {
    const steps = Math.max(1, Math.round(p.size / 22))
    const side = []
    for (let k = 1; k <= steps; k++) {
      face -= 3 + rnd() * 9
      side.push([face + rnd() * 5, y + (p.size * (k - 0.5)) / steps + (rnd() - 0.5) * 3], [face, y + (p.size * k) / steps])
    }
    y += p.size
    const lower = p === list[list.length - 1] ? [[face, H], [W, H]] : course(y, face)
    layers.push({ rock: p.rock, d: line([...upper, ...lower.slice().reverse(), ...side.slice(0, -1).reverse()], true) })
    wall.push(...side)
    upper = lower
  }
  const crest = course(top, 150)
  let grass = ''
  for (let x = 156; x < W; x += 5 + rnd() * 7) {
    const g = top - (dip * (x - 150)) / (W - 150)
    grass += `M${r1(x)} ${r1(g + 1)}l${r1((rnd() - 0.5) * 4)} ${r1(-4 - rnd() * 5)}`
  }
  // fallen blocks at the foot
  let scree = ''
  for (let k = 0; k < 9; k++) {
    const x = face - 8 - k * 9 - rnd() * 6
    const s = 9 - k * 0.7
    scree += line([[x, H], [x + 1, H - s * (0.6 + rnd() * 0.5)], [x + s * 0.8, H - s * (0.8 + rnd() * 0.5)], [x + s * 1.5, H]], true)
  }
  return { w: W, h: H, layers, outline: line([crest[0], ...wall]) + line(crest) + grass, scree }
}

// Far hills, 1600 wide and stretched to fit: two ink lines.
export function hills(seed) {
  const rnd = random(hash(seed) ^ 5)
  return [0, 1].map((k) => {
    const pts = []
    const [a, b, c] = [rnd() * 6, rnd() * 6, rnd() * 6]
    for (let x = -40; x <= 1640; x += 40) pts.push([x, 74 + k * 34 - Math.sin(x / 260 + a) * 22 - Math.sin(x / 97 + b) * 7 - Math.sin(x / 41 + c) * 2])
    return line(pts)
  })
}

// The turf: one tile of blades standing on a line, repeated along the page.
export const TURF = { w: 640, h: 30 }
export const turf = (() => {
  const rnd = random(hash('turf'))
  let d = ''
  for (let x = 3; x < TURF.w - 4; x += 2.5 + rnd() * 6) {
    const tall = 5 + rnd() ** 3 * 17
    d += `M${r1(x)} 25q${r1((rnd() - 0.5) * 3)} ${r1(-tall * 0.6)} ${r1((rnd() - 0.5) * 9)} ${r1(-tall)}`
  }
  const ground = [[0, 25]]
  for (let x = 20; x < TURF.w; x += 20) ground.push([x, 25 + (rnd() - 0.5) * 2])
  return { blades: d, ground: line([...ground, [TURF.w, 25]]) }
})()

// Roots and stones in the topsoil, one tile.
export const SOIL = { w: 720, h: 260 }
export const soil = (() => {
  const rnd = random(hash('soil'))
  let roots = ''
  for (let x = 14; x < SOIL.w - 30; x += 16 + rnd() * 34) {
    let [px, py] = [x, 0]
    const pts = [[px, py]]
    const long = 2 + Math.floor(rnd() ** 2 * 8)
    for (let k = 0; k < long; k++) {
      px += (rnd() - 0.5) * 12
      py += 7 + rnd() * 9
      pts.push([px, py])
      if (rnd() > 0.55) roots += line([[px, py], [px + (rnd() - 0.5) * 22, py + 7 + rnd() * 9]])
    }
    roots += line(pts)
  }
  let stones = ''
  for (let k = 0; k < 34; k++) {
    const [cx, cy, s] = [14 + rnd() * (SOIL.w - 28), 34 + rnd() * (SOIL.h - 50), 2 + rnd() * 5]
    stones += line([[cx - s, cy], [cx - s * 0.4, cy - s * 0.7], [cx + s * 0.7, cy - s * 0.5], [cx + s, cy + s * 0.3], [cx, cy + s * 0.7]], true)
  }
  return { roots, stones }
})()
