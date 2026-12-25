// Draws the city on a canvas, for any place, height and turn of the view. Shapes that never change are kept as
// ready-made paths in square tiles of land, so a frame only touches the tiles in sight.
import { clamp, mix } from './geom'

const hex = (c) => {
  const s = c.length < 6 ? [...c.slice(1, 4)].map((x) => x + x).join('') : c.slice(1, 7)
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))
}
export const blend = (a, b, t) => {
  const [p, q] = [hex(a), hex(b)]
  return `#${p.map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`
}

// Every tint on the map comes from the six colours in the settings, so changing one keeps the rest in tune.
export function tints(c) {
  const land = (other, t) => blend(c.land, other, t)
  return {
    ...c,
    field: { crop: land('#c9b46a', 0.17), meadow: land(c.park, 0.34), wood: land(c.park, 0.62) },
    furrow: land('#a98f52', 0.24),
    bank: blend(c.land, c.water, 0.5),
    deep: blend(c.water, c.ink, 0.36),
    glint: blend(c.water, c.streets, 0.55),
    block: { home: land(c.park, 0.4), old: land('#d08a5e', 0.3), business: land('#a7adb8', 0.36), yards: land('#9c7f55', 0.27), market: land('#e7a64a', 0.3), station: land('#8c93a0', 0.3) },
    roof: {
      home: ['#c9785c', '#f4e7cf', '#d99a72'].map((x) => blend(x, c.land, 0.2)),
      old: ['#cf8763', '#d99b78', '#c37a5a'].map((x) => blend(x, c.land, 0.22)),
      business: ['#f8f4ea', '#dfe2e2', '#eee7d8'].map((x) => blend(x, c.land, 0.1)),
      yards: ['#b9a27c', '#c9b690', '#a9a08c'].map((x) => blend(x, c.land, 0.15)),
      market: ['#eebf74', '#f3d79e', '#e2a870'].map((x) => blend(x, c.land, 0.2)),
      station: ['#c3c6c6', '#ded8c9', '#b3b9bd'].map((x) => blend(x, c.land, 0.15)),
    },
    mark: blend(c.streets, '#ffffff', 0.4),
    tree: blend(c.park, c.ink, 0.2),
    leaf: blend(c.park, c.ink, 0.07),
    shade: `rgba(${hex(c.ink)}, 0.17)`,
    seam: `rgba(${hex(c.ink)}, 0.2)`,
    path: blend(c.park, c.streets, 0.72),
  }
}

// how far a roof at x, y slides away from the middle of the view: 0 from high up
const tall = (z) => clamp((z - 0.5) / 0.5) * 0.00055
export const slide = (cam, x, y, h) => [clamp((x - cam.x) * h * tall(cam.z), -30, 30), clamp((y - cam.y) * h * tall(cam.z), -30, 30)]

const TILE = 340
const SUN = [0.62, 0.78] // where shadows fall
const trace = (path, shape) => {
  shape.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
  path.closePath()
}
const thread = (path, points) => points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))

// a shape together with the ground it shades
function shadow(path, shape, h) {
  const dx = SUN[0] * h
  const dy = SUN[1] * h
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length]
    if ((b[1] - a[1]) * dx - (b[0] - a[0]) * dy > 0) trace(path, [a, [a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy], b].reverse())
  })
  trace(path, shape.map(([x, y]) => [x + dx, y + dy]))
}

