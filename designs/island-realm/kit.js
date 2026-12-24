import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler,
  IcosahedronGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3,
} from 'three'

export function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const v = new Vector3()
const q = new Quaternion()
const e = new Euler()
const c = new Color()
const one = new Vector3(1, 1, 1)
const matrix = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new Matrix4().compose(new Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one)

// Collects small painted pieces and joins them into one mesh.
export class Kit {
  constructor(seed = 1, grain = 0.05) {
    this.pos = []
    this.col = []
    this.sway = []
    this.at = [new Matrix4()]
    this.rand = random(seed)
    this.grain = grain
    this.bend = null // [base height, strength]: how much the wind moves this piece
    this.middles = null // set to a list to be told where each piece ends up
  }

  group(x, y, z, ry, fn) {
    this.at.push(this.at[this.at.length - 1].clone().multiply(matrix(x, y, z, 0, ry, 0)))
    fn()
    this.at.pop()
    return this
  }

  face(points, color) {
    c.set(color)
    const k = 1 + (this.rand() - 0.5) * 2 * this.grain
    const m = this.at[this.at.length - 1]
    for (const p of points) {
      v.set(p[0], p[1], p[2])
      const s = this.bend ? Math.max(0, v.y - this.bend[0]) * this.bend[1] : 0
      v.applyMatrix4(m)
      this.pos.push(v.x, v.y, v.z)
      this.col.push(c.r * k, c.g * k, c.b * k)
      this.sway.push(s)
    }
  }

  tri(a, b, d, color) {
    this.face([a, b, d], color)
    return this
  }

  quad(a, b, d, f, color) {
    this.face([a, b, d, a, d, f], color)
    return this
  }

  geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const flat = g.index ? g.toNonIndexed() : g
    const p = flat.attributes.position
    const m = matrix(x, y, z, rx, ry, rz)
    const tints = Array.isArray(color) ? color : [color]
    const from = this.pos.length
    for (let i = 0; i < p.count; i += 3) {
      const t = [0, 1, 2].map((k) => {
        v.fromBufferAttribute(p, i + k)
        v.set(v.x * sx, v.y * sy, v.z * sz).applyMatrix4(m)
        return [v.x, v.y, v.z]
      })
      this.face(t, tints[Math.floor(i / 3) % tints.length])
    }
    flat.dispose()
    g.dispose()
    if (this.middles) {
      const sum = [0, 0, 0]
      const n = (this.pos.length - from) / 3
      for (let i = from; i < this.pos.length; i++) sum[(i - from) % 3] += this.pos[i] / n
      this.middles.push(sum)
    }
    return this
  }

  // y is the underside for box, cyl and cone: things stand on the ground
  box(w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.geo(new BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz)
  }

  cyl(top, bottom, h, color, x = 0, y = 0, z = 0, sides = 8, rx = 0, ry = 0, rz = 0) {
    return this.geo(new CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z, rx, ry, rz)
  }

  cone(r, h, color, x = 0, y = 0, z = 0, sides = 7, ry = 0) {
    return this.geo(new ConeGeometry(r, h, sides), color, x, y + h / 2, z, 0, ry, 0)
  }

  ball(r, color, x = 0, y = 0, z = 0, detail = 1, sx = 1, sy = 1, sz = 1) {
    return this.geo(new IcosahedronGeometry(r, detail), color, x, y, z, 0, this.rand() * 3, 0, sx, sy, sz)
  }

  // a beam between two points
  beam(a, b, t, color) {
    const A = new Vector3(...a)
    const B = new Vector3(...b)
    const len = A.distanceTo(B)
    const m = new Matrix4().lookAt(B, A, Math.abs(B.y - A.y) / len > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0))
    m.setPosition(A.add(B).multiplyScalar(0.5))
    const g = new BoxGeometry(t, t, len).applyMatrix4(m)
    return this.geo(g, color)
  }

  // gable roof with overhang; the ridge runs along x
  gable(w, h, d, color, x, y, z, ribs = 0, ribColor = color) {
    const t = 0.09
    for (const s of [1, -1]) {
      const run = Math.hypot(d / 2, h)
      const tilt = Math.atan2(h, d / 2)
      this.geo(new BoxGeometry(w, t, run), color, x, y + h / 2, z + (s * d) / 4, s * tilt, 0, 0)
      for (let i = 0; i < ribs; i++)
        this.geo(new BoxGeometry(0.06, t, run), ribColor, x - w / 2 + ((i + 0.5) * w) / ribs, y + h / 2 + t * 0.9, z + (s * d) / 4, s * tilt, 0, 0)
    }
    return this
  }

  // triangular wall ends under a gable
  gableEnds(w, h, d, color, x, y, z) {
    for (const s of [1, -1])
      this.tri([x + (s * w) / 2, y, z + (s * d) / 2], [x + (s * w) / 2, y, z - (s * d) / 2], [x + (s * w) / 2, y + h, z], color)
    return this
  }

  build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3))
    if (this.sway.some((s) => s)) g.setAttribute('sway', new BufferAttribute(new Float32Array(this.sway), 1))
    g.computeVertexNormals()
    return g
  }
}

/* ---------- colours, materials and odd shapes every drawing shares ---------- */

export const INK = '#2b2f33'
export const WOOD = '#8a5a3a'
export const PALE_WOOD = '#c79a68'
export const DARK_WOOD = '#5d3d2c'
export const LIME = '#f3ead8'
export const STONE = '#a39c90'
export const TEAL = '#1c666b'
export const SEA = '#2f7f83'
export const OCHRE = '#dd9f3d'
export const BRICK = '#b9573d'
export const SLATE = '#4a5358'
export const AMBER = '#ffc873'

export const paint = (extra) => new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...extra })

export function mesh(kit, material, name) {
  const m = new Mesh(kit.build(), material)
  m.castShadow = true
  m.receiveShadow = true
  m.name = name || ''
  return m
}

export const slab = (w, h, d) => {
  const g = new BufferGeometry()
  const x = w / 2
  const y = h / 2
  const z = d / 2
  const q = (a, b, c, e) => [...a, ...b, ...c, ...a, ...c, ...e]
  g.setAttribute('position', new BufferAttribute(new Float32Array([
    ...q([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]),
    ...q([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]),
    ...q([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]),
    ...q([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]),
    ...q([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]),
    ...q([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]),
  ]), 3))
  return g
}

export function trunk(a, b, h) {
  // a plain tapered cylinder, centred, so it can be chained along a curve
  const g = new BufferGeometry()
  const p = []
  const n = 6
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2
    const t1 = ((i + 1) / n) * Math.PI * 2
    const A = [Math.cos(t0) * b, -h / 2, Math.sin(t0) * b]
    const B = [Math.cos(t1) * b, -h / 2, Math.sin(t1) * b]
    const C = [Math.cos(t1) * a, h / 2, Math.sin(t1) * a]
    const D = [Math.cos(t0) * a, h / 2, Math.sin(t0) * a]
    p.push(...A, ...D, ...C, ...A, ...C, ...B)
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  return g
}
