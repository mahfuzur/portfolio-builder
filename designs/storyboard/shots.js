// The library of staged vignettes. Each is a small scene on the pencil stage: `draw(w, t, v)` draws it at the
// moment `t` (0 to 1) of its shot, so scrubbing really does play it. They are pictures of the words in a note,
// never of facts about the person. `v` is 0 to 1 and shifts the staging a little, so two of a kind differ.
//   words   what a note has to mention for the shot to be chosen
//   say     what a screen reader is told is drawn
//   move    the camera move, for the arrows and the margin
import { bend, hash, moves, stage } from './pen'

const mix = (a, b, t) => a + (b - a) * t
const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const PI = Math.PI

// ---------- things several scenes need ----------
function room(w, { x = 4, h = 3.1, z = 8, tone = 1, corner = true } = {}) {
  if (corner) {
    w.poly([[-x, 0, z], [-x, h, z], [-x, h, 0.3], [-x, 0, 0.3]], { tone, edge: false, angle: -78 })
    w.line([-x, 0, z], [-x, 0, 0.3])
    w.line([-x, h, z], [-x, h, 0.3], { soft: 1 })
    w.line([-x, 0, z], [-x, h, z])
    w.line([x, 0, z], [x, h, z])
    w.line([x, 0, z], [x, 0, 0.3])
    w.line([x, h, z], [x, h, 0.3], { soft: 1 })
  }
  w.line([-x, 0, z], [x, 0, z])
  w.line([-x, h, z], [x, h, z], { soft: 1 })
  for (const k of [-0.5, 0, 0.5]) w.line([x * k * 2, 0, z], [x * k * 2, 0, 1], { blue: 1 })
  w.line([-x, 0, 1], [x, 0, z], { blue: 1 })
}
function cloud(w, x, y, z, s) {
  w.curve([[x - 2 * s, y, z], [x - 1.7 * s, y + 0.7 * s, z], [x - 0.8 * s, y + 0.8 * s, z], [x - 0.1 * s, y + 1.4 * s, z], [x + 0.9 * s, y + 0.8 * s, z], [x + 1.9 * s, y + 0.6 * s, z], [x + 2.2 * s, y, z]], { soft: 1 })
  w.line([x - 2 * s, y, z], [x + 2.2 * s, y, z], { soft: 1, once: 1 })
}
function bush(w, x, y, z, r, tone = 1) {
  const pts = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * PI * 2
    const k = i % 2 ? 0.84 : 1.08
    return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.9 * k, z]
  })
  const q = bend(pts, true).map(w.at).filter(Boolean)
  if (q.length < 9) return
  w.blank(q)
  w.shade(q, 1)
  // the shaded underside
  if (tone > 1) w.shade(bend([[x - r * 0.8, y - r * 0.2, z], [x, y - r * 0.35, z], [x + r * 0.95, y + r * 0.3, z], [x + r * 0.7, y - r * 0.6, z], [x, y - r * 0.85, z], [x - r * 0.7, y - r * 0.6, z]], true).map(w.at).filter(Boolean), 2)
  w.stroke(q)
}
function tree(w, x, z, h, tone = 2) {
  w.poly([[x - h * 0.03, 0, z], [x - h * 0.02, h * 0.55, z], [x + h * 0.02, h * 0.55, z], [x + h * 0.035, 0, z]], { tone: 2 })
  bush(w, x, h * 0.72, z, h * 0.3, tone)
  w.ring(x, h * 0.72, z, h * 0.32, h * 0.3, { blue: 1 })
}
function hill(w, x0, x1, y, z, tone) {
  const top = bend([[x0, 0, z], [mix(x0, x1, 0.25), y * 0.6, z], [mix(x0, x1, 0.52), y, z], [mix(x0, x1, 0.8), y * 0.45, z], [x1, 0, z]]).map(w.at).filter(Boolean)
  if (top.length < 3) return
  w.blank(top)
  if (tone) w.shade(top, tone)
  w.stroke(top)
}
function sun(w, x, y, z, r) {
  w.ring(x, y, z, r, r, { fill: false })
  w.ring(x, y, z, r * 1.5, r * 1.5, { blue: 1 })
}
function plant(w, x, z, h, grow = 1, lean = 0, y = 0) {
  const top = h * Math.max(0.12, grow)
  const at = (u) => [x + lean * u * u * h, y + top * u, z]
  w.curve([at(0), at(0.35), at(0.7), at(1)], { w: 1.1 })
  const leaves = Math.round(2 + grow * 3)
  for (let i = 0; i < leaves; i++) {
    const u = 0.38 + (i / leaves) * 0.6
    const [a, b] = at(u)
    const s = (i % 2 ? 1 : -1) * h * (0.16 + 0.26 * grow) * (1.1 - u * 0.5)
    const leaf = bend([[a, b, z], [a + s * 0.45, b + Math.abs(s) * 0.55, z], [a + s, b + Math.abs(s) * 0.42, z], [a + s * 0.6, b + Math.abs(s) * 0.06, z]], true).map(w.at).filter(Boolean)
    if (leaf.length < 6) continue
    w.blank(leaf)
    w.shade(leaf, i % 2 ? 2 : 1)
    w.stroke(leaf)
  }
}
function waves(w, t, y0 = 2, y1 = 20, x = 0, spread = 1) {
  const rows = 7
  for (let i = 0; i < rows; i++) {
    const z = y0 * Math.pow(y1 / y0, i / (rows - 1))
    const span = z * 0.62 * spread
    const k = 2 + (i % 2)
    for (let j = 0; j < k; j++) {
      const at = x - span + ((j + 0.2 + (i % 3) * 0.27 + (t * 0.5 * (i % 2 ? 1 : -1) + 1)) % k) * ((2 * span) / k)
      const l = z * 0.13
      w.curve([[at - l, 0, z], [at - l * 0.4, 0.035 * z * 0.4, z], [at + l * 0.2, 0, z], [at + l * 0.7, 0.03 * z * 0.4, z], [at + l * 1.3, 0, z]], { once: i > 3, soft: i > 4 })
    }
  }
}
// a table with a top and four legs
function table(w, x, z, wide, deep, h = 0.78, o = {}) {
  for (const [a, b] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) w.line([x + a * wide * 0.46, 0, z + b * deep * 0.96], [x + a * wide * 0.46, h, z + b * deep * 0.96], { w: 1.2 })
  w.box(x, h, z, wide, 0.07, deep, { top: o.top, blue: 1 })
}
const facade = (w, x, z, wide, h, o = {}) => {
  w.box(x, 0, z, wide, h, o.deep || 3, { side: 2, front: o.front, blue: o.blue })
  if (o.roof) {
    w.poly([[x - wide / 2, h, z], [x + wide / 2, h, z], [x, h + o.roof, z]], { tone: o.front })
  }
  const cols = o.cols || 2
  const rows = o.rows || 2
  for (let i = 0; i < cols; i++)
    for (let k = 0; k < rows; k++) {
      const cx = x + (i - (cols - 1) / 2) * (wide / cols) * 0.92
      const cy = h * (0.42 + (k * 0.5) / rows)
      const [a, b] = [wide / cols / 4.6, h / rows / 7]
      w.poly([[cx - a, cy - b, z], [cx + a, cy - b, z], [cx + a, cy + b, z], [cx - a, cy + b, z]], { tone: 2, once: 1 })
    }
  if (o.door !== false) w.poly([[x - 0.45, 0, z], [x + 0.45, 0, z], [x + 0.45, Math.min(2.1, h * 0.36), z], [x - 0.45, Math.min(2.1, h * 0.36), z]], { tone: 3, once: 1 })
}

// one house of a street seen along its length: s is the side of the street it stands on
function terrace(w, s, z, h, i) {
  const x = s * 3.7
  const d = 4.4
  w.poly([[x, 0, z], [x, 0, z + d], [x, h, z + d], [x, h, z]], { tone: i % 2 ? 1 : 0, angle: s * 74, w: 1.1 })
  w.poly([[x, 0, z], [x + s * 4, 0, z], [x + s * 4, h, z], [x, h, z]], { tone: 2 })
  // the roof slopes away from the street
  w.poly([[x - s * 0.25, h, z - 0.2], [x - s * 0.25, h, z + d], [x + s * 1.6, h + 1.3, z + d], [x + s * 1.6, h + 1.3, z - 0.2]], { tone: 2, angle: 20 })
  for (const a of [0.9, 2.7])
    for (let k = 0; k < 2; k++) {
      const y = h * 0.42 + k * h * 0.27
      w.poly([[x, y, z + a], [x, y, z + a + 0.9], [x, y + h * 0.16, z + a + 0.9], [x, y + h * 0.16, z + a]], { tone: 3, once: 1 })
    }
  w.poly([[x, 0, z + 1.8], [x, 0, z + 2.6], [x, 1.7, z + 2.6], [x, 1.7, z + 1.8]], { tone: 3, once: 1 })
}

