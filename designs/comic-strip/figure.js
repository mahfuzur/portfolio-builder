// The figure: a circle for a head, a bean for a body, sticks for limbs, two dots for eyes.
// Eight poses, two drawings of each. Feet stand on y = 0 and the figure faces right.
// Limbs: arms are [elbow, hand], legs are [knee, foot]. B is the limb at the back, F the one in front.

const STAND = { hip: [0, -48], neck: [1, -90], head: [3, -117], look: [7, -1] }

const POSES = {
  sit: [
    { hip: [-6, -44], neck: [-3, -88], head: [2, -115], armB: [[16, -66], [40, -70]], armF: [[10, -60], [36, -63]], legB: [[20, -40], [16, -3]], legF: [[24, -42], [26, 0]], look: [8, 2] },
    { hip: [-6, -44], neck: [-3, -88], head: [3, -114], armB: [[14, -64], [36, -64]], armF: [[12, -63], [38, -71]], legB: [[20, -40], [18, -3]], legF: [[24, -42], [24, 0]], look: [8, 3] },
  ],
  wave: [
    { ...STAND, armB: [[-19, -70], [-14, -48]], armF: [[25, -92], [36, -122]], legB: [[-8, -24], [-10, 0]], legF: [[8, -24], [10, 0]] },
    { ...STAND, armB: [[-20, -70], [-17, -49]], armF: [[26, -90], [48, -112]], legB: [[-8, -24], [-10, 0]], legF: [[8, -24], [10, 0]] },
  ],
  walk: [
    { hip: [0, -48], neck: [4, -90], head: [8, -117], armB: [[20, -72], [32, -56]], armF: [[-14, -72], [-22, -52]], legB: [[-9, -26], [-27, -5]], legF: [[14, -28], [24, 0]], look: [8, 0] },
    { hip: [0, -50], neck: [4, -92], head: [8, -119], armB: [[-10, -72], [-16, -53]], armF: [[14, -70], [27, -55]], legB: [[10, -27], [8, 0]], legF: [[-2, -26], [-17, -9]], look: [8, 0] },
  ],
  work: [
    { hip: [-2, -47], neck: [8, -87], head: [15, -112], armB: [[28, -72], [46, -62]], armF: [[28, -92], [40, -116]], legB: [[-12, -24], [-18, 0]], legF: [[12, -26], [14, 0]], look: [7, 5] },
    { hip: [-2, -47], neck: [9, -86], head: [17, -110], armB: [[28, -70], [46, -61]], armF: [[30, -76], [52, -70]], legB: [[-12, -24], [-18, 0]], legF: [[12, -26], [14, 0]], look: [7, 6] },
  ],
  point: [
    { ...STAND, armB: [[-19, -68], [-4, -56]], armF: [[26, -94], [52, -106]], legB: [[-8, -24], [-11, 0]], legF: [[8, -24], [11, 0]], look: [8, -4] },
    { ...STAND, head: [4, -118], armB: [[-20, -68], [-5, -58]], armF: [[27, -92], [54, -98]], legB: [[-8, -24], [-11, 0]], legF: [[8, -24], [11, 0]], look: [8, -3] },
  ],
  cheer: [
    { hip: [0, -48], neck: [0, -90], head: [1, -116], armB: [[-24, -104], [-30, -138]], armF: [[24, -104], [32, -137]], legB: [[-10, -24], [-14, 0]], legF: [[10, -24], [14, 0]], look: [3, -4] },
    { hip: [0, -56], neck: [0, -98], head: [1, -124], armB: [[-28, -106], [-42, -134]], armF: [[28, -106], [43, -133]], legB: [[-16, -36], [-22, -12]], legF: [[16, -36], [24, -13]], look: [3, -5] },
  ],
  think: [
    { ...STAND, armB: [[-14, -66], [12, -62]], armF: [[20, -72], [19, -92]], legB: [[-7, -24], [-9, 0]], legF: [[7, -24], [10, 0]], look: [6, -7] },
    { ...STAND, head: [4, -116], armB: [[-14, -65], [12, -61]], armF: [[21, -71], [21, -90]], legB: [[-7, -24], [-9, 0]], legF: [[7, -24], [13, -2]], look: [7, -7] },
  ],
  face: [
    { hip: [0, -48], neck: [0, -90], head: [0, -117], armB: [[-24, -72], [-13, -54]], armF: [[27, -88], [40, -114]], legB: [[-8, -24], [-10, 0]], legF: [[8, -24], [10, 0]], look: [0, 0], front: true },
    { hip: [0, -48], neck: [0, -90], head: [0, -116], armB: [[-24, -71], [-13, -53]], armF: [[27, -86], [47, -106]], legB: [[-8, -24], [-10, 0]], legF: [[8, -24], [10, 0]], look: [0, 0], front: true },
  ],
}

function bean(a, b, wide) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy)
  const [ux, uy] = [dx / len, dy / len]
  const at = (t, side) => [a[0] + dx * t - uy * side, a[1] + dy * t + ux * side]
  return [at(-0.06, 0), at(0.1, -wide * 0.72), at(0.55, -wide * 0.86), at(0.95, -wide * 0.86), at(1.16, 0), at(0.95, wide), at(0.55, wide * 1.08), at(0.1, wide * 0.74)]
}

