/*
 * Ten pieces of landscape that can stand on the bank of the river, plus the spring it starts from.
 * Each is a function of (P, rand): the pigments and a seeded random, so two scenes with the same
 * motif are still two pictures. A scene is drawn in its own 0..1 space, 1.27 times wider than high,
 * and its ground line is at 0.75. Radii are fractions of the height; `at` and `d` are seconds.
 */
export const line = (p, r, c, at, d, more) => ({ p, r, c, at, d, ...more })

export const sky = (c, seed, start = -0.06, end = 1.05, y = 0.27) => [
  line([[start, y], [0.45, y - 0.05], [end, y + 0.02]], 0.15, c, 0, 0.6, { dry: 0.95, seed }),
  line([[0.06, y + 0.23], [0.5, y + 0.2], [Math.min(0.98, end - 0.02), y + 0.22]], 0.09, c, 0.1, 0.55, { dry: 1, seed: seed + 3 }),
]
const dab = (x, y, l, r, c, at, more) => line([[x - l, y], [x + l, y]], r, c, at, 0.07, { dry: 0, ...more })
const pole = (x, y0, y1, r, c, at, more) => line([[x, y0], [x + 0.002, y1]], r, c, at, 0.22, { dry: 0.15, ...more })

// a round-headed tree
const tree = (x, foot, size, c, trunk, at) => [
  pole(x, foot, foot - size * 1.3, size * 0.12, trunk, at),
  line([[x - size * 0.42, foot - size * 1.2], [x - size * 0.1, foot - size * 1.75], [x + size * 0.38, foot - size * 1.45], [x + size * 0.12, foot - size * 1.02], [x - size * 0.3, foot - size * 1.1]], size * 0.42, c, at + 0.1, 0.3, { dry: 0.35, body: 1.2 }),
]

function hills(P, rand) {
  const s = rand() * 0.08
  return [
    line([[-0.05, 0.62], [0.24, 0.44 + s], [0.52, 0.55], [0.82, 0.41 + s], [1.05, 0.54]], 0.085, P.SAGE, 0.35, 0.6, { dry: 0.35 }),
    line([[1.05, 0.65], [0.5, 0.64], [-0.05, 0.69]], 0.09, P.SAGE, 0.5, 0.5, { dry: 0.25 }),
    line([[0.3, 0.76], [0.62, 0.56], [0.86, 0.6], [1.03, 0.72]], 0.085, P.NAP, 0.75, 0.5, { dry: 0.3 }),
    line([[0.5, 0.73], [0.98, 0.72]], 0.06, P.OCHRE, 0.9, 0.35, { dry: 0.4 }),
    line([[-0.04, 0.68], [0.18, 0.555 + s], [0.4, 0.64], [0.6, 0.75]], 0.085, P.PRU, 1.05, 0.5, { dry: 0.3 }),
    line([[-0.03, 0.74], [0.42, 0.735]], 0.055, P.DEEP, 1.2, 0.3, { dry: 0.3 }),
    line([[0.7, 0.53], [0.76, 0.59], [0.68, 0.65], [0.8, 0.74]], 0.012, P.LINEN, 1.4, 0.35, { dry: 0.2, taper: true, body: 1.3 }),
    ...[0.13, 0.19, 0.26].map((x, i) => line([[x, 0.6 + s * 0.6 + i * 0.012], [x + 0.002, 0.5 + s * 0.6 + rand() * 0.04]], 0.02, P.INKS, 1.45 + i * 0.07, 0.15, { taper: true, dry: 0.1 })),
  ]
}

