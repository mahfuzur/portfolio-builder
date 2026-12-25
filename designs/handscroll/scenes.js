// The painting. Each scene is a list of patches in the order they are laid down, measured from its own left edge.
// None of it copies an existing painting, and none of it says anything the résumé does not.
import { mix, patch, random, shift, stroke, curve, veil } from './ink'
import { bamboo, farHill, hill, pine, plum, rock, shore, water } from './nature'
import { birds, boat, restHouse, road, studyHut, workshop } from './built'

const fall = (r, pts, w, tone) => {
  const way = curve(pts, 0.8)
  return [-0.5, -0.22, 0.08, 0.3, 0.5].map((q, i) => stroke(way.map(([x, y], k) => [x + q * w * (1 + k / way.length), y]), 0.42, tone * (i % 2 ? 0.7 : 1), { shape: 'lift', dry: i % 2 ? 0.5 : 0.2 }))
}

// Beside the name: hardly anything. Hills so far off that they could be weather.
export const title = (seed, w) => {
  const r = random(`${seed} title`)
  return [farHill(r, { x: w - 34, w: 50, top: 68, base: 92, tone: 0.1, edge: false }), farHill(r, { x: w - 6, w: 58, top: 58, base: 92, tone: 0.13, edge: false })]
}

// A river's source: water coming out between rocks.
export const spring = (seed) => {
  const r = random(`${seed} spring`)
  const out = [
    farHill(r, { x: 6, w: 74, top: 26, base: 66, tone: 0.16 }),
    farHill(r, { x: 58, w: 70, top: 16, base: 66, tone: 0.2 }),
    hill(r, { x: 60, w: 78, top: 30, base: 88, peak: 0.56, trees: 6 }),
  ]
  out.push(patch([veil(curve([[90, 49], [92.4, 49], [94, 62], [94.5, 84], [82, 86], [86.5, 70], [89, 58], [90, 49]], 1), 1, 'flat'), ...fall(r, [[91, 50], [90, 58], [88.5, 64], [88, 74]], 3.4, 0.6), ...fall(r, [[88, 74], [86, 79], [80, 84]], 5, 0.55)], { time: 1.4 }))
  out.push(
    rock(r, { x: 92, y: 81, w: 20, h: 24 }),
    rock(r, { x: 71, y: 82, w: 17, h: 17 }),
    pine(r, { x: 120, y: 80, h: 44, lean: -0.16 }),
    rock(r, { x: 108, y: 89, w: 24, h: 14 }),
    rock(r, { x: 60, y: 90, w: 15, h: 9 }),
    water(r, { x: 30, w: 62, y0: 85, y1: 95, count: 9 }),
    rock(r, { x: 48, y: 94, w: 9, h: 5 }),
  )
  return { patches: out, w: 146 }
}

