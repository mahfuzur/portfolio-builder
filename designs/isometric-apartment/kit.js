// Lists of parts (see room.js) into geometry: positions, normals and one flat colour a part.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'


// triangles from a list of flat faces, each a list of corners in order
function faces(list) {
  const out = []
  for (const f of list) for (let i = 1; i < f.length - 1; i++) out.push(...f[0], ...f[i], ...f[i + 1])
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(out), 3))
  g.computeVertexNormals()
  return g
}

// a block narrowing towards the top: a ridge when `top` is 0
function roof([w, h, d], top = 0) {
  const a = w / 2
  const t = (w / 2) * top
  const b = d / 2
  const v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-t, h, b], [t, h, b], [t, h, -b], [-t, h, -b]]
  const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0]]
  if (top) f.push([4, 5, 6, 7])
  return faces(f.map((q) => q.map((i) => v[i])))
}

// one long folded leaf that arches over
export function leafPoints({ h, w, turn, tilt }) {
  const spine = [0, 0.34, 0.68, 1].map((t) => {
    const a = tilt * (0.45 + t * 1.15)
    return [Math.sin(a) * h * t, Math.cos(a) * h * t]
  })
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const at = (out, up, side) => [out * c - side * s, up, out * s + side * c]
  const half = [0.08, 0.5, 0.42, 0].map((k) => k * w)
  return {
    mid: spine.map(([o, u]) => at(o, u, 0)),
    one: spine.map(([o, u], i) => at(o, u + half[i] * 0.4, half[i])),
    two: spine.map(([o, u], i) => at(o, u + half[i] * 0.4, -half[i])),
  }
}
function leaf(p) {
  const { mid, one, two } = leafPoints(p)
  const f = []
  for (let i = 0; i < 3; i++) {
    f.push([mid[i], one[i], one[i + 1], mid[i + 1]], [mid[i], mid[i + 1], two[i + 1], two[i]])
    f.push([mid[i + 1], one[i + 1], one[i], mid[i]], [two[i], two[i + 1], mid[i + 1], mid[i]])
  }
  return faces(f)
}

function shape(p) {
  if (p.k === 'box') {
    const [w, h, d] = p.s
    const r = Math.min(p.r, w / 2.05, h / 2.05, d / 2.05)
    return (r > 0.008 ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d)).translate(0, h / 2, 0)
  }
  if (p.k === 'cyl') return new CylinderGeometry(p.a, p.b, p.h, p.n, 1).translate(0, p.h / 2, 0)
  if (p.k === 'ball') return new IcosahedronGeometry(p.r, p.r > 0.12 ? 2 : 1)
  if (p.k === 'roof') return roof(p.s, p.top)
  return leaf(p)
}

export function geometry(parts) {
  const made = parts.map((p) => {
    const raw = shape(p)
    const g = raw.index ? raw.toNonIndexed() : raw
    // round things are faceted, blocks keep their soft edges
    if (p.k === 'cyl' || p.k === 'ball') g.computeVertexNormals()
    if (p.rot) {
      const half = new Vector3(0, (p.k === 'box' ? p.s[1] : p.h || 0) / 2, 0)
      const q = new Quaternion().setFromEuler(new Euler(...p.rot))
      g.translate(0, -half.y, 0).applyMatrix4(new Matrix4().compose(half, q, new Vector3(1, 1, 1)))
    }
    return g.translate(...p.p)
  })
  const n = made.reduce((t, g) => t + g.attributes.position.count, 0)
  const position = new Float32Array(n * 3)
  const normal = new Float32Array(n * 3)
  const color = new Float32Array(n * 3)
  let at = 0
  const c = new Color()
  made.forEach((g, i) => {
    position.set(g.attributes.position.array, at * 3)
    normal.set(g.attributes.normal.array, at * 3)
    c.setStyle(parts[i].c, '') // kept as written: the shader works in screen colours
    for (let k = 0; k < g.attributes.position.count; k++) color.set([c.r, c.g, c.b], (at + k) * 3)
    at += g.attributes.position.count
    g.dispose()
  })
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(position, 3))
  out.setAttribute('normal', new BufferAttribute(normal, 3))
  out.setAttribute('color', new BufferAttribute(color, 3))
  out.computeBoundingBox()
  out.computeBoundingSphere()
  return out
}

