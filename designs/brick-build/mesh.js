// Shapes into geometry: rounded edges, dished studs, print.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const GAP = 0.025 // the seam between two bricks
const EDGE = 0.07
export const STUD_R = 0.335
export const STUD_H = 0.17

// a broad, low stud with a dish in the middle
export function studGeometry(segments = 18) {
  const line = [
    [STUD_R, 0],
    [STUD_R, STUD_H - 0.045],
    [STUD_R - 0.04, STUD_H],
    [0.21, STUD_H],
    [0.16, STUD_H - 0.055],
    [0, STUD_H - 0.055],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  return toCreasedNormals(new THREE.LatheGeometry(line, segments), 0.7)
}

function extrude(points, depth) {
  const bevel = 0.05
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2 - GAP * 2, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel - GAP, bevelThickness: bevel, bevelSegments: 2 })
  g.translate(0, 0, bevel + GAP)
  return toCreasedNormals(g, 0.6)
}

const half = (cx, cy, r, ry, from, to, n = 22) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]
})

function solid(s) {
  if (s.kind === 'box') {
    const thin = Math.min(s.w, s.h, s.d)
    const gap = thin < 0.3 ? 0 : GAP
    const g = thin < 0.3 ? new THREE.BoxGeometry(s.w, s.h, s.d) : new RoundedBoxGeometry(s.w - gap * 2, s.h - gap, s.d - gap * 2, 2, Math.min(EDGE, thin / 3))
    return g.translate(s.x + s.w / 2, s.y + s.h / 2, s.z + s.d / 2)
  }
  if (s.kind === 'mast') return new THREE.CylinderGeometry(s.w / 2, s.w / 2, s.h, 12).translate(s.x + s.w / 2, s.y + s.h / 2, s.z + s.d / 2)
  if (s.kind === 'arch') {
    const r = s.w / 2 - s.leg
    const top = s.h - s.crown
    const rise = Math.min(r, top - 0.1)
    const pts = [[0, 0], [0, s.h], [s.w, s.h], [s.w, 0], [s.w - s.leg, 0], ...half(s.w / 2, top - rise, r, rise, 0, Math.PI), [s.leg, 0]]
    return extrude(pts.reverse(), s.d).translate(s.x, s.y, s.z)
  }
  if (s.kind === 'barrel') {
    const pts = [[0, 0], [s.w, 0], ...half(s.w / 2, 0.01, s.w / 2, s.h, 0, Math.PI)]
    return extrude(pts, s.d).translate(s.x, s.y, s.z)
  }
  // a slope: high edge at u = 0, falling to a small lip at the far side
  const long = s.dir === 'front' || s.dir === 'back' ? s.d : s.w
  const wide = s.dir === 'front' || s.dir === 'back' ? s.w : s.d
  const g = extrude([[0, 0], [long, 0], [long, 0.22], [0, s.h]], wide)
  if (s.dir === 'right') return g.translate(s.x, s.y, s.z)
  if (s.dir === 'left') return g.rotateY(Math.PI).translate(s.x + s.w, s.y, s.z + s.d)
  if (s.dir === 'front') return g.rotateY(-Math.PI / 2).translate(s.x + s.w, s.y, s.z)
  return g.rotateY(Math.PI / 2).translate(s.x, s.y, s.z + s.d)
}

const ready = (g, color) => {
  const flat = g.index ? g.toNonIndexed() : g
  for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name)
  const n = flat.attributes.position.count
  const paint = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) paint.set([color.r, color.g, color.b], i * 3)
  flat.setAttribute('color', new THREE.BufferAttribute(paint, 3))
  flat.morphAttributes = {}
  return flat
}

let studSource = null
// one geometry out of many shapes, moved so that `pivot` is its origin
export function partGeometry(shapes, colors, pivot) {
  studSource ||= studGeometry(16)
  const list = []
  for (const s of shapes) {
    if (s.kind === 'label') continue
    const color = new THREE.Color(colors[s.c])
    list.push(ready(solid(s), color))
    if (s.studs) {
      const [nx, nz] = [Math.max(1, Math.floor(s.w + 0.01)), Math.max(1, Math.floor(s.d + 0.01))]
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) list.push(ready(studSource.clone().translate(s.x + s.w / 2 + i - (nx - 1) / 2, s.y + s.h - GAP / 2, s.z + s.d / 2 + k - (nz - 1) / 2), color))
    }
  }
  if (!list.length) return null
  const g = mergeGeometries(list)
  list.forEach((x) => x.dispose())
  return g.translate(-pivot[0], -pivot[1], -pivot[2])
}

// text as large as its box allows, on a clear ground
export function textTexture(text, w, h, ink, { font, rtl, px = 72 }) {
  const c = document.createElement('canvas')
  c.width = Math.max(2, Math.round(w * px))
  c.height = Math.max(2, Math.round(h * px))
  const ctx = c.getContext('2d')
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = rtl ? 'rtl' : 'ltr'
  const room = c.width * 0.94
  // the size at which these rows fill the box
  const fitting = (rows) => {
    const size = (c.height / rows.length) * 0.92
    ctx.font = `600 ${size}px ${font}`
    return size * Math.min(1, room / Math.max(...rows.map((r) => ctx.measureText(r).width)))
  }
  let rows = Array.isArray(text) ? text : [text]
  let size = fitting(rows)
  if (rows.length === 1) {
    // a long label reads better on two lines
    const words = rows[0].split(/\s+/)
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      if (fitting(two) > size * 1.1) [rows, size] = [two, fitting(two)]
    }
    if (size < px * 0.17) return null // too small to be read: leave the brick plain
  }
  ctx.font = `600 ${size}px ${font}`
  const lead = rows.length > 1 && !Array.isArray(text) ? Math.min(c.height / rows.length, size * 1.1) : c.height / rows.length
  const top = (c.height - lead * rows.length) / 2
  rows.forEach((r, i) => ctx.fillText(r, c.width / 2, top + lead * (i + 0.5) + size * 0.045))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// the plane a label is printed on, just off the face of its brick
export function labelMesh(s, texture, pivot) {
  const side = s.face === 'left' || s.face === 'right'
  const g = new THREE.PlaneGeometry(side ? s.d : s.w, s.h)
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  m.receiveShadow = true
  const off = 0.012
  const [cx, cy, cz] = [s.x + s.w / 2 - pivot[0], s.y + s.h / 2 - pivot[1], s.z + s.d / 2 - pivot[2]]
  const [nx, nz] = { front: [0, 1], back: [0, -1], right: [1, 0], left: [-1, 0] }[s.face]
  m.position.set(cx + nx * (s.w / 2 + off), cy, cz + nz * (s.d / 2 + off))
  m.rotation.y = { front: 0, back: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 }[s.face]
  return m
}

// the shade that gathers round the foot of every stud, repeated over the plate
export function plateTexture(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 64, 64)
  const g = ctx.createRadialGradient(34, 33, 18, 34, 33, 31)
  g.addColorStop(0, 'rgba(0,40,20,.55)')
  g.addColorStop(1, 'rgba(0,40,20,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