function town(P, rand) {
  const list = [
    line([[0.1, 0.72], [0.34, 0.42], [0.55, 0.26]], 0.12, P.SAGE, 0.3, 0.45, { dry: 0.4 }),
    line([[0.98, 0.72], [0.76, 0.46], [0.5, 0.3]], 0.12, P.SAGE, 0.4, 0.45, { dry: 0.4 }),
    line([[0.12, 0.68], [0.5, 0.6], [0.95, 0.69]], 0.12, P.MID, 0.5, 0.45, { dry: 0.35 }),
  ]
  // three terraces of houses, back row first, walls and roofs in turn
  const walls = [P.LINEN, P.NAP, P.CEL, P.LINEN, P.OCHRE]
  const rows = [
    [0.375, [0.4, 0.51, 0.62]],
    [0.535, [0.25, 0.375, 0.5, 0.625, 0.75]],
    [0.7, [0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9]],
  ]
  let k = Math.floor(rand() * 5)
  let at = 0.75
  rows.forEach(([y, xs], row) =>
    xs.forEach((x) => {
      const up = y - rand() * 0.02
      list.push(
        line([[x - 0.03, up], [x + 0.03, up + 0.004]], 0.052, walls[k++ % 5], at, 0.12, { dry: 0.1, body: 1.1 }),
        line([[x - 0.052, up - 0.052], [x, up - 0.094], [x + 0.052, up - 0.05]], 0.017, k % 4 ? P.VER : P.RUST, at + 0.06, 0.12, { dry: 0.15, body: 1.25 }),
        dab(x - 0.014, up + 0.004, 0.004, 0.012, P.DEEP, at + 0.12),
        dab(x + 0.018, up + 0.004, 0.004, 0.012, P.DEEP, at + 0.14)
      )
      at += 0.045 + row * 0.008
    })
  )
  return list
}

function bridge(P, rand) {
  const list = [
    line([[-0.05, 0.62], [0.3, 0.56], [0.7, 0.6], [1.05, 0.55]], 0.07, P.CEL, 0.3, 0.45, { dry: 0.5 }),
    line([[1.05, 0.69], [0.5, 0.67], [-0.05, 0.7]], 0.05, P.SAGE, 0.4, 0.45, { dry: 0.4 }),
  ]
  const feet = [0.07, 0.355, 0.645, 0.93]
  feet.slice(0, 3).forEach((x, i) =>
    list.push(line([[x + 0.03, 0.76], [x + 0.05, 0.59], [x + 0.143, 0.5], [x + 0.236, 0.59], [x + 0.256, 0.76]], 0.03, P.PRU, 0.65 + i * 0.18, 0.4, { dry: 0.2, body: 1.15 }))
  )
  feet.forEach((x, i) => list.push(line([[x, 0.43], [x, 0.87]], 0.044, P.DEEP, 0.75 + i * 0.12, 0.3, { dry: 0.2, body: 1.15 })))
  list.push(
    line([[-0.03, 0.445], [0.5, 0.4], [1.03, 0.445]], 0.04, P.PRU, 1.15, 0.45, { dry: 0.25, body: 1.2 }),
    line([[-0.02, 0.4], [0.5, 0.352], [1.02, 0.4]], 0.01, P.LINEN, 1.4, 0.35, { dry: 0.3 })
  )
  // a few people crossing
  for (let i = 0; i < 4; i++) {
    const x = 0.2 + i * 0.17 + rand() * 0.07
    list.push(line([[x, 0.352], [x + 0.004, 0.292]], 0.014, i === 1 ? P.VER : P.INKS, 1.55 + i * 0.05, 0.1, { dry: 0, taper: true }))
  }
  return list
}