// A road over the hills with a rest house for each job. Past six there is a second range behind.
export const mountainRoad = (seed, jobs) => {
  const r = random(`${seed} road`)
  const n = jobs.length
  const gap = n > 6 ? 36 : 44
  const w = 58 + (n - 1) * gap + 34
  const at = jobs.map((job, i) => ({ x: 42 + i * gap, y: [67, 58, 71, 62][i % 4] + r.in(-2, 2), job }))
  const out = []
  if (n > 6) for (let x = 10; x < w - 60; x += r.in(54, 72)) out.push(farHill(r, { x, w: r.in(80, 100), top: r.in(6, 18), base: 58, tone: 0.15 }))
  for (let x = -6; x < w - 40; x += r.in(44, 60)) out.push(farHill(r, { x, w: r.in(62, 84), top: r.in(20, 34), base: 64, tone: 0.18 }))
  at.forEach((h, i) => {
    if (i % 2 === 0) out.push(hill(r, { x: h.x - 26, w: r.in(58, 70), top: h.y - r.in(40, 48), base: h.y + 14, trees: 4 }))
    else out.push(hill(r, { x: h.x - 18, w: r.in(44, 52), top: h.y - r.in(20, 27), base: h.y + 12, trees: 3, scale: 0.85 }))
  })
  const way = [[-4, 86], [16, 80]]
  at.forEach((h, i) => {
    way.push([h.x - 6, h.y + 3.4], [h.x + 9, h.y + 3])
    if (at[i + 1]) way.push([h.x + gap * 0.42, mix(h.y, at[i + 1].y, 0.4) + 6], [h.x + gap * 0.6, mix(h.y, at[i + 1].y, 0.6) + 8])
  })
  way.push([at.at(-1).x + 26, 80], [w + 2, 86])
  out.push(...road(r, way))
  at.forEach((h, i) => {
    out.push(restHouse(r, { x: h.x + 2, y: h.y + 1, form: i + Math.floor(r.in(0, 3)), smoke: h.job.current }))
    if (i % 3 === 0) out.push(pine(r, { x: h.x - 15, y: h.y + 6, h: r.in(24, 30), time: 2.2 }))
    if (i % 3 === 1) out.push(rock(r, { x: h.x + 11, y: h.y + 5, w: 11, h: 8 }))
    if (i % 3 === 2) out.push(rock(r, { x: h.x - 18, y: h.y + 6, w: 9, h: 6 }), pine(r, { x: h.x + 16, y: h.y + 6, h: r.in(20, 25), time: 2 }))
  })
  // the near side of the valley: clumps of rock and grass, with gaps
  for (let x = r.in(-4, 6); x < w - 30; x += r.in(58, 96)) {
    out.push(shore(r, { x, w: r.in(36, 54), y: 96, rise: 4, grass: 6 }))
    const big = r.in(13, 20)
    out.push(rock(r, { x: x + r.in(8, 14), y: 95, w: big, h: big * r.in(0.6, 0.85) }))
    if (r() < 0.6) out.push(rock(r, { x: x + big + r.in(6, 12), y: 96, w: big * 0.5, h: big * 0.3 }))
  }
  if (n > 1) out.push(birds(r, { x: w - 50, y: 18 }))
  return { patches: out, w, notes: at.map((h) => ({ x: h.x + 2, y: h.y + 9, text: h.job.year })).filter((x) => x.text) }
}

// One workshop of the village by the river.
export const village = (seed, i, last) => {
  const r = random(`${seed} village ${i}`)
  const out = []
  const w = 66
  if (i % 2 === 0) out.push(farHill(r, { x: -8, w: 78, top: r.in(28, 38), base: 66, tone: 0.16 }))
  else out.push(farHill(r, { x: 4, w: 54, top: r.in(38, 46), base: 68, tone: 0.13 }), farHill(r, { x: 30, w: 44, top: r.in(42, 50), base: 68, tone: 0.16 }))
  if (i % 3 === 0) out.push(bamboo(r, { x: 14, y: 72, h: 42, stems: 5, spread: 17, tone: 0.9, time: 2.2 }))
  if (i % 3 === 1) out.push(pine(r, { x: 54, y: 73, h: 40, lean: -0.15, time: 2.6 }))
  if (i % 3 === 2) out.push(hill(r, { x: -4, w: 40, top: 44, base: 76, scale: 0.85, trees: 5 }))
  out.push(shore(r, { x: 0, w: 66, y: 76, rise: 4 }))
  out.push(workshop(r, { x: i % 3 === 1 ? 28 : 36, y: 76, form: i }))
  out.push(water(r, { x: -4, w: 74, y0: 84, y1: 96, count: 8 }))
  if (i % 2 === 0) out.push(boat(r, { x: 14, y: 90, s: 0.9, sail: i % 4 === 2 }))
  else out.push(rock(r, { x: 56, y: 88, w: 10, h: 6 }))
  if (last) out.push(birds(r, { x: 20, y: 20, count: 4 }))
  return { patches: out, w }
}

// The river goes on under the writing.
export const river = (seed, w) => {
  const r = random(`${seed} river ${Math.round(w)}`)
  const out = []
  for (let x = 0; x < w; x += 70) out.push(shift(water(r, { x: 0, w: Math.min(76, w - x + 4), y0: 92, y1: 97.5, count: 3, tone: 0.34 }), x))
  return out
}