// ---------- the vignettes ----------
export const SHOTS = {
  door: {
    words: /\b(join|joined|start|started|began|begin|hired|welcom|onboard|enter|open(ed|s)?|new role|arriv)/i,
    say: 'a peg figure comes in through a door',
    move: 'in',
    draw(w, t, v) {
      w.cam({ x: mix(-0.9, -0.5, t) * (v > 0.5 ? -1 : 1), z: mix(0, 0.9, t), yaw: 0.1 * (v > 0.5 ? -1 : 1) })
      room(w, { x: 3.6, z: 7 })
      const open = mix(0.35, 1.5, part(t, 0, 0.5))
      w.poly([[-0.75, 0, 7], [0.75, 0, 7], [0.75, 2.4, 7], [-0.75, 2.4, 7]], { tone: 3 })
      w.poly([[-0.62, 0, 7], [0.62, 0, 7], [0.62, 2.27, 7], [-0.62, 2.27, 7]], {})
      const z = mix(7.2, 4.6, part(t, 0.15, 1))
      const him = () => w.peg(mix(0, 0.25, t), z, { hero: 1, phase: t * 9 })
      if (z > 6.9) him()
      w.poly([[-0.62, 0, 7], [-0.62 - Math.cos(open) * -1.24, 0, 7 - Math.sin(open) * 1.24], [-0.62 - Math.cos(open) * -1.24, 2.27, 7 - Math.sin(open) * 1.24], [-0.62, 2.27, 7]], { tone: 1 })
      w.poly([[-0.6, 0.005, 6.9], [0.6, 0.005, 6.9], [1.5, 0.005, 3.4], [-0.9, 0.005, 3.4]], { open: 1, edge: false, tone: 1, angle: -80 })
      if (z <= 6.9) him()
    },
  },
  table: {
    words: /\b(meet|team|workshops?|people|discuss|plan with|stakeholder|board\b|committee|collaborat|together|colleague|consult|interview|hearing|negotiat|partner|communit)/i,
    say: 'peg figures round a table, one of them standing and pointing',
    move: 'right',
    draw(w, t, v) {
      w.cam({ x: mix(-1.4, 0.5, t), y: 2.1, z: 0.3, pitch: -0.13, yaw: mix(0.2, -0.06, t) })
      w.line([-7, 0, 9], [7, 0, 9])
      w.line([-7, 0, 9], [7, 0, 9], { blue: 1 })
      w.poly([[-1.6, 1.1, 9], [1.6, 1.1, 9], [1.6, 2.7, 9], [-1.6, 2.7, 9]], { tone: 1 })
      w.peg(-1.3, 6.4, { sit: 1, y: 0.02 })
      w.peg(0.1, 6.5, { sit: 1, y: 0.02, tone: 1 })
      w.peg(1.45, 5.9, { hero: 1, face: -1, hands: [[mix(0.35, 0.72, part(t, 0.1, 0.6)), mix(1, 1.18, part(t, 0.1, 0.6))], [-0.24, 0.9]] })
      table(w, 0, 4, 3.5, 1.9, 0.78, { top: v > 0.5 ? 1 : 0 })
      w.poly([[-0.6, 0.86, 4.6], [0.55, 0.86, 4.5], [0.7, 0.86, 5.3], [-0.45, 0.86, 5.4]], { tone: 1 })
      w.peg(-1.9, 3.7, { sit: 1, face: 1, y: 0.02 })
      w.peg(1.5, 3.3, { sit: 1, face: -1, y: 0.02, tone: 1 })
    },
  },
  road: {
    words: /\b(road|journey|path|travel|route|walk(s|ed|ing)?|trip|commut|mile|distance|trail|onward|moved)/i,
    say: 'a peg figure walks along a road towards the hills',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * 0.8, y: 1.6, z: mix(0, 2, t), yaw: -m * 0.06, pitch: 0.03 })
      hill(w, -46, 14, 9, 80, 1)
      hill(w, -8, 50, 7, 70, 0)
      w.horizon({ line: false })
      w.line([-60, 0, 69], [60, 0, 69])
      sun(w, m * 13, 15, 82, 3.4)
      w.poly([[-1.5, 0, 0.5], [1.5, 0, 0.5], [m * 5 + 1.6, 0, 69], [m * 5 - 1.6, 0, 69]], { tone: 1, angle: 84 })
      for (let i = 0; i < 6; i++) w.line([m * i * i * 0.05, 0.01, 4 + i * 4 - ((t * 6) % 4)], [m * i * i * 0.05, 0.01, 5.4 + i * 4 - ((t * 6) % 4)], { once: 1, w: 1.2 })
      for (const z of [34, 22, 14, 9]) {
        const x = m * -2.7
        w.line([x, 0, z], [x, 4.2, z], { w: 1.2 })
        w.line([x - 0.7, 3.8, z], [x + 0.7, 3.8, z])
      }
      w.peg(m * 0.35, mix(6.4, 9.6, t), { hero: 1, phase: t * 12, face: m })
    },
  },
  crowd: {
    words: /\b(crowd|audience|public\b|visitor|residents?|citizen|users?|customers?|readers?|members?|thousand|million|hundred|population|neighbou?r|volunteer|followers?)/i,
    say: 'a crowd of faceless peg figures, one of them in a shaded coat',
    move: 'up',
    draw(w, t, v) {
      w.cam({ y: mix(1.5, 3.3, t), z: 0, pitch: mix(0.02, -0.26, t) })
      w.horizon({ rays: 0 })
      const hero = 7 + Math.floor(v * 4)
      let i = 0
      for (let row = 4; row >= 0; row--) {
        const z = 4 + row * 1.9
        const many = 4 + row
        for (let c = 0; c < many; c++) {
          const x = (c - (many - 1) / 2) * 1.36 + (row % 2 ? 0.34 : -0.1) + ((c * 5 + row * 3) % 4) * 0.08
          const him = i++ === hero + 13
          w.peg(x, z + ((c * 3) % 4) * 0.12, { hero: him, tone: !him && (c + row) % 4 === 0 ? 1 : 0, face: c % 2 ? 1 : -1, pose: him && t > 0.45 ? 'reach' : undefined, s: 0.94 + ((c * 7 + row * 3) % 5) * 0.03 })
        }
      }
    },
  },
  summit: {
    words: /\b(won\b|win(s|ning)?\b|award|prize|competition|best\b|top\b|achiev|record|milestone|champion|first place|medal|succe|honou?r)/i,
    say: 'a peg figure plants a flag on top of a hill',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: mix(1.2, 2.6, t), z: 0, pitch: mix(0.05, 0.13, t) })
      hill(w, -40, 6, 9, 60, 1)
      hill(w, -4, 44, 11, 66, 1)
      cloud(w, m * -9, 13, 60, 2.2)
      const top = [[-7, -1, 9], [-3, 1, 9], [-0.8, 2.5, 9], [0.2, 2.75, 9], [1.4, 2.45, 9], [3.6, 0.6, 9], [7, -1, 9]]
      const q = bend(top).map(w.at)
      w.blank(q)
      w.shade(bend([[0.4, 2.7, 9], [1.4, 2.4, 9], [3.6, 0.6, 9], [6.5, -1, 9], [1.8, -1, 9], [1.2, 1, 9]], true).map(w.at), 2, -66)
      w.stroke(q)
      w.line([-7, -1, 9], [0.2, 3.2, 9], { blue: 1 })
      w.line([7, -1, 9], [0.2, 3.2, 9], { blue: 1 })
      const up = part(t, 0.1, 0.55)
      w.line([0.62, 2.55, 9], [0.62, 2.55 + 2.3 * Math.max(0.35, up), 9], { w: 1.3 })
      const y = 2.55 + 2.3 * Math.max(0.35, up)
      const f = Math.sin(t * 14) * 0.12
      const flag = [[0.62, y], [0.95, y + 0.1 + f], [1.35, y + f * 0.4], [1.9, y - 0.1 - f], [1.88, y - 0.86 - f], [1.35, y - 0.78 + f * 0.4], [0.95, y - 0.7 + f], [0.62, y - 0.8]].map(([a, b]) => w.at([a, b, 9]))
      w.blank(flag)
      w.shade(flag, 3)
      w.stroke([...flag, flag[0]])
      w.peg(0, 8.9, { hero: 1, y: 2.72, float: 0, hands: [[0.55, mix(1, 1.6, up)], [-0.4, t > 0.6 ? 1.8 : 0.8]] })
    },
  },
  plan: {
    words: /\b(design|draw(n|ing|ings|s)?|drew|sketch|plan(s|ned|ning)?\b|layout|illustrat|blueprint|concept|prototype|wirefram|brand|graphic|poster|typograph|architect)/i,
    say: 'a pencil drawing lines on a large sheet of paper',
    move: 'in',
    draw(w, t, v) {
      // seen from above the table
      const k = mix(1, 1.12, t)
      const m = v > 0.5 ? -1 : 1
      const q = (x, y) => [800 + (x * k + y * 0.16 * m) * 1, 450 + (y - x * 0.05 * m) * k]
      const p = w.paper
      p.shade([[0, 0], [1600, 0], [1600, 900], [0, 900]], 1, 8)
      const sheet = [q(-560, -330), q(560, -330), q(600, 330), q(-600, 330)]
      p.blank(sheet)
      sheet.forEach((a, i) => p.line(a, sheet[(i + 1) % 4]))
      for (const x of [-360, -120, 120, 360]) p.line(q(x, -360), q(x * 1.05, 360), { blue: 1 })
      for (const y of [-180, 0, 180]) p.line(q(-600, y), q(600, y), { blue: 1 })
      // the plan: a boundary, a bent path, some round things
      const lines = [
        [[-430, 210], [-430, -210], [-60, -230], [-40, -60], [410, -50], [430, 220], [-430, 210]],
        [[-430, 60], [-220, 40], [-120, 110], [60, 90], [200, 160], [420, 130]],
        [[-300, -210], [-290, -70], [-60, -70]],
        [[200, -50], [210, 60], [420, 60]],
      ]
      const all = part(t, -0.45, 0.8) * lines.length
      let tip = q(-430, 210)
      lines.forEach((l, i) => {
        const u = Math.max(0, Math.min(1, all - i))
        if (!u) return
        const src = i === 1 ? bend(l) : l
        const n = 1 + u * (src.length - 1)
        const cut = src.slice(0, Math.floor(n))
        const [a, b] = [src[Math.floor(n) - 1], src[Math.min(src.length - 1, Math.floor(n))]]
        const f = n % 1
        cut.push([mix(a[0], b[0], f), mix(a[1], b[1], f)])
        const d = cut.map(([x, y]) => q(x, y))
        if (d.length > 1) p.stroke(d, { w: 1.1 })
        tip = d[d.length - 1]
      })
      for (const [x, y, r] of [[-360, -140, 40], [-190, 150, 46], [300, -5, 30], [330, 185, 28], [-150, -150, 34]]) {
        if (all < 1.2) break
        const c = bend(Array.from({ length: 7 }, (_, i) => q(x + Math.cos(i * 0.9) * r, y + Math.sin(i * 0.9) * r)), true)
        p.shade(c, 1)
        p.stroke(c, { once: 1 })
      }
      // the pencil itself
      const L = ([a, b]) => [tip[0] + a * 0.78 + b * 0.62, tip[1] - a * 0.62 + b * 0.78]
      const body = [[90, -34], [620, -34], [620, 34], [90, 34]].map(L)
      p.shade([[60, 50], [600, 40], [600, 110], [120, 90]].map(L), 2)
      p.blank([[0, 0], [90, -34], [90, 34]].map(L))
      p.blank(body)
      p.shade([[90, 6], [620, 6], [620, 34], [90, 34]].map(L), 2, 38)
      p.shade([[0, 0], [32, -12], [32, 12]].map(L), 3)
      for (const [a, b] of [[[0, 0], [90, -34]], [[0, 0], [90, 34]], [[90, -34], [620, -34]], [[90, 34], [620, 34]], [[90, -34], [90, 34]], [[90, 6], [620, 6]]]) p.line(L(a), L(b), { w: 1.1 })
    },
  },
  sprout: {
    words: /\b(plant(s|ed|ing)?|seed|grow(s|n|ing)?|garden|tomato|flower|species|harvest|crop|nursery|soil|farm|orchard|meadow|green)/i,
    say: 'a seedling pushes up out of the ground',
    move: 'in',
    draw(w, t, v) {
      w.cam({ y: mix(0.42, 0.5, t), z: mix(0, 0.35, t), x: v * 0.3 - 0.15, pitch: 0.02 })
      hill(w, -12, 3, 3, 22, 1)
      hill(w, -1, 14, 2.2, 24, 0)
      w.horizon({ rays: [-900, 900] })
      const g = part(t, -0.25, 0.9)
      for (let r = 3; r >= 1; r--) {
        const z = 1.4 + r * 1.5
        w.curve([[-z, 0, z], [-z * 0.4, 0.05, z], [0, 0, z], [z * 0.4, 0.05, z], [z, 0, z]], { soft: 1 })
        for (let i = -2; i <= 2; i++) if (r > 1 || i) plant(w, i * z * 0.3 + (r % 2) * 0.2, z, 0.5, g * (0.6 + ((i + r + 4) % 3) * 0.2), 0.1 * (i % 2))
      }
      const mound = bend([[-1.2, -0.02, 1.7], [-0.5, 0.03, 1.7], [0, 0.09, 1.7], [0.5, 0.04, 1.7], [1.2, -0.02, 1.7], [1.2, -0.6, 1.7], [-1.2, -0.6, 1.7]]).map(w.at)
      w.blank(mound)
      w.shade(mound, 2)
      w.stroke(mound)
      plant(w, 0, 1.7, 0.72, g, 0.14, 0.05)
    },
  },
  park: {
    words: /\b(parks?|bench|play(ground)?|outdoor|landscape|nature|wood(s|land)?|forest|trees?|shelter|yard|lawn|ecolog)/i,
    say: 'a path between trees, with a bench and a peg figure walking',
    move: 'left',
    draw(w, t, v) {
      w.cam({ x: mix(1, -0.6, t), y: 1.7, yaw: mix(-0.12, 0.06, t), pitch: 0.06 })
      hill(w, -40, 30, 5, 60, 1)
      w.horizon({})
      const path = bend([[-1.2, 0, 1], [-0.6, 0, 5], [1.6, 0, 10], [0.6, 0, 18], [2.4, 0, 30], [3.3, 0, 30], [2, 0, 18], [3.4, 0, 10], [1.6, 0, 5], [1.6, 0, 1]]).map(w.at).filter(Boolean)
      w.shade(path, 1, 80)
      w.curve([[-1.2, 0, 1.2], [-0.6, 0, 5], [1.6, 0, 10], [0.6, 0, 18], [2.4, 0, 30]])
      w.curve([[1.6, 0, 1.2], [1.6, 0, 5], [3.4, 0, 10], [2, 0, 18], [3.3, 0, 30]])
      tree(w, -5.5, 19, 6)
      tree(w, 6.5, 17, 6.6)
      tree(w, -3.6 - v, 10.5, 5.4)
      w.peg(mix(3, 1.2, t), mix(10.5, 7, t), { hero: 1, phase: t * 11, face: -1 })
      w.box(-1.9, 0.42, 6.2, 1.7, 0.07, 0.45, { side: 2 })
      w.box(-1.9, 0.6, 6.65, 1.7, 0.4, 0.05, { front: 1 })
      for (const x of [-2.6, -1.2]) w.line([x, 0, 6.3], [x, 0.42, 6.3], { w: 1.3 })
      tree(w, 4.9, 6.2, 5.6, 2)
    },
  },
  jetty: {
    words: /\b(water(front|side)?|marsh|river|lake|harbou?r|sea\b|coast|estuary|tid(e|al)|boardwalk|bridge|pier\b|dock\b|canal|boat|flood|ship(s|yard)?\b)/i,
    say: 'a peg figure walks out along a wooden walkway over the water',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(2.6, 1.9, t), y: 2, z: mix(0, 0.8, t), yaw: -m * 0.16, pitch: -0.02 })
      hill(w, -50, 26, 4.5, 80, 1)
      w.horizon({ rays: 0 })
      sun(w, m * -13, 14, 82, 3)
      waves(w, t, 3, 34, m * -2, 1.5)
      const deck = (z) => m * -0.4 - (z > 16 ? (z - 16) * 0.22 * m : 0)
      for (const z of [22, 16, 11, 7, 4]) for (const s of [-0.9, 0.9]) w.line([deck(z) + s, 0.55, z], [deck(z) + s, -0.55, z], { w: 1.4 })
      w.poly([[deck(1) - 1, 0.6, 1], [deck(1) + 1, 0.6, 1], [deck(16) + 1, 0.6, 16], [deck(28) + 1, 0.6, 28], [deck(28) - 1, 0.6, 28], [deck(16) - 1, 0.6, 16]], { w: 1.1 })
      const side = m * 1
      w.poly([[deck(1) + side, 0.6, 1], [deck(16) + side, 0.6, 16], [deck(16) + side, 0.38, 16], [deck(1) + side, 0.38, 1]], { w: 1.4, once: 1 })
      for (let i = 0; i < 12; i++) {
        const z = 2.2 * Math.pow(1.22, i)
        w.line([deck(z) - 1, 0.6, z], [deck(z) + 1, 0.6, z], { once: 1, soft: i > 6 })
      }
      w.peg(m * -0.4, mix(6.5, 10, t), { hero: 1, y: 0.6, phase: t * 11, face: -m })
    },
  },
  rain: {
    words: /\b(rain|storm|wet|weather|puddle|drain(s|age|ed)?|winter|snow|wind(y|s)?\b|flooded|climate)/i,
    say: 'a peg figure under an umbrella in the rain',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.35, z: mix(0, 0.7, t), x: 0, pitch: 0.04 })
      hill(w, -34, 34, 3, 60, 2)
      w.horizon({ rays: [-1200, 1200] })
      cloud(w, m * -8, 12, 50, 3)
      cloud(w, m * 9, 14, 50, 2.6)
      for (const [x, z, r] of [[1.6, 7.5, 1.1], [-1.7, 5, 0.8], [0.9, 3.6, 0.5]]) {
        w.ring(x * m, 0, z, r, r * 0.8, { lying: 1, tone: 1 })
        w.ring(x * m, 0, z, r * (0.25 + ((t * 3 + x) % 1) * 0.55), r * (0.2 + ((t * 3 + x) % 1) * 0.42), { lying: 1, once: 1, fill: false })
      }
      const f = w.peg(0, 5.2, { hero: 1, phase: t * 8, face: m, hands: [[0.22, 1.2], [-0.24, 0.76]] })
      const L = f.L
      w.stroke([L([0.22, 1.1]), L([0.2, 2.35])], { w: 1.1 })
      const top = bend([[-0.85, 1.86], [-0.55, 2.25], [0.2, 2.45], [0.92, 2.25], [1.2, 1.86]]).map(L)
      const rim = bend([[1.2, 1.86], [0.85, 1.98], [0.5, 1.87], [0.16, 1.98], [-0.16, 1.87], [-0.5, 1.98], [-0.85, 1.86]]).map(L)
      w.blank([...top, ...rim])
      w.shade([...top, ...rim], 2)
      w.stroke(top)
      w.stroke(rim)
      for (let i = 0; i < 34; i++) {
        const x = ((i * 397 + 60) % 1700) - 40
        const y = ((i * 263 + t * 2600 + (i % 5) * 40) % 1040) - 90
        const c = L([0.18, 1.6])
        if (Math.abs(x - c[0]) < f.k * 1.05 && y > c[1] - f.k * 0.75) continue
        w.paper.line([x, y], [x - 26 * m, y + 78], { once: 1, soft: i % 3 > 0, w: 0.8 })
      }
    },
  },
  street: {
    words: /\b(city|town|street|urban|district|housing|neighbou?rhood|building(s)?|house(s)?|home(s)?|local|municipal|square|block)/i,
    say: 'a street of houses with a peg figure crossing',
    move: 'right',
    draw(w, t, v) {
      w.cam({ x: mix(-0.8, 0.9, t), y: 1.6, yaw: mix(0.08, -0.08, t), pitch: 0.12 })
      w.horizon({ line: false })
      for (let i = 4; i >= 0; i--) {
        const z = 6 + i * 4.4
        terrace(w, -1, z, 4.4 + ((i * 7 + 2) % 4) * 0.8, i)
        terrace(w, 1, z, 4 + ((i * 5 + Math.round(v * 4)) % 4) * 0.8, i + 1)
      }
      w.line([-3.2, 0, 26], [-3.2, 0, 1], { soft: 1 })
      w.line([3.2, 0, 26], [3.2, 0, 1], { soft: 1 })
      w.peg(1.2, 15, { tone: 1 })
      w.peg(mix(-2.2, 1.6, t), 6.4, { hero: 1, phase: t * 13 })
    },
  },
  bricks: {
    words: /\b(buil[dt]|brick|construct|foundation|wall|stone|rebuil|install|assembl|paving|structure|infrastructure|erect)/i,
    say: 'a peg figure lays a brick wall, row by row',
    move: 'out',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: -m * 1.6, y: 1.55, z: mix(1.4, 0.2, t), yaw: m * 0.26 })
      w.horizon({ rays: [-900, 0, 900] })
      const rows = Math.round(mix(3, 8, t))
      const [bw, bh] = [0.78, 0.24]
      const len = rows * bh
      const x0 = -2.7
      w.box(0, 0, 6.2, 5.4, len, 0.5, { side: 2, blue: 1 })
      for (let r = 1; r < rows; r++) w.line([x0, r * bh, 6.2], [2.7, r * bh, 6.2], { once: 1 })
      for (let r = 0; r < rows; r++)
        for (let i = 0; i < 8; i++) {
          const x = x0 + i * bw + (r % 2 ? bw / 2 : 0)
          if (x > x0 + 0.1 && x < 2.6) w.line([x, r * bh, 6.2], [x, (r + 1) * bh, 6.2], { once: 1 })
          if ((i * 5 + r * 3) % 7 === 0 && x + bw < 2.7) w.poly([[x, r * bh, 6.2], [x + bw, r * bh, 6.2], [x + bw, (r + 1) * bh, 6.2], [x, (r + 1) * bh, 6.2]], { tone: 2, open: 1, edge: false })
        }
      const x = m * mix(-0.6, 0.9, (t * 3) % 1)
      w.box(x + 0.5 * m, len + (t * 3) % 1 < 0.5 ? len + 0.3 : len, 6.25, bw, bh, 0.4, { front: 2 })
      const f = w.peg(x, 5.2, { hero: 1, face: m, hands: [[0.44, Math.min(1.7, len + 0.36)], [-0.2, 0.9]] })
      if (!f) return
      for (const [a, b] of [[2.3, 0], [2.05, 0.24], [2.55, 0.24], [2.3, 0.48]]) w.box(a * m, b, 4.6, 0.46, 0.22, 0.24, { front: 1 })
    },
  },
  screen: {
    words: /\b(code|software|web(site)?s?|apps?\b|data|digital|program|develop(er|ed|ment)?|apis?\b|server|cloud|platform|online|interface|computer|script|automat|system(s)?|database|frontend|backend|engineer(ing|ed)?)/i,
    say: 'over the shoulder of a peg figure at a screen',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(0.75, 0.55, t), y: 1.62, z: mix(0, 0.55, t), yaw: -m * 0.13, pitch: -0.05 })
      w.line([-6, 0.4, 8], [6, 0.4, 8], { soft: 1 })
      w.poly([[-6, 0.8, 2.6], [6, 0.8, 2.6], [4, 0.8, 4.6], [-4, 0.8, 4.6]], { tone: 1, angle: 6 })
      w.box(-0.1 * m, 0.95, 3.8, 2.3, 1.36, 0.1, { blue: 1, w: 1.1 })
      w.line([-0.1 * m, 0.95, 3.85], [-0.1 * m, 0.82, 3.85], { w: 2 })
      const [x0, y0] = [-0.1 * m - 1.05, 2.2]
      w.poly([[x0, 1.04, 3.79], [x0 + 2.1, 1.04, 3.79], [x0 + 2.1, y0, 3.79], [x0, y0, 3.79]], { once: 1 })
      const n = Math.round(mix(2, 8, part(t, 0, 0.8)))
      for (let i = 0; i < n; i++) {
        const y = y0 - 0.13 - i * 0.13
        const pad = [0, 0.12, 0.24, 0.24, 0.12, 0.24, 0.12, 0][i]
        w.line([x0 + 0.1 + pad, y, 3.78], [x0 + 0.1 + pad + 0.34 + ((i * 37) % 5) * 0.09, y, 3.78], { w: 1.3, once: 1 })
      }
      if (t > 0.35) w.poly([[x0 + 1.3, y0 - 0.12, 3.78], [x0 + 2, y0 - 0.12, 3.78], [x0 + 2, y0 - 0.62, 3.78], [x0 + 1.3, y0 - 0.62, 3.78]], { tone: 2 })
      if (t > 0.6) w.poly([[x0 + 1.3, y0 - 0.72, 3.78], [x0 + 2, y0 - 0.72, 3.78], [x0 + 2, y0 - 1.04, 3.78], [x0 + 1.3, y0 - 1.04, 3.78]], { tone: 1 })
      w.box(1.7 * m, 0.8, 3.3, 0.24, 0.27, 0.2, { front: 1 })
      // the shoulder in front
      w.peg(0.85 * m, 2.1, { hero: 1, sit: 1, y: 0.1, face: -m, hands: [[0.5, 0.86 + Math.sin(t * 30) * 0.03], [0.15, 0.86 - Math.sin(t * 30) * 0.03]] })
    },
  },
  chartdown: {
    words: /\b(cut|reduc|fewer|less\b|lower|sav(ed|ing|ings)|drop|halv|shorten|decreas|by a third|by half|waste)/i,
    say: 'a peg figure beside a chart whose bars get shorter',
    move: 'in',
    draw: (w, t, v) => chart(w, t, v, -1),
  },
  chartup: {
    words: /\b(increas|rais(ed|ing)|doubl|tripl|growth|grew|percent|per cent|%|revenue|sales|profit|expand|scal(e|ed|ing)|results?|target|metric|kpi|analy|statist|financ|budget)/i,
    say: 'a peg figure beside a chart whose bars get taller',
    move: 'out',
    draw: (w, t, v) => chart(w, t, v, 1),
  },
  shelves: {
    words: /\b(books?|librar|research|read(ing)?\b|archive|stud(y|ied|ies)|knowledge|literature|histor|publish|document|editor|writ(e|ing|ten)|thesis|journal|catalogue|philosoph|law\b)/i,
    say: 'a peg figure reaches up between tall shelves of books',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: mix(1.2, 1.9, t), x: m * 0.3, pitch: mix(0.08, 0.14, t), yaw: -m * 0.05 })
      w.line([-2, 0, 11], [2, 0, 11])
      w.horizon({ line: false })
      for (const s of [-1, 1]) {
        const x = s * 1.7
        w.poly([[x, 0, 11], [x, 4.6, 11], [x, 4.6, 1.2], [x, 0, 1.2]], { tone: s === m ? 2 : 1, angle: s * 70 })
        for (const y of [0.9, 1.8, 2.7, 3.6]) {
          w.line([x, y, 11], [x, y, 1.2], { w: 1.3 })
          for (let i = 0; i < 9; i++) {
            const z = 2.1 * Math.pow(1.19, i) + ((i * 13 + y * 10) % 5) * 0.05
            const h = y + 0.5 + ((i * 7 + y * 10) % 4) * 0.08
            w.poly([[x, y, z], [x, h, z], [x, h, z * 1.09], [x, y, z * 1.09]], { tone: (i + Math.round(y)) % 3 === 0 ? 3 : 0, once: 1 })
          }
        }
      }
      w.peg(m * 0.75, 5.3, { hero: 1, face: m, hands: [[0.55, mix(1.35, 1.95, part(t, 0.1, 0.6))], [-0.22, 0.8]] })
    },
  },
  lesson: {
    words: /\b(teach|taught|school(s|yard)?|pupil|student|class(room)?s?|educat|train(ed|ing)?|mentor|lesson|learn|course|universit|college|degree|bsc\b|msc\b|ba\b|ma\b|phd|diploma|lectur)/i,
    say: 'a peg figure at a blackboard in front of rows of small peg figures',
    move: 'out',
    draw(w, t, v) {
      w.cam({ y: 1.75, z: mix(1, 0.1, t), x: v * 0.8 - 0.4, pitch: -0.04 })
      w.line([-7, 0, 8], [7, 0, 8])
      w.line([-7, 0, 8], [7, 0, 8], { blue: 1 })
      const [a, b] = [-2.6, 2.2]
      w.poly([[a, 0.95, 8], [b, 0.95, 8], [b, 2.75, 8], [a, 2.75, 8]], { tone: 3, w: 1.2 })
      w.box((a + b) / 2, 0.86, 7.9, 4.9, 0.08, 0.1, { once: 1 })
      const u = part(t, -0.3, 0.8)
      const pts = bend([[-2.2, 1.3, 7.95], [-1.6, 2.2, 7.95], [-0.9, 1.5, 7.95], [-0.2, 2.3, 7.95], [0.6, 1.6, 7.95], [1.3, 2.1, 7.95]])
      const chalk = pts.slice(0, Math.max(3, Math.round(pts.length * u))).map(w.at)
      if (chalk.length > 1) {
        const d = chalk.flatMap(([x, y]) => [[x, y - w.weight * 0.9]]).concat([...chalk].reverse().map(([x, y]) => [x, y + w.weight * 0.9]))
        w.blank(d)
      }
      w.peg(mix(-0.2, 1.7, u), 7.2, { hero: 1, face: -1, hands: [[0.42, 1.55 + Math.sin(t * 16) * 0.12], [-0.24, 0.78]] })
      for (let r = 1; r >= 0; r--)
        for (let i = 0; i < 4 - r + 1; i++) {
          const x = (i - (4 - r) / 2) * 1.35 + (r ? 0.1 : -0.2)
          const up = (i + r * 2) % 4 === 1 && t > 0.4
          w.peg(x, 3.5 + r * 1.5, { s: 0.8, sit: 1, tone: (i + r) % 3 === 0 ? 1 : 0, y: 0.05, pose: up ? 'reach' : 'stand' })
        }
    },
  },
  oven: {
    words: /\b(bak(e|er|ery|ing)|bread|cook|kitchen|chef|food|restaurant|caf[eé]|recipe|menu|pastry|cake|catering|loaf|barista|coffee)/i,
    say: 'a peg figure takes a tray of loaves out of an oven',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * 0.5, y: 1.55, z: mix(0, 0.5, t), yaw: -m * 0.06 })
      room(w, { x: 3.7, z: 7.4, tone: 0 })
      w.box(-1.5 * m, 0, 6.2, 2.1, 2.5, 1.2, { blue: 1, side: 2 })
      w.poly([[-1.5 * m - 0.75, 0.9, 6.19], [-1.5 * m + 0.75, 0.9, 6.19], [-1.5 * m + 0.75, 1.7, 6.19], [-1.5 * m - 0.75, 1.7, 6.19]], { tone: 3 })
      w.box(-1.5 * m, 2.5, 6.6, 0.5, 1.4, 0.5, { side: 2, front: 1 })
      const x = m * mix(-0.35, 0.55, part(t, 0.1, 0.8))
      const f = w.peg(x, 5, { hero: 1, face: -m, hands: [[0.5, 1.04], [0.36, 1.0]] })
      const tray = f.L([0.78, 1.04])
      const k = f.k
      const s = -m
      w.blank([[tray[0] - 0.42 * k, tray[1]], [tray[0] + 0.42 * k, tray[1]], [tray[0] + 0.4 * k, tray[1] + 0.07 * k], [tray[0] - 0.4 * k, tray[1] + 0.07 * k]])
      w.paper.line([tray[0] - 0.42 * k, tray[1]], [tray[0] + 0.42 * k, tray[1]], { w: 1.4 })
      for (const i of [-1, 0, 1]) {
        const c = tray[0] + i * 0.25 * k * s
        const loaf = bend([[c - 0.12 * k, tray[1]], [c - 0.1 * k, tray[1] - 0.12 * k], [c, tray[1] - 0.16 * k], [c + 0.1 * k, tray[1] - 0.12 * k], [c + 0.12 * k, tray[1]]])
        w.blank(loaf)
        w.shade(loaf, 1)
        w.stroke(loaf)
        const y = tray[1] - (0.28 + ((t * 2 + i * 0.3 + 1) % 1) * 0.3) * k
        w.stroke(bend([[c, y], [c + 0.05 * k, y - 0.1 * k], [c - 0.04 * k, y - 0.2 * k], [c + 0.03 * k, y - 0.32 * k]]), { soft: 1, once: 1 })
      }
      table(w, 1.9 * m, 3.4, 1.8, 1.2, 0.85, { top: 1 })
      for (const i of [-0.45, 0, 0.45]) w.curve([[1.9 * m + i - 0.2, 0.93, 3.9], [1.9 * m + i - 0.12, 1.1, 3.9], [1.9 * m + i + 0.1, 1.11, 3.9], [1.9 * m + i + 0.2, 0.93, 3.9]])
    },
  },
  model: {
    words: /\b(models?|made|make|craft|hand-?made|workshop|wood(work)?|repair|tool|carpent|sculpt|ceramic|kiln|furniture|studio|fabricat|mechanic|convert)/i,
    say: 'a peg figure at a bench puts together a small model house',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: -m * 0.4, y: 1.75, z: mix(0, 0.7, t), yaw: m * 0.05, pitch: -0.1 })
      w.line([-6, 0, 7.5], [6, 0, 7.5], { soft: 1 })
      w.poly([[m * -2.6, 1.3, 7.5], [m * -0.9, 1.3, 7.5], [m * -0.9, 2.5, 7.5], [m * -2.6, 2.5, 7.5]], { once: 1 })
      for (const [i, h] of [[0, 0.6], [1, 0.8], [2, 0.5], [3, 0.7]]) w.line([m * (-2.35 + i * 0.4), 2.3, 7.45], [m * (-2.35 + i * 0.4), 2.3 - h, 7.45], { w: 1.8 })
      w.peg(m * 0.8, 5.4, { hero: 1, face: -m, hands: [[0.62, mix(1.7, 1.42, part(t, 0.2, 0.6))], [0.2, 1.05]] })
      table(w, 0, 3.7, 4.4, 1.5, 0.82, { top: 1 })
      w.box(-0.3 * m, 0.89, 4.2, 1, 0.42, 0.7, { blue: 1, side: 2 })
      w.poly([[-0.3 * m - 0.15, 0.89, 4.19], [-0.3 * m + 0.12, 0.89, 4.19], [-0.3 * m + 0.12, 1.14, 4.19], [-0.3 * m - 0.15, 1.14, 4.19]], { tone: 3, once: 1 })
      const y = 1.31 + mix(0.42, 0, part(t, 0.2, 0.6))
      const x = -0.3 * m
      w.poly([[x - 0.6, y, 4.15], [x + 0.6, y, 4.15], [x + 0.6, y + 0.4, 4.55], [x - 0.6, y + 0.4, 4.55]], { tone: 2 })
      w.poly([[x + 0.6 * -m, y, 4.15], [x + 0.6 * -m, y + 0.4, 4.55], [x + 0.6 * -m, y, 4.95]], {})
      w.box(1.4 * m, 0.89, 4.1, 0.4, 0.3, 0.3, { front: 1 })
      w.box(-1.6 * m, 0.89, 3.9, 0.7, 0.05, 0.3, { front: 2 })
    },
  },
  hills: {
    words: /\b(land|hill|mountain|country(side)?|view|climb|hik(e|ing)|outside|camp(ing)?\b|summer|sun(ny)?|holiday|travel(l)?ing|region|field(s)?|ground)/i,
    say: 'a small peg figure in front of wide hills and a low sun',
    move: 'out',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: mix(1.8, 2.6, t), z: mix(1.5, -1, t), pitch: 0.05 })
      sun(w, m * 11, mix(9, 12, t), 90, 4)
      hill(w, -60, 20, 15, 88, 1)
      hill(w, -10, 60, 12, 80, 0)
      hill(w, -50, 24, 6, 50, 2)
      w.horizon({ rays: 0, line: false })
      hill(w, -12, 40, 3.6, 34, 0)
      const q = bend([[-14, 0.2, 12], [-6, 0.7, 12], [0, 1, 12], [7, 0.5, 12], [14, 0, 12], [14, -5, 12], [-14, -5, 12]]).map(w.at)
      w.blank(q)
      w.stroke(q)
      w.shade(bend([[-14, -1, 12], [-3, 0.3, 12], [5, -0.6, 12], [14, -1.4, 12], [14, -5, 12], [-14, -5, 12]]).map(w.at), 1, -12)
      for (let i = 0; i < 3; i++) {
        const [x, y] = [m * (-9 + i * 3 + t * 5), 14 + i * 1.4]
        const f = Math.sin(t * 20 + i * 2) * 0.5
        w.curve([[x - 1.2, y + f, 60], [x - 0.5, y + 0.6, 60], [x, y, 60], [x + 0.5, y + 0.6, 60], [x + 1.2, y + f, 60]], { once: 1 })
      }
      w.peg(m * -1.4, 11.8, { hero: 1, y: 0.92, face: m, pose: t > 0.5 ? 'point' : 'stand' })
      tree(w, m * 4.6, 13.4, 3.6)
    },
  },
  swim: {
    words: /\b(swim|sail|surf|row(ing)?|(dive|diving)\b|beach|ocean|fish(ing)?|kayak)/i,
    say: 'a swimmer crosses a wide stretch of water',
    move: 'left',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.1, pitch: 0.02 })
      hill(w, -50, 18, 6, 80, 1)
      w.horizon({ rays: 0 })
      sun(w, m * 14, 12, 84, 3.2)
      waves(w, t, 5, 34, 0, 1.1)
      // a front crawl, close to the camera
      const x = m * mix(1, -0.5, t)
      const a = t * 12.6 + 0.9
      const at = (dx, y) => [x - dx * m, y, 3.2]
      const cy = 0.32
      const back = [...bend([at(-1.35, cy), at(-0.9, cy + 0.14), at(-0.3, cy + 0.2), at(0.12, cy + 0.12), at(0.2, cy)])].map(w.at)
      const reach = [0.12 + Math.cos(a) * 0.72, cy + 0.1 + Math.max(-0.1, Math.sin(a)) * 0.58]
      w.blank(back)
      w.shade(back, 2)
      w.stroke(back)
      w.ring(x - 0.3 * m, cy + 0.1, 3.2, 0.17, 0.2)
      w.shade(bend([at(0.12, cy + 0.1), at(0.18, cy + 0.27), at(0.34, cy + 0.32), at(0.46, cy + 0.2)], true).map(w.at), 3)
      w.curve([at(-0.08, cy + 0.12), at((reach[0] - 0.08) / 2, (reach[1] + cy) / 2 + 0.2), at(...reach)], { w: 2.2 })
      const s = Math.abs(Math.sin(a * 2)) * 0.14
      for (const [q, y] of [[-1.5, 0.2], [-1.62, 0.3], [-1.78, 0.24]]) w.curve([at(-1.4, cy), at((q - 1.4) / 2, cy + y + s), at(q - 0.05, cy + y * 0.6 + s)], { once: 1 })
      const sea = [at(0.9, cy - 0.02), at(0.4, cy + 0.03), at(-0.2, cy - 0.03), at(-0.9, cy + 0.03), at(-1.6, cy - 0.02), at(-2.4, cy + 0.03), at(-2.6, cy - 0.6), at(1, cy - 0.6)]
      const line = bend(sea.slice(0, 6))
      w.blank([...line, ...sea.slice(6)].map(w.at))
      w.curve(sea.slice(0, 6), { w: 1.1 })
      w.curve([at(1.3, cy - 0.16), at(0.5, cy - 0.11), at(-0.5, cy - 0.18), at(-1.7, cy - 0.12)], { once: 1 })
      w.curve([at(0.6, cy - 0.32), at(-0.3, cy - 0.27), at(-1.2, cy - 0.33)], { soft: 1 })
    },
  },
  post: {
    words: /\b(letter|mail|post(ed|al)?|message|write to|newsletter|contact|correspond|answer|repl(y|ied)|support)/i,
    say: 'a peg figure drops a letter into a post box',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ z: mix(0, 0.7, t), x: m * 0.2 })
      w.horizon({})
      facade(w, m * -5.5, 12, 4, 4.4, { roof: 1.4, cols: 2, rows: 2 })
      facade(w, m * 5.6, 14, 5, 5, { cols: 3, rows: 2 })
      w.box(m * 0.75, 0, 5.2, 0.9, 1.45, 0.7, { side: 2, blue: 1, front: 1 })
      w.curve([[m * 0.75 - 0.5, 1.45, 5.2], [m * 0.75 - 0.4, 1.72, 5.2], [m * 0.75, 1.8, 5.2], [m * 0.75 + 0.4, 1.72, 5.2], [m * 0.75 + 0.5, 1.45, 5.2]])
      w.poly([[m * 0.75 - 0.28, 1.16, 5.19], [m * 0.75 + 0.28, 1.16, 5.19], [m * 0.75 + 0.28, 1.24, 5.19], [m * 0.75 - 0.28, 1.24, 5.19]], { tone: 3 })
      const u = part(t, 0.1, 0.75)
      const f = w.peg(-0.55 * m, 5, { hero: 1, face: m, hands: [[mix(0.42, 0.8, u), mix(1.0, 1.24, u)], [-0.24, 0.74]] })
      const [x, y] = f.hand
      const k = f.k
      if (u < 1) {
        const q = [[x - 0.02 * k, y - 0.12 * k], [x + 0.38 * m * k, y - 0.12 * k], [x + 0.38 * m * k, y + 0.12 * k], [x - 0.02 * k, y + 0.12 * k]]
        w.blank(q)
        q.forEach((a, i) => w.paper.line(a, q[(i + 1) % 4]))
        w.paper.line(q[0], [x + 0.18 * m * k, y + 0.02 * k], { once: 1 })
        w.paper.line(q[1], [x + 0.18 * m * k, y + 0.02 * k], { once: 1 })
      }
    },
  },
  stagelight: {
    words: /\b(talk|speak|spoke|present(ed|ation|ing)?|conference|stage|perform|theatre|theater|concert|danc|sing(ing|er)?\b|song|music|play(s|ed)? (the|in)|exhibit|event|festival|pitch(ed)?|film|radio)/i,
    say: 'a peg figure alone on a stage in a beam of light, heads of an audience in front',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.3, z: mix(0, 1.1, t), pitch: 0.1 })
      const p = w.paper
      p.shade([[0, 0], [1600, 0], [1600, 900], [0, 900]], 2, -70)
      const beam = [w.at([m * 2.6, 5.4, 9]), w.at([m * 2.9, 5.4, 9]), w.at([1.5, 0.95, 9]), w.at([-1.5, 0.95, 9])]
      p.blank(beam)
      p.line(beam[1], beam[2], { soft: 1 })
      p.line(beam[0], beam[3], { soft: 1 })
      w.ring(0, 0.95, 9, 1.5, 0.7, { lying: 1 })
      w.peg(0, 9, { hero: 1, y: 0.95, face: m, hands: [[mix(0.3, 0.6, Math.abs(Math.sin(t * 5))), mix(1, 1.5, Math.abs(Math.sin(t * 5)))], [-0.3, 0.95]] })
      w.poly([[-7, 0.92, 7.6], [7, 0.92, 7.6], [7, 0, 7.6], [-7, 0, 7.6]], { tone: 1, angle: 80 })
      for (const s of [-1, 1]) w.poly([[s * 4.1, 0.9, 8], [s * 6.5, 0.9, 8], [s * 6.5, 6, 8], [s * 3.3, 6, 8], [s * 3.9, 3, 8]], { tone: 3, angle: 88 })
      for (let i = 0; i < 9; i++) w.peg((i - 4) * 0.86 + 0.2, 4.4, { sit: 1, y: -0.5, tone: i % 2 ? 2 : 1 })
      for (let i = 0; i < 7; i++) w.peg((i - 3) * 0.84 - 0.1, 3.2, { sit: 1, y: -0.75, tone: i % 2 ? 1 : 2 })
    },
  },
  ladder: {
    words: /\b(improv|promot|raise|higher|lead(s|ing)?\b|led\b|senior|principal|manag(e|ed|er|ing)|head of|director|responsib|charge|step(s|ped)? up|upgrade|ambition)/i,
    say: 'a peg figure climbs a tall ladder',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: -m * 1.2, y: mix(1.4, 2.6, t), yaw: m * 0.12, pitch: mix(0.14, 0.05, t) })
      w.line([-9, 0, 8], [9, 0, 8])
      w.poly([[-9, 0, 8], [9, 0, 8], [9, 9, 8], [-9, 9, 8]], { open: 1, edge: false, tone: 1, angle: -80 })
      w.line([-9, 4.7, 8], [9, 4.7, 8], { blue: 1 })
      w.poly([[m * 2.2, 3.2, 7.98], [m * 4.2, 3.2, 7.98], [m * 4.2, 5, 7.98], [m * 2.2, 5, 7.98]], { tone: 3 })
      const [x0, x1] = [m * -0.6, m * 1.6]
      const rail = (o) => w.line([x0 + o, 0, 6.6], [x1 + o, 5, 7.9], { w: 1.1 })
      rail(-0.34)
      rail(0.34)
      w.line([x0, 0, 6.6], [x1, 5, 7.9], { blue: 1 })
      for (let i = 1; i < 13; i++) {
        const u = i / 13
        w.line([mix(x0, x1, u) - 0.34, 5 * u, mix(6.6, 7.9, u)], [mix(x0, x1, u) + 0.34, 5 * u, mix(6.6, 7.9, u)], { once: 1 })
      }
      const u = mix(0.08, 0.46, t)
      const s = Math.sin(t * 16) * 0.16
      w.peg(mix(x0, x1, u), 6.4, { hero: 1, y: 5 * u, face: m, phase: t * 16, lean: 0.12, hands: [[0.3, 1.55 + s], [0.12, 1.55 - s]] })
      w.peg(m * -2.2, 6.6, { tone: 0, face: m, pose: 'point' })
    },
  },
  machine: {
    words: /\b(process|system|machine|automat|pipeline|workflow|factory|production|manufactur|industrial|operat|logistic|method|standard|quality|tests?|tested|deploy|release|efficien)/i,
    say: 'boxes move along a belt through a machine while a peg figure watches',
    move: 'right',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(-0.8, 0.5, t), y: 1.8, pitch: -0.07, yaw: m * mix(0.08, -0.04, t) })
      w.horizon({ line: false })
      w.line([-9, 0, 9], [9, 0, 9])
      w.box(0, 0.75, 5.6, 9, 0.12, 0.9, { side: 2, front: 1 })
      for (let i = -4; i <= 4; i++) w.line([i, 0, 5.7], [i, 0.75, 5.7], { w: 1.3 })
      for (let i = 0; i < 6; i++) {
        const x = m * (-4.4 + i * 1.6 + ((t * 3.2) % 1.6))
        const done = x * m > 0
        if (Math.abs(x) < 1.1) continue
        if (done) {
          w.box(x, 0.87, 5.75, 0.66, 0.56, 0.5, { front: 1, side: 2 })
          w.line([x, 0.87, 5.74], [x, 1.43, 5.74])
        } else w.box(x, 0.87, 5.8, 0.5 + (i % 2) * 0.2, 0.3 + (i % 3) * 0.1, 0.4, {})
      }
      w.box(0, 0.6, 5.3, 2, 2, 1.6, { blue: 1, side: 2, front: 1 })
      w.box(0, 2.6, 5.9, 0.4, 0.8, 0.4, { side: 2 })
      const g = [w.at([0, 1.75, 5.29]), 0.46 * w.scale([0, 1.75, 5.29])]
      const cog = Array.from({ length: 32 }, (_, i) => {
        const a = (i / 32) * PI * 2 + t * 5
        const r = g[1] * (i % 4 < 2 ? 1 : 0.76)
        return [g[0][0] + Math.cos(a) * r, g[0][1] + Math.sin(a) * r]
      })
      w.blank(cog)
      w.shade(cog, 2)
      cog.forEach((a, i) => i % 2 === 0 && w.stroke([a, cog[i + 1], cog[(i + 2) % 32]], { once: 1 }))
      w.peg(m * 1.75, 3.9, { hero: 1, face: -m, pose: t > 0.4 ? 'point' : 'stand' })
    },
  },
  map: {
    words: /\b(maps?|atlas|survey|place|location|geograph|abroad|international|global|world|countr(y|ies)|explor|navigat|region(al)?|sites?)/i,
    say: 'a peg figure marks a route on a large wall map',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: -m * 0.7, z: mix(0, 0.8, t), yaw: m * 0.1, y: 1.6 })
      w.line([-7, 0, 7], [7, 0, 7])
      w.poly([[-2.8, 0.7, 7], [2.8, 0.7, 7], [2.8, 3.1, 7], [-2.8, 3.1, 7]], { w: 1.2 })
      for (const x of [-1.4, 0, 1.4]) w.line([x, 0.6, 6.99], [x, 3.2, 6.99], { blue: 1 })
      for (const y of [1.3, 1.9, 2.5]) w.line([-2.9, y, 6.99], [2.9, y, 6.99], { blue: 1 })
      const land = bend([[-2.4, 1.1], [-2.2, 2.2], [-1.4, 2.8], [-0.4, 2.4], [0.3, 2.75], [1.3, 2.5], [1.9, 2.8], [2.4, 2], [1.9, 1.3], [0.9, 1.5], [0.1, 1], [-1, 1.35]], true).map(([x, y]) => w.at([x, y, 6.98]))
      w.shade(land, 1)
      w.stroke(land)
      w.curve([[-0.9, 2.6, 6.98], [-0.7, 2.1, 6.98], [-0.2, 1.8, 6.98], [0, 1.1, 6.98]], { soft: 1 })
      const way = bend([[-2 * m, 1.6, 6.97], [-1.3 * m, 2.1, 6.97], [-0.5 * m, 1.75, 6.97], [0.4 * m, 2.1, 6.97], [1.2 * m, 2.1, 6.97]])
      const n = Math.max(3, Math.round(way.length * part(t, -0.3, 0.8)))
      for (let i = 0; i + 2 < n; i += 3) w.line(way[i], way[i + 2], { w: 1.7, once: 1 })
      w.ring(-2 * m, 1.6, 6.97, 0.09, 0.09, { tone: 3 })
      const tip = way[Math.min(way.length - 1, n - 1)]
      if (t > 0.75) w.ring(tip[0], tip[1], 6.96, 0.14, 0.14, { tone: 3 })
      const x = tip[0] + 0.62 * m
      w.peg(x, 6.1, { hero: 1, face: -m, hands: [[0.55, 1.66], [-0.24, 0.74]] })
    },
  },
  clock: {
    words: /\b(time|hours?|days?|weeks?|months?|years?|deadline|faster|quick|schedul|daily|mornings?|minute|on time|thirty)/i,
    say: 'a peg figure hurries past under a big clock',
    move: 'left',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.2, pitch: 0.17, x: 0 })
      w.line([-8, 0, 8], [8, 0, 8])
      w.line([-8, 0.24, 8], [8, 0.24, 8], { soft: 1 })
      w.poly([[-9, 0, 8], [9, 0, 8], [9, 9, 8], [-9, 9, 8]], { open: 1, edge: false, tone: 1, angle: -76 })
      const [cx, cy, r] = [m * 0.5, 3.15, 1.25]
      w.ring(cx, cy, 7.9, r * 1.12, r * 1.12, { tone: 2 })
      w.ring(cx, cy, 7.88, r, r)
      w.line([cx - 1.7, cy, 7.8], [cx + 1.7, cy, 7.8], { blue: 1 })
      w.line([cx, cy - 1.7, 7.8], [cx, cy + 1.7, 7.8], { blue: 1 })
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2
        w.line([cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, 7.8], [cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94, 7.8], { once: 1, w: i % 3 ? 0.8 : 1.5 })
      }
      const a = 1.2 - t * 9
      const b = 2.5 - t * 0.75
      w.line([cx, cy, 7.8], [cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76, 7.8], { w: 1.4 })
      w.line([cx, cy, 7.8], [cx + Math.cos(b) * r * 0.48, cy + Math.sin(b) * r * 0.48, 7.8], { w: 2 })
      w.peg(m * mix(2.8, -2.4, t), 6, { hero: 1, face: -m, phase: t * 18, lean: 0.12 })
    },
  },
  handshake: {
    words: /\b(clients?|deal|agree(d|ment)?|contract|partnership|commission(ed)?|sponsor|sold|sell|hire|recruit|relationship|account|broker)/i,
    say: 'two peg figures walk up to each other and shake hands',
    move: 'in',
    draw(w, t, v) {
      w.cam({ y: 1.45, z: mix(0, 1.2, t) })
      w.horizon({ rays: [-1300, -400, 400, 1300] })
      facade(w, -4.6, 13, 3.4, 4.6, { cols: 2, rows: 3 })
      facade(w, 4.8, 12, 4, 3.8, { roof: 1.5 })
      const u = part(t, 0, 0.55)
      const x = mix(1.9, 0.62, u)
      const shake = t > 0.55 ? Math.sin(t * 34) * 0.05 : 0
      const walk = u < 1 ? { phase: t * 12 } : {}
      const h = u < 0.75 ? { ...walk } : { hands: [[0.6, 1.1 + shake], [-0.25, 0.74]] }
      w.peg(x, 5, { face: -1, ...h, tone: v > 0.5 ? 1 : 0 })
      w.peg(-x, 5, { hero: 1, face: 1, ...h })
    },
  },
  lens: {
    words: /\b(inspect|measur|research|test|check|audit|examin|investigat|lab(oratory)?|scien|experiment|observ|detail|find|found|discover|bug|precis|trial)/i,
    say: 'a peg figure bends over a tripod and takes a measurement',
    move: 'right',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(-0.6, 0.4, t), y: 1.4, yaw: m * mix(0.05, -0.05, t) })
      hill(w, -30, 40, 5, 60, 1)
      w.horizon({})
      w.line([m * 3.4, 0, 14], [m * 3.4, 3, 14], { w: 1.4 })
      for (let i = 0; i < 6; i++) if (i % 2) w.poly([[m * 3.4 - 0.12, i * 0.5, 14], [m * 3.4 + 0.12, i * 0.5, 14], [m * 3.4 + 0.12, i * 0.5 + 0.5, 14], [m * 3.4 - 0.12, i * 0.5 + 0.5, 14]], { tone: 3, once: 1 })
      w.peg(m * 4, 14, { face: -m })
      const x = m * 0.35
      w.peg(x - m * 0.72, 5, { hero: 1, face: m, lean: mix(0.05, 0.16, part(t, 0, 0.5)), hands: [[0.48, 1.3], [0.4, 1.2]] })
      for (const [a, z] of [[-0.55, 5], [0.55, 5], [0, 5.6]]) w.line([x, 1.3, 5], [x + a, 0, z], { w: 1.3 })
      w.box(x, 1.3, 4.9, 0.36, 0.3, 0.3, { front: 2, blue: 1 })
      w.box(x + m * 0.3, 1.4, 4.95, 0.26, 0.14, 0.14, { front: 3 })
      const [a, b] = [w.at([x + m * 0.45, 1.47, 5]), w.at([m * 3.4, 1.8, 14])]
      const n = Math.round(mix(1, 7, part(t, 0.3, 0.9)))
      for (let i = 0; i < n; i++) w.paper.line([mix(a[0], b[0], i / 7), mix(a[1], b[1], i / 7)], [mix(a[0], b[0], (i + 0.5) / 7), mix(a[1], b[1], (i + 0.5) / 7)], { once: 1 })
    },
  },
  care: {
    words: /\b(car(e|es|ing|ed)\b|health|patient|hospital|clinic|nurs(e|es|ing)\b|doctor|medic|help(s|ed|ing)?|therap|child(ren)?|famil|elder|social|charit|welfare|safe(ty)?|accessib|serv(e|ed|ice|ices)|look(s)? after|keep alive)/i,
    say: 'one peg figure brings a cup to another who is sitting down',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.4, z: mix(0, 0.7, t), x: m * 0.2 })
      room(w, { x: 3.8, z: 7.2, tone: 0 })
      w.poly([[m * 0.6, 1.2, 7.2], [m * 2.4, 1.2, 7.2], [m * 2.4, 2.6, 7.2], [m * 0.6, 2.6, 7.2]], { tone: 1 })
      w.line([m * 1.5, 1.2, 7.2], [m * 1.5, 2.6, 7.2])
      w.box(m * 1.35, 0, 5.4, 1.1, 0.5, 0.9, { side: 2, front: 1, blue: 1 })
      w.box(m * 1.8, 0.5, 5.4, 0.2, 0.9, 0.9, { front: 1, side: 2 })
      const u = part(t, 0, 0.6)
      w.peg(m * 1.25, 5.3, { sit: 1, y: 0.02, face: -m, hands: [[mix(0.3, 0.5, u), mix(0.8, 1.02, u)], [0.1, 0.74]] })
      for (const a of [0.55, 0.78]) w.line([m * a, 0.5, 5.2], [m * (a - 0.06), 0, 5.2], { w: 1.2 })
      const f = w.peg(m * mix(-1.5, -0.2, u), 5, { hero: 1, face: m, phase: u < 1 ? t * 14 : undefined, hands: [[0.52, 1.02], [-0.22, 0.76]] })
      const [x, y] = f.hand
      const k = f.k
      const cup = [[x, y - 0.13 * k], [x + 0.17 * k * m, y - 0.13 * k], [x + 0.14 * k * m, y + 0.05 * k], [x + 0.03 * k * m, y + 0.05 * k]]
      w.blank(cup)
      cup.forEach((a, i) => w.paper.line(a, cup[(i + 1) % 4], { once: 1 }))
      const s = y - (0.2 + ((t * 3) % 1) * 0.1) * k
      w.stroke(bend([[x + 0.08 * k * m, s], [x + 0.12 * k * m, s - 0.08 * k], [x + 0.05 * k * m, s - 0.17 * k]]), { soft: 1, once: 1 })
    },
  },
  shop: {
    words: /\b(shop|store|retail|market|trade|counter|till\b|cashier|business|company|brand|product|launch|start-?up|commerce|merchandis)/i,
    say: 'a small shop with an awning, peg figures queuing at the counter',
    move: 'out',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: -m * 1.4, y: 1.6, z: mix(1, 0, t), yaw: m * 0.16 })
      w.horizon({ rays: [-900, 900] })
      w.box(0, 0, 7, 4.6, 3.6, 2.4, { blue: 1, side: 2 })
      w.poly([[-1.9, 0.95, 6.98], [1.9, 0.95, 6.98], [1.9, 2.3, 6.98], [-1.9, 2.3, 6.98]], { tone: 3 })
      w.peg(m * 0.6, 7.05, { hero: 1, y: 0.28, face: -m, pose: t % 0.4 > 0.2 ? 'hold' : 'reach' })
      w.box(0, 0, 6.6, 4.1, 0.95, 0.4, { side: 2 })
      const drop = [[-2.3, 2.75, 7], [2.3, 2.75, 7], [2.5, 2.3, 6], [-2.5, 2.3, 6]]
      w.poly(drop, {})
      for (let i = 0; i < 9; i++) if (i % 2 === 0) w.poly([[mix(-2.3, 2.3, i / 9), 2.75, 7], [mix(-2.3, 2.3, (i + 1) / 9), 2.75, 7], [mix(-2.5, 2.5, (i + 1) / 9), 2.3, 6], [mix(-2.5, 2.5, i / 9), 2.3, 6]], { tone: 2, once: 1 })
      for (let i = 3; i >= 0; i--) w.peg(m * (-0.9 - i * 1.05 + part(t, 0.2, 0.7) * 0.9), 5.4 - i * 0.18, { face: m, tone: i % 2, phase: t > 0.2 && t < 0.7 ? t * 14 + i : undefined })
    },
  },
  window: {
    words: /\b(why|think|thought|idea|imagin|dream|reason|believe|want|quiet|slow|hope|curious|question|listen)/i,
    say: 'a peg figure looks out of a tall window',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(1.3, 0.8, t), z: mix(0, 1, t), yaw: -m * 0.12 })
      room(w, { x: 3.4, z: 6.6, tone: 2 })
      const [a, b] = [-1.5, 1.5]
      w.poly([[a, 0.7, 6.6], [b, 0.7, 6.6], [b, 2.8, 6.6], [a, 2.8, 6.6]], { w: 1.2 })
      const ridge = [...bend([[a, 1.3, 6.59], [-0.8, 1.7, 6.59], [0, 1.45, 6.59], [0.8, 1.85, 6.59], [b, 1.5, 6.59]]), [b, 0.7, 6.59], [a, 0.7, 6.59]].map(w.at)
      w.shade(ridge, 1)
      w.curve([[a, 1.3, 6.59], [-0.8, 1.7, 6.59], [0, 1.45, 6.59], [0.8, 1.85, 6.59], [b, 1.5, 6.59]])
      const c = mix(-0.7, 0.5, t)
      w.curve([[c - 0.4, 2.35, 6.59], [c - 0.2, 2.52, 6.59], [c + 0.15, 2.5, 6.59], [c + 0.4, 2.35, 6.59], [c - 0.4, 2.35, 6.59]], { once: 1 })
      w.line([0, 0.7, 6.55], [0, 2.8, 6.55], { w: 1.5 })
      w.line([a, 1.95, 6.55], [b, 1.95, 6.55], { w: 1.3 })
      w.poly([[a, 0.01, 6.3], [b, 0.01, 6.3], [b + 1, 0.01, 3], [a - 1, 0.01, 3]], { tone: 1, edge: false, open: 1, angle: 80 })
      w.peg(-m * 0.55, 5.4, { hero: 1, face: m, pose: t > 0.5 ? 'think' : 'stand' })
    },
  },
  fork: {
    words: /\b(chang|decid|decision|chose|choose|turn(ed|ing)?|instead|switch|replac|alternativ|swap|transform|option|challeng|problem|awkward)/i,
    say: 'a peg figure stands where a path divides, by a signpost',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: mix(1.7, 3, t), pitch: mix(0, -0.12, t) })
      hill(w, -46, 8, 7, 80, 1)
      hill(w, 0, 50, 6, 74, 0)
      w.horizon({ rays: 0 })
      const road = (pts) => {
        const q = pts.map(w.at).filter(Boolean)
        w.shade(q, 1, 82)
      }
      road([[-1.2, 0, 1], [1.2, 0, 1], [1, 0, 6.5], [10, 0, 32], [8, 0, 32], [0, 0, 8.6], [-8, 0, 32], [-10, 0, 32], [-1, 0, 6.5]])
      w.curve([[1.2, 0, 1], [1.05, 0, 4], [1.3, 0, 7.5], [4, 0, 15], [10, 0, 32]])
      w.curve([[-1.2, 0, 1], [-1.05, 0, 4], [-1.3, 0, 7.5], [-4, 0, 15], [-10, 0, 32]])
      w.curve([[8, 0, 32], [2.6, 0, 15], [0, 0, 8.8], [-2.6, 0, 15], [-8, 0, 32]])
      w.line([0, 0, 9.4], [0, 2.9, 9.4], { w: 1.6 })
      for (const [s, y] of [[1, 2.35], [-1, 1.8]]) w.poly([[0, y, 9.35], [s * 1.2, y, 9.35], [s * 1.5, y + 0.2, 9.35], [s * 1.2, y + 0.4, 9.35], [0, y + 0.4, 9.35]], { tone: s === m ? 2 : 0 })
      const u = part(t, 0.55, 1)
      w.peg(m * u * 0.9, 5.6 + u * 1.4, { hero: 1, face: t < 0.3 ? -m : m, pose: u ? undefined : 'think', phase: u ? t * 16 : undefined })
    },
  },
  crates: {
    words: /\b(deliver|ship(ped|ping)?|move(d|s)?|carr(y|ied)|pack|load|suppl|transport|warehouse|stock|parcel|lift(ed)?|collect|gather|reuse|recycl|clean(ed)?)/i,
    say: 'a peg figure carries a crate to a growing stack',
    move: 'right',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(-0.8, 0.5, t), y: 1.6, yaw: m * 0.06 })
      w.horizon({ line: false })
      w.line([-9, 0, 9.5], [9, 0, 9.5])
      const at = [[1.1, 0], [2.05, 0], [3, 0], [1.55, 0.86], [2.5, 0.86], [2.05, 1.72]]
      const n = 3 + Math.floor(t * 2.99)
      at.slice(0, n).forEach(([x, y], i) => {
        w.box(m * x, y, 6.4, 0.88, 0.84, 0.8, { side: 2, front: i % 3 === 1 ? 1 : 0, blue: i === 0 })
        w.line([m * x - 0.44, y + 0.42, 6.39], [m * x + 0.44, y + 0.42, 6.39], { once: 1 })
      })
      const u = (t * 2.99) % 1
      const f = w.peg(m * mix(-2, 0, u), 5.4, { hero: 1, face: m, phase: t * 20, hands: [[0.52, 0.95], [0.46, 0.92]] })
      const x = m * mix(-2, 0, u) + 0.56 * m
      if (f) w.box(x, 0.9, 5.3, 0.7, 0.62, 0.5, { side: 2 })
    },
  },
  stars: {
    words: /\b(next|future|goal|vision|stars?\b|night|one day|ambitio|source to|someday|plan to|hope to|telescope)/i,
    say: 'a peg figure looks up at the night sky through a telescope',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.4, pitch: mix(0.1, 0.24, t) })
      const p = w.paper
      const y = w.at([0, 0, 60])[1]
      p.shade([[0, 0], [1600, 0], [1600, y], [0, y]], 2, -38)
      for (let i = 0; i < 19; i++) {
        const [x, sy] = [(i * 463 + 90) % 1600, ((i * 211 + 40) % 620) + t * 170 - 60]
        if (sy > y - 60) continue
        const r = (i % 3 === 0 ? 26 : 14) * (1 + 0.3 * Math.sin(t * 20 + i))
        p.blank(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * 0.785) * r * (k % 2 ? 0.35 : 1), sy + Math.sin(k * 0.785) * r * (k % 2 ? 0.35 : 1)]))
      }
      const moon = w.at([m * 12, 21, 60])
      p.blank(bend(Array.from({ length: 8 }, (_, k) => [moon[0] + Math.cos(k * 0.785) * 74, moon[1] + Math.sin(k * 0.785) * 74]), true))
      p.stroke(bend(Array.from({ length: 8 }, (_, k) => [moon[0] + Math.cos(k * 0.785) * 74, moon[1] + Math.sin(k * 0.785) * 74]), true))
      hill(w, -60, 60, 3, 50, 3)
      w.poly([[-30, 0, 49], [30, 0, 49], [30, 0, 1], [-30, 0, 1]], { edge: false })
      w.horizon({ rays: 0, line: false })
      w.line([-40, 0, 49], [40, 0, 49])
      const c = [m * 0.5, 1.35, 6]
      const a = mix(0.45, 0.7, t)
      for (const d of [-0.5, 0.1, 0.55]) w.line(c, [c[0] + d, 0, 6], { w: 1.3 })
      const tube = (r, s) => [c[0] + m * (Math.cos(a) * r - Math.sin(a) * s), c[1] + Math.sin(a) * r + Math.cos(a) * s, 5.95]
      w.poly([tube(-0.75, -0.08), tube(1.1, -0.15), tube(1.1, 0.15), tube(-0.75, 0.08)], { tone: 2 })
      w.peg(m * -0.62, 6, { hero: 1, face: m, lean: 0.08, hands: [[0.45, 1.12], [-0.22, 0.74]] })
    },
  },
  stairs: {
    words: /\b(step(s)?|stage by|level|progress|advance|floor|career|apprentic|junior|intern|gradual|advanced)/i,
    say: 'a peg figure goes up a flight of steps',
    move: 'up',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * -0.6, y: mix(1.5, 2.3, t), pitch: 0.08, yaw: m * 0.05 })
      w.line([-9, 0, 9], [9, 0, 9], { soft: 1 })
      w.horizon({ line: false, rays: [-900, 900] })
      const n = 9
      for (let i = n - 1; i >= 0; i--) {
        const x0 = m * (-1.9 + i * 0.62)
        const x1 = m * (-1.9 + n * 0.62)
        const h = (i + 1) * 0.34
        const lo = Math.min(x0, x1)
        w.box((x0 + x1) / 2, h - 0.34, 6, Math.abs(x1 - lo) + (m < 0 ? 0 : 0), 0.34, 1.7, { side: 2, front: i % 2 ? 1 : 0 })
      }
      w.line([m * -2.2, 0, 5.9], [m * 4, 3.4, 5.9], { blue: 1 })
      w.line([m * -2.2, 0.9, 7.8], [m * 3.7, 4.2, 7.8], { soft: 1 })
      const u = mix(0.6, 5.6, t)
      w.peg(m * (-1.9 + (u + 0.5) * 0.62), 6.6, { hero: 1, y: (Math.floor(u) + 1) * 0.34, face: m, phase: t * 16 })
    },
  },
  bed: {
    words: /\b(water(ing|ed)|maint(ain|enance)|tend(s|ed|ing)?\b|nurtur|allot|compost|rain garden|basin|irrigat|vegetable|weed)/i,
    say: 'a peg figure waters a long bed of plants',
    move: 'right',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(-0.7, 0.6, t), y: 1.75, pitch: -0.08 })
      w.horizon({ rays: [-1200, 1200] })
      for (let i = -5; i <= 5; i++) w.line([i * 1.3, 0, 13], [i * 1.3, 1.1, 13], { once: 1 })
      w.line([-8, 0.9, 13], [8, 0.9, 13], { once: 1 })
      w.line([-8, 0.4, 13], [8, 0.4, 13], { once: 1 })
      const x = m * mix(-1.9, 0.9, t)
      const f = w.peg(x, 6.4, { hero: 1, face: m, phase: t * 9, hands: [[0.5, 0.98], [-0.22, 0.78]] })
      const [a, b] = f.hand
      const k = f.k
      const can = [[a - 0.05 * k * m, b], [a + 0.3 * k * m, b], [a + 0.32 * k * m, b + 0.3 * k], [a - 0.07 * k * m, b + 0.3 * k]]
      w.blank(can)
      w.shade(can, 2)
      can.forEach((c, i) => w.paper.line(c, can[(i + 1) % 4]))
      w.paper.line([a + 0.32 * k * m, b + 0.2 * k], [a + 0.72 * k * m, b + 0.02 * k], { w: 1.8 })
      for (let i = 0; i < 6; i++) {
        const d = ((t * 5 + i * 0.17) % 1) * 0.55
        w.paper.line([a + (0.74 + i * 0.04) * k * m, b + (0.04 + d) * k], [a + (0.77 + i * 0.045) * k * m, b + (0.12 + d) * k], { once: 1, w: 0.8 })
      }
      w.box(0, 0, 4.4, 7, 0.3, 1, { blue: 1, front: 1, top: 2 })
      for (let i = 0; i < 9; i++) {
        const px = (i - 4) * 0.74
        const wet = part((x * m + 1.6 - px * m) / 1.4, 0, 1)
        plant(w, px, 4.9, 0.75, 0.35 + wet * 0.6, 0.12 * (i % 2 ? 1 : -1), 0.3)
      }
    },
  },
  town: {
    words: /(?!)/,
    say: 'roofs of a town seen from above',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ x: m * mix(-2, 0, t), y: mix(13, 11, t), z: mix(-4, 0, t), pitch: -0.42 })
      hill(w, -80, 20, 12, 110, 1)
      hill(w, -10, 80, 9, 104, 0)
      w.horizon({ rays: 0 })
      for (let r = 4; r >= 0; r--) {
        const z = 11 + r * 8
        for (let i = -4; i <= 4; i++) {
          if ((i * 3 + r * 5) % 7 === 3) continue
          const x = i * 4.4 + (r % 2) * 1.7 + ((i * 7 + r * 3 + 40) % 5) * 0.16
          if (Math.abs(x) > z * 0.72) continue
          const h = 2 + ((i * 5 + r * 3 + 40) % 4) * 0.7
          const wide = 2.5 + ((i + r + 9) % 3) * 0.4
          w.box(x, 0, z, wide, h, 2.6, { side: 2, once: r > 1 })
          // a pitched roof
          const y = h + 1.2
          w.poly([[x - wide / 2, h, z], [x + wide / 2, h, z], [x + wide / 2, y, z + 1.3], [x - wide / 2, y, z + 1.3]], { tone: (i + r + 8) % 3 === 0 ? 2 : 1, angle: 70, once: r > 1 })
          w.poly([[x + (x > 0 ? -wide : wide) / 2, h, z], [x + (x > 0 ? -wide : wide) / 2, y, z + 1.3], [x + (x > 0 ? -wide : wide) / 2, h, z + 2.6]], { once: 1 })
          if (r < 3 && i % 2) w.poly([[x - 0.3, h * 0.25, z - 0.01], [x + 0.3, h * 0.25, z - 0.01], [x + 0.3, h * 0.7, z - 0.01], [x - 0.3, h * 0.7, z - 0.01]], { tone: 3, once: 1 })
        }
      }
      // an arrow in the sky: here
      const a = w.at([m * 1.2, 4, 24])
      const y = a[1] - 60 + Math.abs(Math.sin(t * 9)) * 34
      const q = [[-34, -190], [34, -190], [34, -80], [84, -80], [0, 40], [-84, -80], [-34, -80]].map(([p, s]) => [a[0] + p, y + s])
      w.blank(q)
      w.shade(q, 3)
      q.forEach((c, i) => w.paper.line(c, q[(i + 1) % 7], { w: 1.2 }))
    },
  },
  portrait: {
    words: /(?!)/,
    say: 'a peg figure in a shaded coat, seen from the waist up, without a face',
    move: 'in',
    draw(w, t, v) {
      const m = v > 0.5 ? -1 : 1
      w.cam({ y: 1.36, z: mix(0, 0.5, t) })
      const q = [w.at([-6, 0.7, 9]), w.at([6, 0.7, 9])]
      w.paper.line(q[0], q[1], { soft: 1 })
      facade(w, m * -4.4, 11, 3.6, 4.4, { cols: 2, rows: 3, door: false })
      tree(w, m * 4.2, 10, 4)
      const back = [w.at([m * 0.5, 2.6, 5]), w.at([m * 2.4, 2.6, 5]), w.at([m * 1.9, 0, 5]), w.at([m * 0.2, 0, 5])]
      w.shade(back, 1)
      w.peg(0, 3, { hero: 1, face: t > 0.45 ? m : -m, hands: t > 0.6 ? [[0.44, 1.62 + Math.sin(t * 24) * 0.04], [-0.27, 0.74]] : [[0.27, 0.72], [-0.27, 0.72]], s: 1 })
      w.paper.line([800, 0], [800, 900], { blue: 1 })
      w.paper.line([0, 300], [1600, 300], { blue: 1 })
    },
  },
  end: {
    words: /(?!)/,
    say: 'the word END over a road, with a peg figure walking away',
    move: 'out',
    draw(w, t) {
      w.cam({ y: mix(1.7, 2.4, t), z: mix(0.8, 0, t), pitch: 0.13 })
      hill(w, -50, 12, 7, 80, 2)
      hill(w, -6, 50, 5, 74, 1)
      w.horizon({ line: false, rays: 0 })
      w.line([-60, 0, 73], [60, 0, 73])
      w.poly([[-1.6, 0, 0.6], [1.6, 0, 0.6], [0.5, 0, 73], [-0.5, 0, 73]], { tone: 1, angle: 86 })
      w.peg(0, mix(7, 13, t), { hero: 1, phase: t * 14 })
    },
  },
}