function harbour(P, rand) {
  const list = [
    line([[0.42, 0.62], [1.05, 0.61]], 0.075, P.SAGE, 0.35, 0.4, { dry: 0.4 }),
    line([[0.5, 0.715], [1.04, 0.71]], 0.045, P.INKS, 0.5, 0.35, { dry: 0.2 }),
    // sheds on the quay
    line([[0.72, 0.6], [0.87, 0.6]], 0.066, P.VER, 0.65, 0.2, { dry: 0.15, body: 1.15 }),
    line([[0.695, 0.545], [0.795, 0.475], [0.9, 0.545]], 0.016, P.INKS, 0.8, 0.2, { dry: 0.1 }),
    line([[0.94, 0.625], [1, 0.625]], 0.046, P.NAP, 0.75, 0.15, { dry: 0.15 }),
    dab(0.795, 0.625, 0.006, 0.026, P.DEEP, 0.95),
  ]
  // three boats at their moorings, sails half up
  ;[[0.15, 0.3, P.LINEN], [0.34, 0.2, P.VER], [0.54, 0.33, P.NAP]].forEach(([x, top, c], i) => {
    const at = 0.85 + i * 0.22
    const lean = (rand() - 0.5) * 0.02
    list.push(
      line([[x + 0.022, top + 0.1], [x + 0.06, 0.52], [x + 0.095, 0.655]], 0.042, c, at, 0.25, { dry: 0.35, taper: true, body: 1.15 }),
      line([[x + 0.03, top + 0.2], [x + 0.035, 0.655]], 0.034, c, at + 0.1, 0.2, { dry: 0.3, body: 1.15 }),
      line([[x, 0.72], [x + lean, top]], 0.009, P.INKS, at + 0.15, 0.2, { dry: 0 }),
      line([[x - 0.085, 0.7], [x - 0.04, 0.745], [x + 0.06, 0.745], [x + 0.115, 0.69]], 0.03, i === 1 ? P.DEEP : P.PRU, at + 0.25, 0.25, { dry: 0.15, body: 1.2 })
    )
  })
  return list
}

function field(P, rand) {
  const list = [
    line([[-0.05, 0.47], [0.4, 0.44], [1.05, 0.48]], 0.045, P.SAGE, 0.3, 0.4, { dry: 0.4 }),
    line([[1.05, 0.58], [0.5, 0.56], [-0.05, 0.58]], 0.09, P.NAP, 0.4, 0.45, { dry: 0.25 }),
    line([[-0.05, 0.7], [0.5, 0.69], [1.05, 0.7]], 0.08, P.OCHRE, 0.55, 0.45, { dry: 0.25 }),
  ]
  // furrows open out towards the reader
  const eye = 0.42 + rand() * 0.2
  for (let i = 0; i < 11; i++) {
    const f = (i - 5) / 5
    list.push(line([[eye + f * 0.13, 0.5], [eye + f * 0.38, 0.6], [eye + f * 0.86, 0.755]], 0.013, i % 3 === 1 ? P.LINEN : i % 3 ? P.OCHRE : P.SAGE, 0.8 + i * 0.05, 0.25, { dry: 0.55, body: 1.2 }))
  }
  const tx = eye > 0.52 ? 0.2 : 0.8
  list.push(...tree(tx, 0.55, 0.2, P.PRU, P.INKS, 1.35))
  for (let i = 0; i < 3; i++) list.push(line([[1 - tx + i * 0.09 - 0.1, 0.505], [1 - tx + i * 0.09 - 0.075, 0.455], [1 - tx + i * 0.09 - 0.05, 0.505]], 0.022, P.RUST, 1.5 + i * 0.08, 0.12, { dry: 0.3, body: 1.2 }))
  return list
}

function peaks(P, rand) {
  const list = []
  const tops = [
    [0.2, 0.36, 0.26, 0.35],
    [0.84, 0.3 + rand() * 0.06, 0.28, 0.5],
    [0.52, 0.13 + rand() * 0.04, 0.34, 0.68],
  ]
  tops.forEach(([x, y, w, at], k) => {
    const sun = k === 2 ? P.MID : P.SAGE
    const shade = k === 2 ? P.DEEP : P.PRU
    // each face is a fan of strokes from the summit
    for (let i = 0; i < 4; i++) {
      const f = (i + 0.4) / 4
      list.push(
        line([[x - 0.012, y + 0.03 + f * 0.02], [x - w * f, 0.76]], 0.055, sun, at + i * 0.05, 0.35, { dry: 0.35 }),
        line([[x + 0.012, y + 0.03 + f * 0.02], [x + w * f, 0.76]], 0.055, shade, at + 0.08 + i * 0.05, 0.35, { dry: 0.35 })
      )
    }
    list.push(
      line([[x - 0.075, y + 0.15], [x - 0.03, y + 0.06], [x, y - 0.015]], 0.028, P.LINEN, at + 0.5, 0.2, { taper: true, dry: 0.25, body: 1.3 }),
      line([[x + 0.004, y - 0.01], [x + 0.025, y + 0.05], [x + 0.03, y + 0.11]], 0.02, P.CEL, at + 0.55, 0.2, { taper: true, dry: 0.3, body: 1.3 })
    )
  })
  for (let i = 0; i < 9; i++) {
    const x = 0.06 + i * 0.11 + rand() * 0.03
    list.push(line([[x, 0.755], [x + 0.002, 0.64 + rand() * 0.04]], 0.026, P.INKS, 1.4 + i * 0.03, 0.12, { taper: true, dry: 0.2 }))
  }
  return list
}