// On past the last rest house the road is only a line, and the ground a little grass.
export const roadside = (seed, w) => {
  const r = random(`${seed} roadside ${Math.round(w)}`)
  const out = []
  for (let x = 0; x < w - 24; x += r.in(64, 92)) out.push(shift(shore(r, { x: 0, w: Math.min(r.in(40, 58), w - x), y: 97, rise: 2.4, grass: 5, tone: 0.6 }), x))
  return out
}

// Tops of low hills in the mist, under the lines about a course.
export const mist = (seed, w) => {
  const r = random(`${seed} mist ${Math.round(w)}`)
  const out = []
  for (let x = 0; x < w - 20; x += r.in(38, 56)) out.push(shift(farHill(r, { x: 0, w: Math.min(r.in(40, 56), w - x), top: r.in(84, 88), base: 99, tone: 0.13 }), x))
  return out
}

// A grove: pine, bamboo and plum take turns.
export const grove = (seed, i) => {
  const r = random(`${seed} grove ${i}`)
  const kind = i % 3
  if (kind === 0) return { w: 62, patches: [shore(r, { x: 2, w: 58, y: 89, rise: 4, grass: 7 }), pine(r, { x: 27, y: 87, h: 72, lean: 0.15, time: 3.8 }), rock(r, { x: 38, y: 91, w: 15, h: 9 })] }
  if (kind === 1) return { w: 54, patches: [bamboo(r, { x: 26, y: 88, h: 78, stems: 6, spread: 32, time: 3.8 }), rock(r, { x: 8, y: 91, w: 16, h: 13 }), shore(r, { x: 2, w: 50, y: 90, rise: 2, grass: 5 })] }
  return { w: 66, patches: [shore(r, { x: 2, w: 58, y: 89, rise: 3, grass: 4 }), plum(r, { x: 32, y: 88, h: 66, lean: 1, time: 4 }), rock(r, { x: 14, y: 91, w: 14, h: 10 })] }
}

// A study hut on a ledge above the mist. The mist is the paper.
export const study = (seed) => {
  const r = random(`${seed} study`)
  return {
    w: 122,
    patches: [
      farHill(r, { x: 4, w: 58, top: 18, base: 56, tone: 0.15 }),
      farHill(r, { x: 78, w: 52, top: 12, base: 52, tone: 0.18 }),
      hill(r, { x: 22, w: 82, top: 8, base: 72, peak: 0.4, trees: 5 }),
      hill(r, { x: 58, w: 58, top: 45, base: 76, peak: 0.36, trees: 0, scale: 0.9 }),
      studyHut(r, { x: 80, y: 45.5, s: 1.05 }),
      pine(r, { x: 99, y: 54, h: 35, lean: 0.17, time: 2.6 }),
      rock(r, { x: 88, y: 62, w: 21, h: 13 }),
      farHill(r, { x: -4, w: 46, top: 80, base: 97, tone: 0.24 }),
      hill(r, { x: 30, w: 44, top: 82, base: 99, trees: 6, count: 3, scale: 0.7, tone: 0.8, time: 2 }),
      farHill(r, { x: 72, w: 52, top: 84, base: 98, tone: 0.2 }),
      birds(r, { x: 14, y: 66, count: 6 }),
    ],
  }
}

// The river has become wide. One boat, going on.
export const farewell = (seed) => {
  const r = random(`${seed} farewell`)
  return {
    w: 74,
    patches: [
      farHill(r, { x: -6, w: 48, top: 54, base: 66, tone: 0.15, edge: false }),
      farHill(r, { x: 26, w: 60, top: 50, base: 66, tone: 0.12, edge: false }),
      water(r, { x: 0, w: 74, y0: 70, y1: 94, count: 8, tone: 0.3 }),
      boat(r, { x: 40, y: 80, s: 0.9, sail: true }),
    ],
  }
}