function chart(w, t, v, way) {
  const m = v > 0.5 ? -1 : 1
  w.cam({ x: m * 0.5, z: way < 0 ? mix(0, 0.7, t) : mix(0.7, 0, t), yaw: -m * 0.07, y: 1.6 })
  w.line([-7, 0, 7], [7, 0, 7])
  const c = -0.7 * m
  w.poly([[c - 2.1, 0.75, 7], [c + 2.1, 0.75, 7], [c + 2.1, 3.1, 7], [c - 2.1, 3.1, 7]], { w: 1.2 })
  w.line([c - 1.8, 1, 6.98], [c - 1.8, 2.95, 6.98], { once: 1 })
  w.line([c - 1.8, 1, 6.98], [c + 1.9, 1, 6.98], { once: 1 })
  for (const y of [1.5, 2, 2.5]) w.line([c - 2, y, 6.98], [c + 2, y, 6.98], { blue: 1 })
  const tops = []
  for (let i = 0; i < 5; i++) {
    const full = way < 0 ? 1.7 - i * 0.29 : 0.5 + i * 0.29
    const h = full * part(t, -0.5 + i * 0.12, 0.35 + i * 0.13)
    const x = c - 1.4 + i * 0.7
    if (h < 0.05) continue
    w.poly([[x - 0.23, 1, 6.97], [x + 0.23, 1, 6.97], [x + 0.23, 1 + h, 6.97], [x - 0.23, 1 + h, 6.97]], { tone: i === 4 ? 3 : 1 })
    tops.push([x, 1 + h + 0.16, 6.96])
  }
  if (tops.length > 2) w.curve(tops, { w: 1.2 })
  w.peg(c + 2.55 * m, 6, { hero: 1, face: -m, hands: [[0.62, way < 0 ? mix(1.75, 1.3, t) : mix(1.2, 1.75, t)], [-0.25, 0.74]] })
}