export function makePainter(city, colors) {
  const t = tints(colors)
  const tiles = new Map()
  const tile = ([x, y]) => {
    const key = `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`
    if (!tiles.has(key)) tiles.set(key, { box: [Infinity, Infinity, -Infinity, -Infinity], paths: new Map(), buildings: [] })
    return tiles.get(key)
  }
  const stretch = (k, shape, by = 14) => {
    for (const [x, y] of shape) {
      k.box[0] = Math.min(k.box[0], x - by)
      k.box[1] = Math.min(k.box[1], y - by)
      k.box[2] = Math.max(k.box[2], x + by)
      k.box[3] = Math.max(k.box[3], y + by)
    }
  }
  const layer = (k, name) => {
    if (!k.paths.has(name)) k.paths.set(name, new Path2D())
    return k.paths.get(name)
  }
  const names = new Set()
  const put = (at, name, shape, draw = trace) => {
    names.add(name)
    const k = tile(at)
    stretch(k, shape)
    draw(layer(k, name), shape)
  }

  for (const f of city.fields) put(f.shape[0], `field ${f.kind}`, f.shape)
  for (const b of city.blocks) {
    put(b.at, 'street', b.shape)
    put(b.at, `block ${b.d}`, b.shape)
  }
  for (const p of city.parks) {
    put(p.at, 'street', p.shape)
    put(p.at, 'park', p.shape)
  }
  for (const p of city.plazas) {
    put(p.at, 'street', p.shape)
    put(p.at, 'plaza', p.shape)
  }
  for (const b of city.buildings) {
    const k = tile(b.at)
    stretch(k, b.shape, 60)
    k.buildings.push(b)
    shadow(layer(k, 'shadow'), b.shape, b.h * (b.kind === 'tower' ? 0.24 : 0.42))
    b.roof = b.mark && b.kind !== 'stall' ? t.mark : b.kind === 'stall' ? (b.tone === 1 ? t.streets : b.tone ? t.roof.market[0] : t.roof.home[0]) : t.roof[b.d][b.tone]
    const key = `roof ${b.roof}`
    put(b.at, key, b.shape)
  }
  const dot = (path, [[x, y, r]]) => {
    path.moveTo(x + r, y)
    path.arc(x, y, r, 0, Math.PI * 2)
  }
  for (const [x, y, r] of city.trees) {
    put([x, y], 'tree shade', [[x + r * 0.35, y + r * 0.45, r]], dot)
    put([x, y], 'tree', [[x, y, r]], dot)
    put([x, y], 'leaf', [[x - r * 0.22, y - r * 0.25, r * 0.6]], dot)
  }
  const roofs = [...names].filter((n) => n.startsWith('roof '))

  const water = new Path2D()
  thread(water, city.water)
  const glints = new Path2D()
  for (let x = city.bounds[0] - 900, n = 0; x < city.bounds[2] + 900; x += 46, n++) {
    const off = [-24, 13, -5, 27, -15, 4][n % 6]
    glints.moveTo(x, city.riverY(x) + off)
    for (let k = 1; k <= 4; k++) glints.lineTo(x + k * 7, city.riverY(x + k * 7) + off)
  }
  const roads = city.roads.map((r) => {
    const p = new Path2D()
    r.path.forEach(([x, y], i) => {
      if (!i) return p.moveTo(x, y)
      const next = r.path[i + 1]
      if (!next || r.path.length < 4) return p.lineTo(x, y)
      p.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2)
    })
    return { ...r, p }
  })
  const rails = city.rails.map((r) => {
    const p = new Path2D()
    thread(p, r)
    return p
  })
  const furrows = new Path2D()
  for (const f of city.fields) {
    if (f.kind !== 'crop' || Math.round(f.shape[0][0]) % 2) continue
    // furrows run along the field and stop short of its edge
    const c = Math.cos(f.turn)
    const s = Math.sin(f.turn)
    const across = f.shape.map(([x, y]) => -x * s + y * c)
    for (let v = Math.min(...across) + 12; v < Math.max(...across) - 8; v += 15) {
      const hits = []
      f.shape.forEach((a, i) => {
        const b = f.shape[(i + 1) % f.shape.length]
        const da = -a[0] * s + a[1] * c - v
        const db = -b[0] * s + b[1] * c - v
        if (da > 0 !== db > 0) {
          const k = da / (da - db)
          hits.push((a[0] + (b[0] - a[0]) * k) * c + (a[1] + (b[1] - a[1]) * k) * s)
        }
      })
      if (hits.length !== 2) continue
      const [p, q] = hits.sort((a, b) => a - b)
      if (q - p < 40) continue
      furrows.moveTo((p + 14) * c - v * s, (p + 14) * s + v * c)
      furrows.lineTo((q - 14) * c - v * s, (q - 14) * s + v * c)
    }
  }

  // what is written on the map. `said` holds the words and the typefaces.
  function letters(ctx, cam, said, w, h, dpr) {
    const co = Math.cos(cam.r)
    const si = Math.sin(cam.r)
    const at = ([x, y]) => [cam.fx + ((x - cam.x) * co - (y - cam.y) * si) * cam.z, cam.fy + ((x - cam.x) * si + (y - cam.y) * co) * cam.z]
    const upright = (a) => {
      let r = Math.atan2(Math.sin(a), Math.cos(a))
      if (r > Math.PI / 2) r -= Math.PI
      if (r <= -Math.PI / 2) r += Math.PI
      return r
    }
    const write = (text, x, y, angle, size, weight, spacing, color, halo, align = 'center') => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.font = `${weight} ${size}px ${said.face}`
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${text.plain ? 0 : spacing}px`
      ctx.textAlign = align
      ctx.textBaseline = 'middle'
      if (halo) {
        ctx.lineJoin = 'round'
        ctx.lineWidth = halo[1]
        ctx.strokeStyle = halo[0]
        ctx.strokeText(text.text, 0, 0)
      }
      ctx.fillStyle = color
      ctx.fillText(text.text, 0, 0)
    }
    // streets, once the view is low enough to read them
    const near = clamp((cam.z - 0.75) / 0.35)
    if (near > 0) {
      ctx.globalAlpha = near * 0.82
      for (const st of said.streets) {
        const size = clamp(st.wide * cam.z * 0.62, 8.5, 13)
        const [x, y] = at(st.at)
        if (x < -200 || y < -200 || x > w + 200 || y > h + 200) continue
        write(st, x, y, upright(st.angle + cam.r), size, 600, size * 0.09, t.ink, [t.streets, 3.5])
      }
      ctx.globalAlpha = 1
    }
    // the river, letter by letter along the current
    if (said.river) {
      const size = clamp(34 * cam.z, 11, 40)
      const flip = Math.cos(cam.r) < 0 || (Math.abs(Math.cos(cam.r)) < 0.35 && Math.sin(cam.r) > 0) ? -1 : 1
      const word = said.river
      ctx.font = `600 ${size}px ${said.face}`
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
      const chars = word.plain ? [word.text] : [...word.text]
      const widths = chars.map((c) => ctx.measureText(c).width + size * 0.42)
      const long = widths.reduce((a, b) => a + b, 0) / cam.z
      for (const [n, spot] of said.riverAt.entries()) {
        // from high up once is enough
        if (long > spot.room || (n && cam.z < said.far * 1.5)) continue
        let x = spot.x - (flip * long) / 2
        chars.forEach((c, i) => {
          const step = widths[i] / cam.z
          const mid = x + (flip * step) / 2
          x += flip * step * 0.94
          const turn = Math.atan2(city.riverY(mid + 6) - city.riverY(mid - 6), 12)
          const [px, py] = at([mid, city.riverY(mid)])
          write({ text: c, plain: true }, px, py, turn + cam.r + (flip < 0 ? Math.PI : 0), size, 600, 0, t.deep, null)
        })
      }
    }
    // district names stand outside the houses, always level
    const low = 1 - clamp((cam.z - said.far * 1.45) / (said.far * 0.4))
    if (low > 0) {
      ctx.globalAlpha = low
      const size = clamp(w / 62, 13, 21)
      const taken = []
      const hits = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
      for (const d of said.districts) {
        const [ex, ey] = [d.dir[0] * co - d.dir[1] * si, d.dir[0] * si + d.dir[1] * co]
        const align = ex > 0.55 ? 'left' : ex < -0.55 ? 'right' : 'center'
        // on a narrow screen each word has its own line
        const rows = w < 600 ? d.text.split(' ') : [d.text]
        ctx.font = `700 ${size}px ${said.face}`
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${d.plain ? 0 : size * 0.16}px`
        const wide = Math.max(...rows.map((r) => ctx.measureText(r).width))
        const high = rows.length * size * 1.15
        const lead = align === 'left' ? 0 : align === 'right' ? wide : wide / 2
        const spots = d.at.map((p) => {
          let [x, y] = at(p)
          x += ex * 8
          // a place just past the edge of the screen is pulled in; one far outside stays outside
          if (x > -w * 0.15 && x < w * 1.15) x = clamp(x, 12 + lead, Math.max(12 + lead, w - 12 - wide + lead))
          y += ey * 12
          return { x, y, box: [x - lead - 4, y - high / 2 - 2, x - lead + wide + 4, y + high / 2 + 2] }
        })
        // take the place that is clear of panels, pins and other names; stay there while the view moves
        if (said.still || d.pick === undefined) {
          const cost = spots.map((q, i) => i * 0.4 + said.panels.filter((p) => hits(q.box, p)).length * 40 + said.heads.filter((p) => hits(q.box, p)).length * 4 + taken.filter((p) => hits(q.box, p)).length * 9 + (q.box[1] < 4 || q.box[3] > h - 4 ? 30 : 0) - (i === d.pick ? 0.9 : 0))
          d.pick = cost.indexOf(Math.min(...cost))
          d.lost = cost[d.pick] > 25
        }
        if (d.lost) continue
        const spot = spots[d.pick]
        taken.push(spot.box)
        rows.forEach((text, i) => write({ text, plain: d.plain }, spot.x, spot.y + (i - (rows.length - 1) / 2) * size * 1.15, 0, size, 700, size * 0.16, t.ink, [t.land, 6], align))
      }
      ctx.globalAlpha = 1
    }
  }

  return function paint(ctx, cam, w, h, dpr, said, chosen) {
    const co = Math.cos(cam.r) * cam.z
    const si = Math.sin(cam.r) * cam.z
    const world = () => ctx.setTransform(dpr * co, dpr * si, -dpr * si, dpr * co, dpr * (cam.fx - co * cam.x + si * cam.y), dpr * (cam.fy - si * cam.x - co * cam.y))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = t.land
    ctx.fillRect(0, 0, w * dpr, h * dpr)
    world()

    // the piece of land in sight
    const see = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [sx, sy] of [[0, 0], [w, 0], [w, h], [0, h]]) {
      const dx = (sx - cam.fx) / cam.z
      const dy = (sy - cam.fy) / cam.z
      const c = Math.cos(cam.r)
      const s = Math.sin(cam.r)
      const x = cam.x + dx * c + dy * s
      const y = cam.y - dx * s + dy * c
      see[0] = Math.min(see[0], x)
      see[1] = Math.min(see[1], y)
      see[2] = Math.max(see[2], x)
      see[3] = Math.max(see[3], y)
    }
    const shown = []
    for (const k of tiles.values()) if (k.box[2] > see[0] && k.box[0] < see[2] && k.box[3] > see[1] && k.box[1] < see[3]) shown.push(k)
    const flood = (name, color) => {
      ctx.fillStyle = color
      for (const k of shown) {
        const p = k.paths.get(name)
        if (p) ctx.fill(p)
      }
    }

    for (const kind of ['crop', 'meadow', 'wood']) flood(`field ${kind}`, t.field[kind])
    ctx.lineWidth = 1.6
    ctx.strokeStyle = t.furrow
    ctx.stroke(furrows)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeStyle = t.streets
    for (const r of roads) {
      ctx.lineWidth = r.wide
      ctx.stroke(r.p)
    }
    ctx.lineWidth = 29
    for (const k of shown) {
      const p = k.paths.get('street')
      if (p) ctx.stroke(p)
    }
    // the river and its edge
    ctx.strokeStyle = t.bank
    ctx.lineWidth = city.river + 9
    ctx.stroke(water)
    ctx.strokeStyle = t.water
    ctx.lineWidth = city.river
    ctx.stroke(water)
    ctx.strokeStyle = t.glint
    ctx.lineWidth = 1.8
    ctx.stroke(glints)
    // bridges, each with a shadow on the water
    for (const [a, b] of city.spans) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      const nx = -(b[1] - a[1]) / l
      const ny = (b[0] - a[0]) / l
      ctx.lineCap = 'butt'
      const beam = (wide, color, dx = 0, dy = 0) => {
        ctx.beginPath()
        ctx.moveTo(a[0] + dx, a[1] + dy)
        ctx.lineTo(b[0] + dx, b[1] + dy)
        ctx.lineWidth = wide
        ctx.strokeStyle = color
        ctx.stroke()
      }
      beam(28, t.shade, 7, 9)
      beam(28, blend(t.land, t.ink, 0.3))
      beam(24.5, t.streets)
      ctx.lineWidth = 28
      ctx.strokeStyle = blend(t.land, t.ink, 0.3)
      for (const k of [0.3, 0.7]) {
        const [x, y] = [mix(a[0], b[0], k), mix(a[1], b[1], k)]
        ctx.beginPath()
        ctx.lineWidth = 7
        for (const s of [-1, 1]) {
          ctx.moveTo(x + nx * 12.6 * s, y + ny * 12.6 * s)
          ctx.lineTo(x + nx * 18 * s, y + ny * 18 * s)
        }
        ctx.stroke()
      }
    }
    for (const d of Object.keys(t.block)) flood(`block ${d}`, t.block[d])
    flood('plaza', blend(t.land, t.streets, 0.45))
    flood('park', t.park)
    for (const p of city.parks) {
      if (p.at[0] < see[0] - 400 || p.at[0] > see[2] + 400 || p.at[1] < see[1] - 400 || p.at[1] > see[3] + 400) continue
      ctx.save()
      ctx.beginPath()
      trace(ctx, p.shape)
      ctx.clip()
      ctx.strokeStyle = t.path
      const [x, y] = p.at
      if (p.grand) {
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.ellipse(x, y, p.ring[0], p.ring[1], 0, 0, Math.PI * 2)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          ctx.moveTo(x + dx * p.ring[0], y + dy * p.ring[1])
          ctx.lineTo(x + dx * 900, y + dy * 900)
        }
        ctx.stroke()
        ctx.beginPath()
        trace(ctx, p.pond)
        ctx.fillStyle = t.water
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = t.bank
        ctx.stroke()
      } else {
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(x, y, 8, 0, Math.PI * 2)
        for (const [px, py] of p.shape) {
          const l = Math.hypot(px - x, py - y) || 1
          ctx.moveTo(x + ((px - x) / l) * 8, y + ((py - y) / l) * 8)
          ctx.lineTo(px, py)
        }
        ctx.stroke()
      }
      ctx.restore()
    }
    // rails: a dark line with pale sleepers
    ctx.lineCap = 'butt'
    for (const r of rails) {
      ctx.lineWidth = 5
      ctx.strokeStyle = blend(t.land, t.ink, 0.55)
      ctx.stroke(r)
      ctx.setLineDash([7, 7])
      ctx.lineWidth = 2.6
      ctx.strokeStyle = t.streets
      ctx.stroke(r)
      ctx.setLineDash([])
    }
    flood('shadow', t.shade)

    // Roofs lean away from the middle of the view, more for taller buildings, so they slide as the camera passes.
    const lean = tall(cam.z)
    if (!lean) for (const name of roofs) flood(name, name.slice(5))
    else {
      const sorted = new Map()
      const walls = [new Path2D(), new Path2D()]
      const seams = new Path2D()
      const outline = new Path2D()
      const stripes = new Path2D()
      const fine = cam.z > 0.8
      for (const k of shown)
        for (const b of k.buildings) {
          const [x, y] = b.at
          if (x < see[0] - 90 || x > see[2] + 90 || y < see[1] - 90 || y > see[3] + 90) continue
          const [dx, dy] = slide(cam, x, y, b.h)
          if (!sorted.has(b.roof)) sorted.set(b.roof, new Path2D())
          const path = sorted.get(b.roof)
          const top = b.shape.map(([px, py]) => [px + dx, py + dy])
          trace(path, top)
          b.shape.forEach((p, i) => {
            const q = b.shape[(i + 1) % b.shape.length]
            const n = [q[1] - p[1], p[0] - q[0]]
            if (n[0] * dx + n[1] * dy < 0) trace(walls[n[0] * SUN[0] + n[1] * SUN[1] > 0 ? 1 : 0], [p, q, top[(i + 1) % top.length], top[i]])
          })
          if (!fine) continue
          if (b.mark) trace(outline, top)
          const c = Math.cos(b.turn || 0)
          const s = Math.sin(b.turn || 0)
          const [mx, my] = [x + dx, y + dy]
          if (b.kind === 'tower') {
            // a smaller storey on the roof
            trace(seams, top.map(([px, py]) => [mx + (px - mx) * 0.52, my + (py - my) * 0.52]))
          } else if (b.kind === 'court') trace(stripes, top.map(([px, py]) => [mx + (px - mx) * 0.42, my + (py - my) * 0.42]))
          else {
            const us = top.map(([px, py]) => (px - mx) * c + (py - my) * s)
            const vs = top.map(([px, py]) => -(px - mx) * s + (py - my) * c)
            const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
            const line = (to, a, e, f, g) => {
              to.moveTo(mx + a * c - e * s, my + a * s + e * c)
              to.lineTo(mx + f * c - g * s, my + f * s + g * c)
            }
            if (b.kind === 'shed') {
              // ribs from eave to eave, also where the shed is cut at a slant
              for (let u = u0 + 12; u < u1 - 5; u += 12) {
                const ends = []
                us.forEach((a, i) => {
                  const j = (i + 1) % us.length
                  if (a > u !== us[j] > u) ends.push(mix(vs[i], vs[j], (u - a) / (us[j] - a)))
                })
                if (ends.length === 2) line(seams, u, mix(ends[0], ends[1], 0.09), u, mix(ends[0], ends[1], 0.91))
              }
            } else if (b.kind === 'stall') for (const f of [0.17, 0.5, 0.83]) line(stripes, mix(u0, u1, f), v0, mix(u0, u1, f), v1)
            else if (b.kind === 'hall') for (const f of [0.2, 0.4, 0.6, 0.8]) line(seams, u0, mix(v0, v1, f), u1, mix(v0, v1, f))
            else if (b.kind === 'plain') trace(seams, top.map(([px, py]) => [mx + (px - mx) * 0.78, my + (py - my) * 0.78]))
            else if (b.kind === 'shop') {
              // a roof with four slopes
              const run = Math.max(0, u1 - u0 - (v1 - v0) * 0.9) / 2
              const m = (u0 + u1) / 2
              line(seams, m - run, 0, m + run, 0)
              for (const p of top) {
                const u = (p[0] - mx) * c + (p[1] - my) * s
                seams.moveTo(p[0], p[1])
                seams.lineTo(mx + (u < m ? m - run : m + run) * c, my + (u < m ? m - run : m + run) * s)
              }
            } else line(seams, u0 * 0.72, 0, u1 * 0.72, 0)
          }
        }
      ctx.fillStyle = blend(t.land, t.ink, 0.24)
      ctx.fill(walls[0])
      ctx.fillStyle = blend(t.land, t.ink, 0.38)
      ctx.fill(walls[1])
      for (const [color, path] of sorted) {
        ctx.fillStyle = color
        ctx.fill(path)
      }
      if (fine) {
        ctx.globalAlpha = clamp((cam.z - 0.8) / 0.3)
        ctx.lineCap = 'butt'
        ctx.lineWidth = 1
        ctx.strokeStyle = t.seam
        ctx.stroke(seams)
        ctx.save()
        ctx.lineWidth = 3.4
        ctx.strokeStyle = 'rgba(255, 252, 244, 0.8)'
        ctx.fillStyle = t.path
        ctx.stroke(stripes)
        ctx.restore()
        ctx.lineWidth = 1.3
        ctx.strokeStyle = t.ink
        ctx.stroke(outline)
        ctx.globalAlpha = 1
      }
    }
    flood('tree shade', t.shade)
    flood('tree', t.tree)
    flood('leaf', t.leaf)

    // the ground under the chosen pin
    if (chosen) {
      ctx.beginPath()
      ctx.arc(chosen[0], chosen[1], 34, 0, Math.PI * 2)
      ctx.lineWidth = 2.6
      ctx.setLineDash([9, 6.2])
      ctx.strokeStyle = t.pin
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (said) letters(ctx, cam, said, w, h, dpr)
  }
}