function lighthouse(P, rand) {
  const x = 0.36 + rand() * 0.26
  const list = [
    line([[-0.05, 0.6], [0.5, 0.585], [1.05, 0.605]], 0.055, P.MID, 0.3, 0.45, { dry: 0.7 }),
    // the beam, before the tower
    line([[x + 0.03, 0.225], [x + 0.32, 0.14], [1.03, 0.05]], 0.05, P.NAP, 0.5, 0.45, { dry: 0.7, opacity: 0.9 }),
    line([[x - 0.03, 0.235], [x - 0.2, 0.27], [-0.02, 0.31]], 0.035, P.NAP, 0.6, 0.4, { dry: 0.8, opacity: 0.9 }),
    // rock
    line([[x - 0.3, 0.755], [x - 0.13, 0.665], [x + 0.02, 0.63], [x + 0.18, 0.67], [x + 0.36, 0.755]], 0.06, P.PRU, 0.7, 0.4, { dry: 0.4 }),
    line([[x - 0.24, 0.745], [x + 0.3, 0.745]], 0.04, P.DEEP, 0.85, 0.3, { dry: 0.4 }),
    line([[x - 0.014, 0.62], [x - 0.007, 0.31]], 0.05, P.LINEN, 1, 0.35, { dry: 0.05, body: 1.2 }),
    line([[x + 0.02, 0.625], [x + 0.012, 0.31]], 0.038, P.LINEN, 1.05, 0.35, { dry: 0.05, body: 1.2 }),
  ]
  ;[0.38, 0.475, 0.57].forEach((y, i) => list.push(line([[x - 0.036 - i * 0.004, y], [x + 0.034 + i * 0.004, y + 0.004]], 0.021, P.VER, 1.25 + i * 0.07, 0.12, { dry: 0.15, body: 1.2 })))
  list.push(
    line([[x - 0.045, 0.29], [x + 0.045, 0.29]], 0.013, P.INKS, 1.45, 0.12, { dry: 0 }),
    line([[x - 0.012, 0.24], [x + 0.014, 0.24]], 0.032, P.OCHRE, 1.5, 0.12, { dry: 0, body: 1.3 }),
    line([[x - 0.036, 0.2], [x, 0.165], [x + 0.036, 0.2]], 0.014, P.INKS, 1.55, 0.14, { dry: 0 }),
    // the keeper's house
    line([[x + 0.12, 0.605], [x + 0.19, 0.608]], 0.042, P.LINEN, 1.5, 0.12, { dry: 0.1 }),
    line([[x + 0.1, 0.565], [x + 0.155, 0.52], [x + 0.212, 0.568]], 0.014, P.RUST, 1.58, 0.14, { dry: 0.1 })
  )
  return list
}

function woods(P, rand) {
  const list = [
    line([[-0.04, 0.33], [0.5, 0.28], [1.04, 0.34]], 0.13, P.SAGE, 0.3, 0.45, { dry: 0.6 }),
    line([[-0.04, 0.72], [0.5, 0.7], [1.04, 0.715]], 0.055, P.OCHRE, 0.45, 0.4, { dry: 0.4 }),
  ]
  const n = 13
  for (let i = 0; i < n; i++) {
    const x = 0.02 + (i / (n - 1)) * 0.96 + (rand() - 0.5) * 0.04
    const c = [P.CEL, P.PRU, P.DEEP, P.MID, P.LINEN][Math.floor(rand() * 5)]
    list.push(line([[x + (rand() - 0.5) * 0.03, 0.09 + rand() * 0.12], [x, 0.45], [x + (rand() - 0.5) * 0.02, 0.74 + rand() * 0.02]], 0.015 + rand() * 0.02, c, 0.6 + i * 0.05, 0.3, { dry: 0.4, body: 1.1 }))
  }
  for (let i = 0; i < 34; i++) {
    const x = 0.02 + rand() * 0.96
    const y = 0.08 + rand() * 0.34
    list.push(line([[x - 0.02, y + 0.01], [x + 0.022, y - 0.012]], 0.02 + rand() * 0.014, [P.NAP, P.OCHRE, P.VER, P.NAP][Math.floor(rand() * 4)], 1.2 + i * 0.016, 0.09, { taper: true, dry: 0.4, body: 1.25 }))
  }
  return list
}

