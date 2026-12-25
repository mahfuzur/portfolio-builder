// Cubes with softly cut edges, as one mesh. Each cube is six faces joined by narrow bevels
// whose normals run from face to face, so edges catch light like painted wood.
// Corners are darkened where cubes meet (that is the soft contact shadow).
import * as THREE from 'three'

const BEVEL = 0.075
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const SHADE = [0.62, 0.76, 0.9, 1]

// 24 corners: four for each face
const VERTS = []
FACES.forEach((n, f) => {
  const axis = n.findIndex((v) => v)
  const [a, b] = [0, 1, 2].filter((i) => i !== axis)
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const sign = [0, 0, 0]
    sign[axis] = n[axis]
    sign[a] = i
    sign[b] = j
    const pos = sign.map((s, k) => s * (k === axis ? 0.5 : 0.5 - BEVEL))
    // the three cubes that can shade this corner
    const one = [...n]
    one[a] = i
    const two = [...n]
    two[b] = j
    const both = [...n]
    both[a] = i
    both[b] = j
    VERTS.push({ f, n, sign, pos, shade: [one, two, both] })
  }
})
const faceVerts = (f) => [0, 1, 2, 3].map((i) => f * 4 + i)
const outward = ([a, b, c]) => {
  const [p, q, r] = [a, b, c].map((i) => VERTS[i].pos)
  const u = q.map((v, i) => v - p[i])
  const w = r.map((v, i) => v - p[i])
  const cross = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
  const mid = p.map((v, i) => v + q[i] + r[i])
  return cross[0] * mid[0] + cross[1] * mid[1] + cross[2] * mid[2] > 0 ? [a, b, c] : [a, c, b]
}
// every part of a cube: the faces it touches and its triangles
const PARTS = []
FACES.forEach((_, f) => {
  const [a, b, c, d] = faceVerts(f)
  PARTS.push({ faces: [f], tris: [...outward([a, b, c]), ...outward([a, c, d])] })
})
for (let f = 0; f < 6; f++)
  for (let g = f + 1; g < 6; g++) {
    if (FACES[f].every((v, i) => v === -FACES[g][i])) continue
    const share = (from, to) => faceVerts(from).filter((i) => VERTS[i].sign.every((s, k) => !FACES[to][k] || s === FACES[to][k]))
    const [a, b] = share(f, g)
    const [c, d] = share(g, f).sort((x, y) => (VERTS[x].sign.join() === VERTS[a].sign.join() ? -1 : VERTS[y].sign.join() === VERTS[a].sign.join() ? 1 : 0))
    PARTS.push({ faces: [f, g], tris: [...outward([a, b, d]), ...outward([a, d, c])] })
  }
for (const sx of [-1, 1])
  for (const sy of [-1, 1])
    for (const sz of [-1, 1]) {
      const at = VERTS.map((v, i) => i).filter((i) => VERTS[i].sign.join() === [sx, sy, sz].join())
      PARTS.push({ faces: at.map((i) => VERTS[i].f), tris: outward(at) })
    }

const linear = new Map()
const paintOf = (hex) => {
  let c = linear.get(hex)
  if (!c) {
    const k = new THREE.Color(hex)
    linear.set(hex, (c = [k.r, k.g, k.b]))
  }
  return c
}

