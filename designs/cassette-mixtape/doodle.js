// Small drawings made from a number, the kind drawn on an inlay card while the tape is copying.
export function random(seed) {
  let a = (seed * 2654435761) >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (v) => v.toFixed(1)
const smooth = (pts) => {
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) d += `Q${n(pts[i][0])} ${n(pts[i][1])} ${n((pts[i][0] + pts[i + 1][0]) / 2)} ${n((pts[i][1] + pts[i + 1][1]) / 2)}`
  return d
}

// All of them are drawn in a 100 by 60 box.
const KINDS = [
  // a spring
  (r) => {
    const turns = 5 + Math.floor(r() * 4)
    const pts = []
    for (let i = 0; i <= turns * 10; i++) {
      const a = (i / 10) * Math.PI * 2
      pts.push([12 + (i / (turns * 10)) * 76 + Math.cos(a) * 9, 30 + Math.sin(a) * (15 + r() * 2)])
    }
    return smooth(pts)
  },
  // a flower gone round once too often
  (r) => {
    const k = 5 + Math.floor(r() * 3)
    const pts = []
    for (let i = 0; i <= 90; i++) {
      const a = (i / 80) * Math.PI * 2
      const q = 15 + 10 * Math.sin(a * k) + r() * 1.6
      pts.push([50 + Math.cos(a) * q, 30 + Math.sin(a) * q])
    }
    return `${smooth(pts)}M46 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0`
  },
  // a snail shell
  (r) => {
    const pts = []
    for (let i = 0; i <= 70; i++) {
      const a = i / 5
      pts.push([50 + Math.cos(a) * i * 0.37 + r() * 0.8, 30 + Math.sin(a) * i * 0.35 + r() * 0.8])
    }
    return smooth(pts)
  },
  // three waves
  (r) => {
    let d = ''
    for (let k = 0; k < 3; k++) {
      const pts = []
      for (let i = 0; i <= 44; i++) pts.push([10 + i * 1.85, 16 + k * 13 + Math.sin(i / 2.6 + k) * (4 + r())])
      d += smooth(pts)
    }
    return d
  },
  // stars in one stroke
  (r) => {
    let d = ''
    for (const [x, y, s] of [[26, 34, 15], [58, 22, 11], [82, 40, 8]]) {
      const t = r()
      for (let i = 0; i <= 5; i++) {
        const a = t + (i * 4 * Math.PI) / 5
        d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * s + r())} ${n(y + Math.sin(a) * s + r())}`
      }
    }
    return d
  },
  // a zigzag, gone over twice
  (r) => {
    let d = ''
    for (let k = 0; k < 2; k++) for (let i = 0; i <= 11; i++) d += `${i ? 'L' : 'M'}${n(10 + i * 7.3 + r() * 2)} ${n((i % 2 ? 14 : 46) + r() * 4)}`
    return d
  },
]
export const doodle = (seed) => {
  const r = random(seed + 7)
  return KINDS[seed % KINDS.length](r)
}