function mill(P, rand) {
  const x = 0.4 + rand() * 0.2
  const hub = [x, 0.33]
  const turn = 0.35 + rand() * 0.6
  const list = [
    line([[-0.05, 0.64], [0.5, 0.6], [1.05, 0.65]], 0.06, P.CEL, 0.3, 0.4, { dry: 0.4 }),
    line([[-0.05, 0.72], [x, 0.64], [1.05, 0.72]], 0.055, P.SAGE, 0.45, 0.45, { dry: 0.3 }),
    line([[x - 0.045, 0.66], [x - 0.026, 0.35]], 0.05, P.PRU, 0.7, 0.3, { dry: 0.15 }),
    line([[x + 0.045, 0.66], [x + 0.026, 0.35]], 0.05, P.DEEP, 0.78, 0.3, { dry: 0.15 }),
    line([[x - 0.05, 0.315], [x, 0.265], [x + 0.05, 0.315]], 0.028, P.VER, 0.95, 0.18, { dry: 0.15, body: 1.2 }),
    dab(x, 0.6, 0.008, 0.036, P.OCHRE, 1.05),
    dab(x, 0.45, 0.005, 0.016, P.NAP, 1.1),
  ]
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2
    const to = (r, side = 0) => [hub[0] + (Math.cos(a) * r - Math.sin(a) * side) / 1.27, hub[1] + Math.sin(a) * r + Math.cos(a) * side]
    list.push(
      line([to(0.09, 0.032), to(0.27, 0.036)], 0.027, P.LINEN, 1.15 + i * 0.1, 0.18, { dry: 0.35, body: 1.2 }),
      line([to(0), to(0.29)], 0.007, P.INKS, 1.25 + i * 0.1, 0.18, { dry: 0 })
    )
  }
  list.push(...tree(0.13, 0.7, 0.1, P.SAGE, P.INKS, 1.4), ...tree(0.88, 0.7, 0.12, P.PRU, P.INKS, 1.5))
  return list
}

function orchard(P, rand) {
  const list = [
    line([[-0.05, 0.56], [0.5, 0.54], [1.05, 0.57]], 0.06, P.CEL, 0.3, 0.4, { dry: 0.4 }),
    line([[1.05, 0.68], [0.5, 0.66], [-0.05, 0.68]], 0.08, P.SAGE, 0.4, 0.45, { dry: 0.3 }),
  ]
  ;[[0.14, 0.56, 0.12], [0.36, 0.55, 0.115], [0.6, 0.555, 0.12], [0.84, 0.56, 0.115], [0.24, 0.725, 0.21], [0.53, 0.73, 0.23], [0.82, 0.725, 0.21]].forEach(([x, foot, size], i) => {
    const at = 0.6 + i * 0.13
    list.push(...tree(x, foot, size, i < 4 ? P.SAGE : i % 2 ? P.PRU : P.MID, P.INKS, at))
    for (let k = 0; k < (i < 4 ? 3 : 7); k++) {
      const a = rand() * 6.3
      const r = size * 0.42 * Math.sqrt(rand())
      list.push(dab(x + Math.cos(a) * r, foot - size * 1.4 + Math.sin(a) * r, 0.003, size * 0.07, k % 4 === 3 ? P.NAP : P.VER, at + 0.42 + k * 0.02, { body: 1.4 }))
    }
  })
  return list
}