// cells: [x, y, z, hex, small]; solid(x, y, z) says whether a full cube stands there.
// Lit cubes get their own shading by face, because no light falls on them.
export function cubeGeometry(cells, solid, lit = false) {
  const pos = []
  const nor = []
  const col = []
  const idx = []
  const at = new Int32Array(24)
  const seen = [false, false, false, false, false, false]
  let count = 0
  for (const [x, y, z, hex, small] of cells) {
    let any = false
    for (let f = 0; f < 6; f++) {
      const n = FACES[f]
      seen[f] = f !== 3 && (small || !solid(x + n[0], y + n[1], z + n[2]))
      any ||= seen[f]
    }
    if (!any) continue
    at.fill(-1)
    const base = paintOf(hex)
    const h = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5
    const tone = lit ? 1 : 0.965 + (h - Math.floor(h)) * 0.07
    const size = small || 1
    // a darker plate just under each face, so the grooves between cubes are never open to the sky
    if (!small)
      for (let f = 0; f < 6; f++) {
        if (!seen[f]) continue
        const from = count
        for (let i = 0; i < 4; i++) {
          const v = VERTS[f * 4 + i]
          // where another cube adjoins, the plate runs on under it
          const reach = [0, 1, 2].map((k) => {
            if (v.n[k]) return 0.5 - BEVEL
            const to = [x, y, z]
            to[k] += v.sign[k]
            return solid(...to) ? 0.5 + BEVEL : 0.5
          })
          pos.push(x + v.sign[0] * reach[0], y + v.sign[1] * reach[1], z + v.sign[2] * reach[2])
          nor.push(v.n[0], v.n[1], v.n[2])
          col.push(base[0] * tone * 0.5, base[1] * tone * 0.53, base[2] * tone * 0.6)
        }
        count += 4
        idx.push(...PARTS[f].tris.map((i) => from + (i % 4)))
      }
    for (const part of PARTS) {
      if (!part.faces.some((f) => seen[f])) continue
      for (const i of part.tris) {
        if (at[i] < 0) {
          const v = VERTS[i]
          at[i] = count++
          pos.push(x + v.pos[0] * size, y + v.pos[1] * size, z + v.pos[2] * size)
          nor.push(v.n[0], v.n[1], v.n[2])
          let s = lit ? [0.72, 0.72, 1, 1, 0.92, 0.92][v.f] : 1
          if (!lit && !small) {
            const [a, b, c] = v.shade
            const one = solid(x + a[0], y + a[1], z + a[2])
            const two = solid(x + b[0], y + b[1], z + b[2])
            const both = solid(x + c[0], y + c[1], z + c[2])
            s = SHADE[one && two ? 0 : 3 - one - two - both]
          }
          // shade leans to blue, as it does out of doors
          col.push(base[0] * tone * s * (0.94 + 0.06 * s), base[1] * tone * s, base[2] * tone * (s + (1 - s) * 0.2))
        }
        idx.push(at[i])
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1))
  return g
}

// the outline of a box of cubes, drawn with thin bars
export function frameGeometry(boxes, thick = 0.09) {
  const pos = []
  const idx = []
  const bar = (x0, y0, z0, x1, y1, z1) => {
    const o = pos.length / 3
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pos.push(x, y, z)
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(o + a, o + b, o + c, o + a, o + c, o + d)
  }
  const t = thick / 2
  for (const [ax, ay, az, bx, by, bz] of boxes) {
    const [x0, y0, z0, x1, y1, z1] = [ax - 0.5, ay - 0.5, az - 0.5, bx + 0.5, by + 0.5, bz + 0.5]
    for (const y of [y0, y1]) for (const z of [z0, z1]) bar(x0 - t, y - t, z - t, x1 + t, y + t, z + t)
    for (const x of [x0, x1]) for (const z of [z0, z1]) bar(x - t, y0 - t, z - t, x + t, y1 + t, z + t)
    for (const x of [x0, x1]) for (const y of [y0, y1]) bar(x - t, y - t, z0 - t, x + t, y + t, z1 + t)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}
export function fillGeometry(boxes) {
  const pos = []
  const idx = []
  for (const [ax, ay, az, bx, by, bz] of boxes) {
    const o = pos.length / 3
    for (const x of [ax - 0.49, bx + 0.49]) for (const y of [ay - 0.49, by + 0.49]) for (const z of [az - 0.49, bz + 0.49]) pos.push(x, y, z)
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(o + a, o + b, o + c, o + a, o + c, o + d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}