// shots that suit a note nothing else matches, in the order they are tried
const PLAIN = {
  open: ['door', 'street', 'road', 'crowd', 'hills', 'stairs', 'window', 'fork'],
  then: ['window', 'table', 'fork', 'road', 'stairs', 'crowd', 'clock', 'hills', 'door'],
}
// a table of its own for each note: the best fit first
const KEYS = Object.keys(SHOTS)
export function pick(note, about, { used = {}, near = [], first = false, seed = 0 } = {}) {
  let best = null
  let top = 0
  for (const k of KEYS) {
    const re = SHOTS[k].words
    if (near.includes(k)) continue
    // every different word that fits counts; the note itself counts for more than what surrounds it
    const count = (text) => new Set((String(text).match(new RegExp(re.source, 'gi')) || []).map((x) => x.toLowerCase())).size
    const own = count(note)
    const s = own * 3 + (own ? 0 : count(about) * 1.2) - (used[k] || 0) * 1.35
    if (s > top) [best, top] = [k, s]
  }
  if (best) return best
  const list = first ? PLAIN.open : PLAIN.then
  const free = list.filter((k) => !near.includes(k))
  const least = Math.min(...free.map((k) => used[k] || 0))
  const pool = free.filter((k) => (used[k] || 0) === least)
  return pool[seed % Math.min(pool.length, 3)]
}

export const STEPS = 14 // drawings in a shot
export const KEY = { end: 0.35, bricks: 0.75, sprout: 0.8, screen: 0.8, plan: 0.75, door: 0.45, handshake: 0.7, care: 0.65, portrait: 0.3, oven: 0.6, fork: 0.35, stars: 0.4, machine: 0.45 }

// One tracing of a shot: { under, ops } as lists of { k, d }.
const cache = new Map()
export function trace(shot, seed, weight, t, tracing = 0) {
  const id = `${shot}/${seed}/${weight}/${t.toFixed(3)}/${tracing}`
  const hit = cache.get(id)
  if (hit) return hit
  const w = stage(seed * 31 + tracing * 977 + Math.round(t * 1000), weight)
  SHOTS[shot].draw(w, t, (seed % 97) / 97)
  const out = { ops: w.ops, under: w.under }
  if (cache.size > 260) cache.clear()
  cache.set(id, out)
  return out
}
export const arrows = (shot, seed, weight) => moves(SHOTS[shot].move, hash(shot) + seed, weight)