// where the river starts: water coming down between rocks
export function spring(P, rand) {
  return [
    line([[0.04, 0.74], [0.12, 0.42], [0.3, 0.24], [0.42, 0.33]], 0.11, P.SAGE, 0.3, 0.5, { dry: 0.4 }),
    line([[0.9, 0.73], [0.76, 0.5], [0.6, 0.32], [0.5, 0.36]], 0.11, P.SAGE, 0.4, 0.5, { dry: 0.4 }),
    line([[0.1, 0.75], [0.2, 0.52], [0.34, 0.4]], 0.09, P.PRU, 0.65, 0.4, { dry: 0.35 }),
    line([[0.86, 0.75], [0.74, 0.6], [0.6, 0.47]], 0.09, P.DEEP, 0.75, 0.4, { dry: 0.35 }),
    line([[0.22, 0.74], [0.34, 0.58]], 0.07, P.DEEP, 0.85, 0.3, { dry: 0.4 }),
    line([[0.08, 0.735], [0.5, 0.72], [0.92, 0.735]], 0.05, P.SAGE, 0.9, 0.35, { dry: 0.2 }),
    // the fall
    ...[0, 1, 2, 3].map((i) => line([[0.455 + i * 0.018, 0.36 + i * 0.008], [0.44 + i * 0.03, 0.53], [0.43 + i * 0.05, 0.63], [0.41 + i * 0.066, 0.83]], 0.021, i % 2 ? P.CEL : P.LINEN, 1 + i * 0.09, 0.45, { dry: 0.4, body: 1.25 })),
    line([[0.45, 0.42], [0.47, 0.6], [0.45, 0.8]], 0.008, P.MID, 1.45, 0.3, { dry: 0.6 }),
    ...[0.14, 0.22, 0.79, 0.87].map((x, i) => line([[x, 0.62 + (i % 2) * 0.05], [x + 0.002, 0.44 + rand() * 0.06]], 0.026, P.INKS, 1.5 + i * 0.05, 0.15, { taper: true, dry: 0.15 })),
  ]
}

// several early jobs in one scene: a far shore with one small house for each
export const farShore = (count) => (P, rand) => {
  const list = [
    line([[-0.05, 0.5], [0.3, 0.41], [0.6, 0.48], [1.05, 0.4]], 0.075, P.CEL, 0.3, 0.45, { dry: 0.4 }),
    line([[1.05, 0.57], [0.6, 0.6], [0.25, 0.55], [-0.05, 0.6]], 0.08, P.SAGE, 0.45, 0.45, { dry: 0.35 }),
    line([[-0.05, 0.71], [0.5, 0.69], [1.05, 0.71]], 0.065, P.OCHRE, 0.6, 0.45, { dry: 0.35 }),
  ]
  const n = Math.min(count, 12)
  for (let i = 0; i < n; i++) {
    const x = 0.08 + (0.84 * (i + 0.5)) / n + (rand() - 0.5) * 0.02
    const y = 0.655 + (i % 2) * 0.035
    const at = 0.95 + i * 0.08
    list.push(
      line([[x - 0.014, y], [x + 0.014, y]], 0.027, i % 3 ? P.LINEN : P.PRU, at, 0.1, { dry: 0.05, body: 1.2 }),
      line([[x - 0.028, y - 0.026], [x, y - 0.058], [x + 0.028, y - 0.026]], 0.011, P.VER, at + 0.06, 0.1, { dry: 0.1, body: 1.2 })
    )
  }
  return list
}

export const MOTIFS = {
  hills: [hills, 'rolling hills with a path'],
  town: [town, 'a terraced town'],
  bridge: [bridge, 'a bridge on three arches'],
  harbour: [harbour, 'a harbour with moored boats'],
  field: [field, 'a ploughed field with one tree'],
  peaks: [peaks, 'three snowy peaks'],
  lighthouse: [lighthouse, 'a lighthouse on a rock'],
  woods: [woods, 'a wood in autumn'],
  mill: [mill, 'a windmill'],
  orchard: [orchard, 'an orchard in fruit'],
}