// age: how far into the story we are. 0 nothing yet, 1 a bag, 2 glasses, 3 a woollen hat.
export function drawFigure(p, { pose = 'wave', frame = 0, age = 0, kid = false, shadow = false, look, eyes = true } = {}) {
  const j = POSES[pose][frame]
  const skin = 'white'
  const before = p.solid
  if (shadow) p.solid = 'ink'
  const shoulder = [j.neck[0], j.neck[1] + 9]
  const limb = (from, [m, end], w) => p.line([from, m, end], w, { ends: 0.85, wob: 0.4 })
  const hand = ([x, y]) => p.oval(x, y, 5.6, 5.6, skin, { w: 2.6, k: 6 })
  const foot = ([x, y], dir) => p.fill([[x - 6 * dir, y + 1], [x - 5 * dir, y - 7], [x + 4 * dir, y - 7], [x + 13 * dir, y - 3], [x + 12 * dir, y + 2]], 'ink', { smooth: true })
  const back = j.front ? -1 : 1

  limb(shoulder, j.armB, 5)
  hand(j.armB[1])
  limb(j.hip, j.legB, 5.6)
  foot(j.legB[1], back)
  if (kid) p.blob([[j.neck[0] - 12, j.neck[1] + 8], [j.neck[0] - 30, j.neck[1] + 12], [j.hip[0] - 31, j.hip[1] - 6], [j.hip[0] - 12, j.hip[1] - 2]], 'blue', { w: 2.8 })
  limb(j.hip, j.legF, 5.6)
  foot(j.legF[1], 1)

  const body = bean(j.neck, j.hip, 15.5)
  p.fill(body, skin, { smooth: true })
  if (!shadow) p.dots([body[0], body[1], body[2], body[3], body[4], [(body[4][0] + body[0][0]) / 2 - 1, (body[4][1] + body[0][1]) / 2]].map((q) => [q[0] + 0.5, q[1]]), 'dInk', true)
  p.line(body, 3.2, { closed: true, ends: 0.7 })
  if (age >= 1 && !kid) {
    // the strap goes over the shoulder, the bag sits on the hip
    p.line([[j.neck[0] + 9, j.neck[1] + 6], [j.hip[0] - 13, j.hip[1] - 4]], 3.4, { ends: 0.9 })
    p.at(j.hip[0] - 19, j.hip[1] - 6, 1, 1, () => p.poly([[-11, 0], [10, 0], [12, 19], [-12, 19]], 'yellow', { w: 2.6 }).seg(-10, 7, 11, 7, 2))
  }

  const [hx, hy] = j.head
  p.oval(hx, hy, 25.5, 24.5, skin, { w: 3.6, k: 10 })
  if (!shadow) {
    if (eyes) {
      const [lx, up] = look || j.look
      const ly = age >= 3 && !kid ? Math.max(-3, up + 1) : up // clear of the hat
      const gap = j.front ? 8.5 : 7
      for (const side of [-1, 1]) {
        const ex = hx + lx + side * gap
        const ey = hy + ly
        if (age >= 2) p.oval(ex, ey, 7.6, 7.4, 'white', { w: 2, k: 8 })
        p.put('eye', dot(p, ex, ey, 2.7))
      }
      if (age >= 2) p.seg(hx + lx - 1, hy + ly, hx + lx + 1, hy + ly, 2)
    }
  }
  // a peaked cap at school, a woollen one with a fold much later
  if (kid) p.blob([[hx - 25, hy - 11], [hx - 18, hy - 25], [hx + 1, hy - 31], [hx + 18, hy - 24], [hx + 23, hy - 12], [hx, hy - 10]], 'red', { w: 3 }).line([[hx + 18, hy - 13], [hx + 37, hy - 11]], 5, { ends: 0.8 })
  else if (age >= 3) {
    p.blob([[hx - 21, hy - 17], [hx - 17, hy - 29], [hx - 5, hy - 37], [hx + 7, hy - 37], [hx + 18, hy - 28], [hx + 21, hy - 17]], 'blue', { w: 3 })
    p.blob([[hx - 25, hy - 13], [hx - 23, hy - 22], [hx, hy - 26], [hx + 23, hy - 22], [hx + 25, hy - 13], [hx, hy - 16]], 'white', { w: 3 })
    for (const k of [-14, -5, 5, 14]) p.seg(hx + k, hy - 22, hx + k, hy - 18, 2)
  }

  // the scarf: the one colour that is the person's own
  p.solid = null
  const [nx, ny] = j.neck
  const flap = frame ? 5 : -2
  p.blob([[nx - 12, ny + 1], [nx - 30, ny + 3 + flap], [nx - 41, ny + 9 - flap], [nx - 38, ny + 17 - flap], [nx - 26, ny + 11 + flap], [nx - 10, ny + 9]], 'own', { w: 2.6 })
  p.blob([[nx - 15, ny - 1], [nx + 1, ny + 1], [nx + 16, ny - 3], [nx + 15, ny + 7], [nx, ny + 11], [nx - 15, ny + 8]], 'own', { w: 2.8 })
  if (shadow) p.solid = 'ink'

  limb(shoulder, j.armF, 5.2)
  hand(j.armF[1])
  p.solid = before
  return j
}

const dot = (p, x, y, r) => {
  const [cx, cy] = p.to([x, y])
  const k = Math.round(r * Math.pow(p.scale, 0.9) * 10) / 10
  const f = (v) => Math.round(v * 10) / 10
  return `M${f(cx - k)} ${f(cy)}a${k} ${f(k * 1.15)} 0 1 0 ${f(2 * k)} 0a${k} ${f(k * 1.15)} 0 1 0 ${f(-2 * k)} 0Z`
}
