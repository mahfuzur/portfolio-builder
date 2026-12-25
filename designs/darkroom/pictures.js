// The pictures on the prints. Each is a greyscale drawing made in code from a seed (the words of the
// entry) and one number (its years, or how much there is to say about it), and returned as an SVG
// address an <img> can show. None of them is a photograph and none says anything about the person.
// Every picture is dark at the foot, because the title is burned out of it there.

// a small repeatable random: the same entry always gets the same picture
export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
function dice(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { r: next, in: (lo, hi) => lo + (hi - lo) * next(), pick: (list) => list[Math.floor(next() * list.length)] }
}

const f = (n) => Math.round(n * 10) / 10
const grey = (v) => {
  const x = Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${x}${x}${x}`
}
const rect = (x, y, w, h, v, more = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${typeof v === 'number' ? grey(v) : v}"${more}/>`
const poly = (points, v, more = '') => `<path d="M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z" fill="${typeof v === 'number' ? grey(v) : v}"${more}/>`
const line = (x1, y1, x2, y2, v, w, more = '') => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${grey(v)}" stroke-width="${f(w)}" fill="none"${more}/>`
const circle = (x, y, r, v, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${typeof v === 'number' ? grey(v) : v}"${more}/>`
const down = (id, ...stops) => `<linearGradient id="${id}" x2="0" y2="1">${stops.map(([o, v, a = 1]) => `<stop offset="${o}" stop-color="${grey(v)}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
const across = (id, ...stops) => down(id, ...stops).replace('x2="0" y2="1"', 'x2="1" y2="0"')
const round = (id, at, ...stops) => `<radialGradient id="${id}" ${at}>${stops.map(([o, v, a = 1]) => `<stop offset="${o}" stop-color="${grey(v)}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
const blur = (id, x, y = x) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${x} ${y}"/></filter>`
// soft noise as light or dark smoke: clouds, water, sand
const noise = (id, freq, octaves, seed, v, gain, cut) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed % 997}"/><feColorMatrix values="0 0 0 0 ${v} 0 0 0 0 ${v} 0 0 0 0 ${v} ${gain} 0 0 0 ${cut}"/></filter>`

// ---- upright pictures, 400 by 500: the jobs ----

function skyline(d, n) {
  const level = 318
  let far = ''
  let near = ''
  let lit = ''
  for (let x = -10; x < 410; ) {
    const w = d.in(22, 48)
    far += rect(x, level - d.in(60, 170), w + 1, 200, d.in(148, 170))
    x += w
  }
  for (let x = -20; x < 410; ) {
    const w = d.in(34, 66)
    const h = d.in(50, 150) + (d.r() < 0.25 ? 70 : 0)
    const v = d.in(34, 70)
    near += rect(x, level - h, w, h, v) + rect(x, level - h, w * 0.3, h, v + 16)
    if (d.r() < 0.4) near += line(x + w * 0.6, level - h, x + w * 0.6, level - h - d.in(14, 40), v, 1.6)
    // more lit windows for a longer stay
    for (let wy = level - h + 9; wy < level - 8; wy += 10)
      for (let wx = x + 5; wx < x + w - 6; wx += 8) if (d.r() < 0.1 + n * 0.028) lit += rect(wx, wy, 3.6, 5, d.in(170, 250))
    x += w + d.in(-3, 8)
  }
  return {
    defs: down('s', [0, 92], [0.62, 214], [1, 226]) + noise('c', '.006 .016', 5, d.r() * 900, 0.97, 2.6, -1.1) + noise('w', '.006 .11', 3, d.r() * 900, 0.8, 2.2, -1.15) + down('r', [0, 74], [0.5, 34], [1, 14]) + blur('m', 1.5, 9),
    art:
      rect(0, 0, 400, 320, 'url(#s)') + rect(0, 0, 400, 300, 200, ' filter="url(#c)"') + far + rect(0, 230, 400, 90, 214, ' opacity=".28"') + near + `<g id="l">${lit}</g>` +
      rect(0, level, 400, 190, 'url(#r)') + `<g transform="matrix(1 0 0 -.62 0 ${level * 1.62})" opacity=".55" filter="url(#m)"><use href="#l"/></g>` + rect(0, level, 400, 190, 120, ' filter="url(#w)" opacity=".5"'),
  }
}

function road(d, n) {
  const hx = d.in(170, 250)
  const hy = 248
  const at = (t, x0) => [hx + (x0 - hx) * t, hy + 270 * t]
  let poles = ''
  let last = null
  const count = Math.min(9, 3 + n)
  for (let i = count; i >= 1; i--) {
    const t = 0.95 * Math.pow(0.66, i - 1)
    const [x, y] = at(t, 470)
    const top = y - 330 * t
    const arm = 34 * t
    poles += line(x, y, x, top, 26, Math.max(1, 9 * t)) + line(x - arm, top + 22 * t, x + arm, top + 16 * t, 26, Math.max(0.8, 5 * t))
    if (last)
      for (const s of [-1, 1]) {
        const a = [last.x + s * last.arm, last.top + 19 * last.t]
        const b = [x + s * arm, top + 19 * t]
        poles += `<path d="M${f(a[0])} ${f(a[1])}Q${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2 + 26 * t)} ${f(b[0])} ${f(b[1])}" stroke="#2a2a2a" stroke-width="${f(Math.max(0.6, 1.7 * t))}" fill="none"/>`
      }
    last = { x, top, arm, t }
  }
  let dashes = ''
  for (let t = 0.05; t < 1; t *= 1.55) dashes += poly([at(t, 192), at(t * 1.24, 192), at(t * 1.24, 208), at(t, 208)], 214)
  return {
    defs: down('s', [0, 58], [0.45, 128], [1, 236]) + noise('c', '.005 .013', 6, d.r() * 900, 1, 3.4, -1.5) + noise('g', '.02 .16', 3, d.r() * 900, 0.75, 1.8, -0.95) + down('d', [0, 128], [0.35, 58], [1, 22]) + down('t', [0, 150], [0.4, 82], [1, 40]),
    art:
      rect(0, 0, 400, 250, 'url(#s)') + rect(0, 0, 400, 250, 255, ' filter="url(#c)"') +
      poly([[0, 250], [0, 238], [90, 231], [170, 243], [260, 235], [400, 244], [400, 250]], 118) +
      rect(0, 248, 400, 252, 'url(#d)') + rect(0, 248, 400, 252, 100, ' filter="url(#g)" opacity=".55"') +
      poly([[hx - 3, hy], [hx + 3, hy], at(1, 460), at(1, -60)], 'url(#t)') + dashes + poles,
  }
}

function ridges(d, n) {
  const layers = Math.min(7, 4 + Math.floor(n / 3))
  let art = rect(0, 0, 400, 500, 'url(#s)') + circle(d.in(90, 310), d.in(80, 130), d.in(20, 30), 252, ' filter="url(#b)"') + rect(0, 0, 400, 220, 250, ' filter="url(#c)" opacity=".7"')
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1)
    const base = 180 + k * 160
    const v = 196 - k * 172
    const a = d.in(0, 6)
    const b = d.in(0, 6)
    const pts = []
    for (let x = -10; x <= 410; x += 8) pts.push([x, base - 34 * Math.sin(x / (74 - k * 20) + a) - 16 * Math.sin(x / 27 + b) - 5 * d.r()])
    art += poly([...pts, [410, 500], [-10, 500]], v)
    if (k > 0.55)
      for (let x = d.in(-4, 6); x < 404; x += d.in(7, 20) * (0.7 + k * 0.5)) {
        const y = pts[Math.min(pts.length - 1, Math.max(0, Math.round((x + 10) / 8)))][1] + 4
        const h = d.in(16, 40) * k
        art += poly([[x, y - h], [x + h * 0.2, y + 3], [x - h * 0.2, y + 3]], v)
      }
    if (i < layers - 1) art += rect(0, base - 10, 400, 120, 'url(#m)', ` opacity="${f(0.75 - k * 0.3)}"`)
  }
  return { defs: down('s', [0, 150], [0.4, 236], [1, 220]) + down('m', [0, 236, 0], [0.7, 232, 0.9], [1, 232, 0]) + noise('c', '.005 .02', 5, d.r() * 900, 1, 2.6, -1.2) + blur('b', 2), art }
}

function pier(d, n) {
  const hx = d.in(150, 250)
  const pairs = Math.min(11, 5 + n)
  let posts = ''
  for (let i = pairs; i >= 0; i--) {
    const t = Math.pow(0.74, i)
    for (const side of [-1, 1]) {
      const x = hx + side * 150 * t
      const y = 214 + 236 * t
      const h = (96 + d.in(-14, 14)) * t
      const w = 17 * t
      const v = 14 + (1 - t) * 104
      posts += rect(x - w / 2, y, w, h * 0.85, v + 10, ' opacity=".4" filter="url(#b)"') + rect(x - w / 2, y - h, w, h, v) + rect(x - w / 2, y - h, w * 0.28, h, v + 34) + `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.95)}" ry="${f(w * 0.24)}" fill="${grey(236)}" opacity=".5"/>`
    }
  }
  return {
    defs: down('s', [0, 120], [1, 240]) + down('w', [0, 232], [0.35, 172], [0.75, 74], [1, 30]) + noise('c', '.004 .03', 5, d.r() * 900, 1, 2.4, -1.05) + noise('l', '.003 .05', 3, d.r() * 900, 1, 1.9, -0.95) + blur('b', 2.5, 5),
    art: rect(0, 0, 400, 212, 'url(#s)') + rect(0, 0, 400, 212, 255, ' filter="url(#c)"') + poly([[0, 212], [0, 205], [70, 200], [150, 208], [400, 211]], 168) + rect(0, 211, 400, 289, 'url(#w)') + rect(0, 211, 400, 200, 255, ' filter="url(#l)" opacity=".7"') + posts,
  }
}

function stairs(d, n) {
  // a stairwell seen from the top, one turn for every few years
  const cx = 200 + d.in(-14, 14)
  const cy = 206
  const turns = Math.min(4, 2 + n / 5)
  const steps = Math.round(turns * 20)
  let art = rect(0, 0, 400, 500, 216) + rect(0, 0, 400, 500, 'url(#v)')
  const spin = d.in(0, 6)
  let rail = ''
  for (let i = 0; i < steps; i++) {
    const k = i / steps
    const R = 292 * Math.pow(1 - k, 1.05) + 14
    const a = spin + i * ((Math.PI * 2) / 20)
    const b = a + (Math.PI * 2) / 20 + 0.012
    const next = R - 292 / steps / 1.1
    const light = 0.5 + 0.5 * Math.cos(a - 0.9)
    const v = (62 + 176 * light) * (1 - k * 0.72)
    const p = (ang, r) => [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]
    art += poly([p(a, R), p(b, next), p(b, next * 0.7), p(a, R * 0.7)], v)
    art += poly([p(b, next), p(b + 0.05, next * 0.99), p(b + 0.05, next * 0.7), p(b, next * 0.7)], v * 0.42)
    const [x, y] = p(a, R * 0.7)
    rail += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`
  }
  art += `<path d="${rail}" fill="none" stroke="#141414" stroke-width="6" stroke-linejoin="round"/><path d="${rail}" fill="none" stroke="#8c8c8c" stroke-width="1.4" transform="translate(-1.4 -1.8)"/>` + circle(cx, cy, 12, 26)
  return { defs: round('v', 'cx=".5" cy=".42" r=".7"', [0, 30, 0.9], [0.5, 90, 0.25], [1, 20, 0.75]), art }
}

function pane(d, n) {
  // light from a tall window falling on a floor
  const cols = 2 + (n > 6 ? 1 : 0)
  const rows = 4
  const x0 = d.in(56, 96)
  const w = 196
  const h = 222
  const cw = w / cols
  const rh = h / rows
  let art = rect(0, 0, 400, 500, 'url(#r)') + rect(x0 - 12, 26, w + 24, h + 24, 22) + rect(x0, 38, w, h, 'url(#o)')
  art += `<g filter="url(#b)" opacity=".7">`
  for (let i = 0; i < 9; i++) art += circle(x0 + d.in(0, w), 38 + d.in(h * 0.3, h), d.in(12, 32), d.in(120, 190))
  art += '</g>'
  for (let i = 1; i < cols; i++) art += rect(x0 + cw * i - 3, 38, 6, h, 26)
  for (let i = 1; i < rows; i++) art += rect(x0, 38 + rh * i - 2.5, w, 5, 26)
  art += rect(x0 - 20, 262, w + 40, 11, 150) + rect(x0 - 20, 273, w + 40, 7, 40) + rect(0, 322, 400, 178, 'url(#f)')
  // the same panes again, slanting over the floor
  const slant = d.in(60, 110)
  const floor = (u, v) => [x0 - 34 + slant * v + u * (w + 60 + 40 * v), 336 + v * 132]
  let patch = ''
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const u = c / cols
      const v = r / rows
      patch += poly([floor(u + 0.02, v + 0.02), floor(u + 1 / cols - 0.02, v + 0.02), floor(u + 1 / cols - 0.02, v + 1 / rows - 0.03), floor(u + 0.02, v + 1 / rows - 0.03)], 226 - r * 34)
    }
  art += `<g filter="url(#e)">${patch}</g>`
  // a plain chair against the light
  const cx = x0 + w + 26
  art += `<g stroke="#0e0e0e" stroke-width="6" fill="none"><path d="M${f(cx)} 398V214M${f(cx + 46)} 386V226M${f(cx)} 306L${f(cx - 44)} 316V414M${f(cx)} 306H${f(cx + 46)}M${f(cx - 44)} 316L${f(cx + 6)} 322V424"/><path d="M${f(cx)} 232H${f(cx + 46)}M${f(cx)} 252H${f(cx + 46)}" stroke-width="9"/></g>`
  return { defs: across('r', [0, 74], [0.6, 40], [1, 24]) + down('o', [0, 255], [1, 224]) + down('f', [0, 46], [1, 16]) + blur('b', 7) + blur('e', 1.6), art }
}

function arches(d, n) {
  // a passage of arches with daylight at its end
  const count = Math.min(9, 4 + Math.floor(n / 2))
  const cx = d.in(182, 218)
  let art = rect(0, 0, 400, 500, 30)
  const arch = (t) => {
    const w = 168 * t + 13
    const foot = 262 + 220 * t
    const spring = 248 - 60 * t
    return `M${f(cx - w)} ${f(foot)}V${f(spring)}A${f(w)} ${f(w)} 0 0 1 ${f(cx + w)} ${f(spring)}V${f(foot)}Z`
  }
  for (let i = 0; i <= count; i++) {
    const k = i / count
    const t = Math.pow(1 - k, 1.5)
    art += `<path d="${arch(t)}" fill="${grey(i % 2 ? 40 + k * 120 : 78 + k * 160)}"/>`
    if (i < count) art += `<path d="${arch(t)}" fill="none" stroke="${grey(130 + k * 110)}" stroke-width="${f(1.2 + 3 * t)}"/>`
  }
  const floor = 264
  art += `<path d="${arch(0)}" fill="#fff"/><path d="${arch(0.04)}" fill="#fff" filter="url(#g)" opacity=".85"/>`
  art += poly([[cx - 14, floor], [cx + 14, floor], [cx + 200, 500], [cx - 200, 500]], 'url(#f)') + poly([[cx - 6, floor], [cx + 6, floor], [cx + 54, 470], [cx - 54, 470]], 'url(#l)', ' filter="url(#e)"')
  // somebody's lamp post, far off, for scale
  return { defs: down('f', [0, 170], [0.4, 58], [1, 14]) + down('l', [0, 255, 0.95], [1, 190, 0]) + blur('g', 14) + blur('e', 3), art }
}

function bridge(d, n) {
  const spans = Math.min(6, 2 + Math.floor(n / 2))
  const level = 306
  const w = 460 / spans
  const deck = 196
  const shift = d.in(-60, 0)
  let holes = ''
  for (let i = 0; i < spans + 1; i++) {
    const a = shift + i * w + 9
    const r = (w - 18) / 2
    const ry = Math.min(r, 84)
    holes += `M${f(a)} ${level}V${f(deck + 22 + ry)}A${f(r)} ${f(ry)} 0 0 1 ${f(a + 2 * r)} ${f(deck + 22 + ry)}V${level}Z`
  }
  const body = `<path fill-rule="evenodd" d="M-10 ${level}V${deck}H410V${level}Z${holes}" fill="url(#k)"/>` + rect(-10, deck - 5, 420, 7, 118) + rect(-10, deck + 2, 420, 4, 24)
  let trees = ''
  for (let x = -10; x < 410; x += d.in(9, 22)) trees += circle(x, d.in(196, 214), d.in(10, 26), d.in(132, 158))
  return {
    defs: down('s', [0, 138], [1, 240]) + down('k', [0, 74], [1, 30]) + down('w', [0, 178], [0.45, 86], [1, 18]) + noise('c', '.006 .02', 5, d.r() * 900, 1, 2.6, -1.15) + noise('l', '.005 .14', 2, d.r() * 900, 0.95, 2, -1.05) + blur('b', 5) + blur('m', 1.2, 3.4),
    art:
      rect(0, 0, 400, 310, 'url(#s)') + rect(0, 0, 400, 230, 255, ' filter="url(#c)"') + `<g filter="url(#b)">${trees}${rect(0, 210, 400, 100, 146)}</g>` + body +
      rect(0, level, 400, 200, 'url(#w)') + `<g transform="matrix(1 0 0 -.9 0 ${level * 1.9})" opacity=".62" filter="url(#m)">${body}</g>` + rect(0, level, 400, 194, 255, ' filter="url(#l)" opacity=".4"'),
  }
}

function tree(d, n) {
  const paths = ['', '', '', '']
  const depth = Math.min(8, 6 + Math.floor(n / 4))
  const grow = (x, y, a, len, k) => {
    const x2 = x + Math.cos(a) * len
    const y2 = y + Math.sin(a) * len
    paths[Math.min(3, Math.floor(k / 2))] += `M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}`
    if (k >= depth) return
    grow(x2, y2, a - d.in(0.16, 0.56), len * d.in(0.7, 0.84), k + 1)
    grow(x2, y2, a + d.in(0.16, 0.56), len * d.in(0.7, 0.84), k + 1)
  }
  const x = d.in(160, 240)
  grow(x, 336, -Math.PI / 2 + d.in(-0.08, 0.08), 66, 0)
  let grass = ''
  for (let i = 0; i < 90; i++) {
    const gx = d.in(0, 400)
    const gy = 338 + d.in(0, 60)
    grass += `M${f(gx)} ${f(gy)}l${f(d.in(-4, 4))} ${f(-d.in(6, 20))}`
  }
  return {
    defs: down('s', [0, 176], [0.55, 246], [1, 226]) + noise('c', '.006 .02', 5, d.r() * 900, 0.62, 2.2, -1.2) + down('g', [0, 92], [0.3, 40], [1, 16]) + blur('b', 9),
    art:
      rect(0, 0, 400, 500, 'url(#s)') + rect(0, 0, 400, 300, 160, ' filter="url(#c)" opacity=".7"') + `<g filter="url(#b)">${poly([[0, 330], [0, 288], [80, 276], [190, 292], [300, 270], [400, 284], [400, 330]], 176)}</g>` +
      `<g fill="none" stroke="#161616" stroke-linecap="round">${paths.map((p, i) => p && `<path d="${p}" stroke-width="${[11, 5, 2.2, 1][i]}"/>`).join('')}</g>` +
      `<path d="M0 346Q${f(x)} 318 400 342V500H0Z" fill="url(#g)"/><path d="${grass}" stroke="#747474" stroke-width="1" fill="none" opacity=".6"/>`,
  }
}

function roofs(d, n) {
  const chimneys = Math.min(5, 1 + Math.floor(n / 2))
  let art = rect(0, 0, 400, 500, 'url(#s)') + rect(0, 0, 400, 320, 255, ' filter="url(#c)"')
  for (let i = 0; i < chimneys; i++) {
    const x = 36 + (i * 330) / Math.max(1, chimneys - 0.4) + d.in(-10, 10)
    const top = d.in(72, 150)
    const v = d.in(66, 104)
    let smoke = ''
    for (let k = 0; k < 9; k++) smoke += circle(x + 12 + k * 13 + d.in(-5, 5), top - 4 - k * 7 + d.in(-4, 4), 7 + k * 3.6, 246, ` opacity="${f(0.75 - k * 0.07)}"`)
    art += `<g filter="url(#b)">${smoke}</g>` + poly([[x, top], [x + 17, top], [x + 22, 330], [x - 5, 330]], v) + poly([[x, top], [x + 5, top], [x + 4, 330], [x - 5, 330]], v + 62) + rect(x - 2, top + 8, 21, 5, 40)
  }
  const teeth = 5
  for (const [y, v, w, off] of [[262, 104, 96, -30], [316, 40, 128, -70]])
    for (let i = 0; i < teeth; i++) {
      const x = off + i * w
      art += poly([[x, y + 56], [x, y], [x + w, y + 56]], v) + poly([[x, y], [x + w, y + 56], [x + w, y + 50], [x, y - 7]], v + 78) + rect(x - 1, y + 54, w + 2, 200, v * 0.82)
      for (let k = 0; k < 4; k++) art += rect(x + 10 + k * (w / 4.6), y + 68, w / 8, 22, d.r() < 0.45 ? 214 : v * 0.5)
    }
  art += rect(0, 392, 400, 108, 18)
  return { defs: down('s', [0, 108], [0.6, 224], [1, 236]) + noise('c', '.006 .02', 5, d.r() * 900, 1, 2.8, -1.35) + blur('b', 4), art }
}

// ---- postcards, 500 by 350: the projects ----

// Things laid on the paper itself with no camera: they leave their white shadows on black.
function tools(d, n) {
  const count = Math.min(9, 4 + n)
  const kinds = [
    () => `<rect x="-9" y="-104" width="18" height="208" rx="1.5"/><g stroke="#161616" stroke-width="1.6">${Array.from({ length: 19 }, (_, i) => `<path d="M9 ${-96 + i * 10.6}h${i % 5 ? -5 : -10}"/>`).join('')}</g>`,
    () => '<path d="M-5 104V-70L0 -96L5 -70V104Z"/><path d="M-1.4 -86L0 -96L1.4 -86Z" fill="#161616"/><path d="M-1.8 -70V96M1.8 -70V96" stroke="#9a9a9a" stroke-width="1"/>',
    () => '<path d="M-4 -98L52 88M4 -98L-52 88" stroke="#f0f0f0" stroke-width="7" stroke-linecap="round"/><circle cy="-98" r="11"/><path d="M-31 20Q0 34 31 20" stroke="#f0f0f0" stroke-width="4" fill="none"/><circle cy="-98" r="3.6" fill="#161616"/>',
    () => '<path d="M-70 60V-70L70 60Z"/><path d="M-42 34V-8L4 34Z" fill="#1c1c1c"/>',
    () => '<g fill="none" stroke="#efefef" stroke-width="7"><circle cx="-18" cy="74" r="19"/><circle cx="24" cy="70" r="19"/></g><path d="M-10 56L18 -96L10 -100L-2 -40ZM14 54L-16 -92L-8 -98L4 -40Z"/><circle cy="-8" r="3.4" fill="#161616"/>',
    () => '<path d="M-6 100Q-10 20 -5 -28H5Q10 20 6 100Z"/><rect x="-8" y="-46" width="16" height="20" fill="#a8a8a8"/><path d="M-8 -46Q-14 -74 0 -104Q14 -74 8 -46Z" fill="#d9d9d9"/>',
    () => '<rect x="-4.5" y="-30" width="9" height="124" rx="4"/><path d="M-4 -30H4L3 -92H-3Z" fill="#bdbdbd"/><path d="M-15 -90H15V-104H-15Z"/>',
    () => '<circle r="26"/><circle r="10" fill="#161616"/>',
    () => '<circle cy="-40" r="20"/><circle cy="-44" r="8" fill="#161616"/><path d="M-5 -24H5V62H16V52H22V74H5V84H-5Z"/>',
  ]
  const start = Math.floor(d.r() * kinds.length)
  let art = rect(0, 0, 500, 350, 20) + rect(0, 0, 500, 350, 'url(#v)')
  for (let i = 0; i < count; i++) {
    const x = 34 + ((i + 0.5) * 440) / count + d.in(-8, 8)
    const y = 122 + d.in(-14, 14)
    const s = Math.min(1.08, 6.6 / count)
    const at = `translate(${f(x)} ${f(y)}) rotate(${f(d.in(-16, 16))}) scale(${s.toFixed(2)})`
    const shape = kinds[(start + i) % kinds.length]()
    art += `<g transform="${at}" fill="#8b8b8b" filter="url(#b)" opacity=".8">${shape}</g><g transform="${at}" fill="#f3f3f3">${shape}</g>`
  }
  return { defs: round('v', 'cx=".45" cy=".3" r=".8"', [0, 74, 0.8], [1, 12, 0.6]) + blur('b', 6), art }
}

function leaves(d, n) {
  const count = Math.min(7, 2 + n)
  let art = rect(0, 0, 500, 350, 20) + rect(0, 0, 500, 350, 'url(#v)')
  for (let i = 0; i < count; i++) {
    const x = 50 + ((i + 0.5) * 400) / count
    const y = 250 - d.in(0, 18)
    const pairs = 9 + Math.floor(d.in(0, 6))
    const len = d.in(150, 210)
    const wide = d.in(26, 58)
    const long = d.r() < 0.5
    let leaf = ''
    let veins = `M0 24L0 ${f(-len)}`
    for (let k = 0; k < pairs; k++) {
      const u = k / pairs
      const y0 = -len * (0.1 + 0.88 * u)
      const l = wide * Math.sin(Math.PI * (0.14 + 0.82 * (1 - u)) * 0.98) * (long ? 1.2 : 1) + 5
      for (const s of [-1, 1]) {
        const tip = [s * l, y0 - l * 0.55]
        const fat = long ? 5 : 11
        leaf += `<path d="M0 ${f(y0)}Q${f(s * l * 0.4)} ${f(y0 - fat - l * 0.1)} ${f(tip[0])} ${f(tip[1])}Q${f(s * l * 0.62)} ${f(y0 + fat * 0.5 - l * 0.1)} 0 ${f(y0)}Z"/>`
        veins += `M0 ${f(y0)}L${f(tip[0] * 0.86)} ${f(y0 - l * 0.46)}`
      }
    }
    const at = `translate(${f(x)} ${f(y)}) rotate(${f(d.in(-24, 24))})`
    art += `<g transform="${at}"><g fill="#6f6f6f" filter="url(#b)" opacity=".75"><g id="l${i}">${leaf}</g></g><use href="#l${i}" fill="${grey(d.in(196, 240))}" fill-opacity=".9"/><path d="${veins}" stroke="#fff" stroke-width="1.8" fill="none"/><path d="${veins}" stroke="#777" stroke-width=".5" fill="none"/></g>`
  }
  return { defs: round('v', 'cx=".5" cy=".3" r=".8"', [0, 82, 0.75], [1, 10, 0.6]) + blur('b', 5), art }
}

function solids(d, n) {
  const y = 226
  const kinds = [
    (x, s) => circle(x, y - s, s, 'url(#o)'),
    (x, s) => poly([[x - s * 0.95, y - s * 1.55], [x + s * 0.2, y - s * 1.75], [x + s * 0.2, y + 8], [x - s * 0.95, y]], 'url(#a)') + poly([[x + s * 0.2, y - s * 1.75], [x + s, y - s * 1.5], [x + s, y - 6], [x + s * 0.2, y + 8]], 44) + poly([[x - s * 0.95, y - s * 1.55], [x - s * 0.1, y - s * 1.7], [x + s, y - s * 1.5], [x + s * 0.2, y - s * 1.75 + 6]], 238),
    (x, s) => `<path d="M${f(x)} ${f(y - s * 2.4)}L${f(x + s * 0.9)} ${f(y - 4)}A${f(s * 0.9)} ${f(s * 0.2)} 0 0 1 ${f(x - s * 0.9)} ${f(y - 4)}Z" fill="url(#h)"/>`,
    (x, s) => `<path d="M${f(x - s * 0.6)} ${f(y - s * 1.9)}V${f(y - 3)}A${f(s * 0.6)} ${f(s * 0.16)} 0 0 0 ${f(x + s * 0.6)} ${f(y - 3)}V${f(y - s * 1.9)}Z" fill="url(#h)"/><ellipse cx="${f(x)}" cy="${f(y - s * 1.9)}" rx="${f(s * 0.6)}" ry="${f(s * 0.16)}" fill="#dedede"/>`,
  ]
  const count = Math.min(5, 2 + n)
  const start = Math.floor(d.r() * 4)
  let shades = ''
  let art = ''
  for (let i = 0; i < count; i++) {
    const x = 66 + ((i + 0.5) * 380) / count + d.in(-8, 8)
    const s = (150 / count + 14) * d.in(0.8, 1.08)
    shades += poly([[x - s * 0.7, y + 2], [x + s * 0.8, y - 2], [x + s * 3, y + 32], [x + s * 1.2, y + 34]], 16)
    art += kinds[(start + i) % 4](x, s)
  }
  return {
    defs: across('w', [0, 206], [0.5, 128], [1, 62]) + across('t', [0, 224], [0.5, 140], [1, 60]) + round('o', 'cx=".32" cy=".3" r=".78"', [0, 255], [0.35, 200], [0.72, 74], [0.92, 26], [1, 52]) + across('a', [0, 214], [1, 160]) + across('h', [0, 190], [0.24, 250], [0.62, 96], [0.9, 24], [1, 48]) + blur('b', 5),
    art: rect(0, 0, 500, 200, 'url(#w)') + rect(0, 196, 500, 160, 'url(#t)') + `<g filter="url(#b)" opacity=".85">${shades}</g>` + art,
  }
}

function folds(d, n) {
  const count = Math.min(13, 6 + n)
  let art = rect(0, 0, 500, 350, 40)
  const a = d.in(0, 6)
  for (let i = 0; i < count; i++) {
    const x = -60 + (i * 640) / count
    const w = 640 / count + 30
    const edge = (x0, phase) => {
      const pts = []
      for (let y = 0; y <= 350; y += 25) pts.push([x0 + 34 * Math.sin(y / 88 + a + phase) + (y - 175) * 0.16, y])
      return pts
    }
    art += poly([...edge(x, i * 0.2), ...edge(x + w, i * 0.2 + 0.2).reverse()], 'url(#a)')
  }
  return { defs: across('a', [0, 18], [0.16, 70], [0.55, 226], [0.72, 250], [1, 120]), art }
}

function stones(d, n) {
  const count = Math.min(6, 3 + Math.floor(n / 2))
  const x = d.in(180, 320)
  let y = 236
  let art = rect(0, 0, 500, 350, 'url(#s)') + `<g filter="url(#b)">${circle(d.in(40, 160), 90, 60, 226)}${circle(d.in(340, 460), 130, 74, 118)}</g>` + rect(0, 232, 500, 118, 'url(#g)') + `<ellipse cx="${f(x + 34)}" cy="240" rx="110" ry="9" fill="#0c0c0c" filter="url(#c)"/>`
  for (let i = 0; i < count; i++) {
    const k = 1 - i / (count + 1.4)
    const rx = 74 * k * d.in(0.88, 1.08)
    const ry = (104 / count) * (0.72 + 0.4 * k)
    y -= ry
    const cx = x + d.in(-9, 9)
    art += `<ellipse cx="${f(cx)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#o)" transform="rotate(${f(d.in(-5, 5))} ${f(cx)} ${f(y)})"/><ellipse cx="${f(cx)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#808080" filter="url(#n)" opacity=".35"/>`
    y -= ry * 0.9
  }
  return {
    defs: down('s', [0, 186], [0.7, 152], [1, 100]) + down('g', [0, 92], [0.4, 40], [1, 14]) + round('o', 'cx=".34" cy=".2" r=".9"', [0, 244], [0.4, 156], [0.8, 48], [1, 24]) + blur('b', 24) + blur('c', 5) + `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 0 0 0 -1.4"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    art,
  }
}

function table(d, n) {
  // a laid table from straight above, in low sun
  const boards = 7
  let art = ''
  for (let i = 0; i < boards; i++) art += rect(0, i * 50, 500, 49, d.in(120, 158)) + rect(0, i * 50 + 48, 500, 2.6, 46)
  art += rect(0, 0, 500, 350, 40, ' filter="url(#n)" opacity=".6"')
  const count = Math.min(5, 2 + Math.floor(n / 2))
  const spots = []
  for (let i = 0; i < count; i++) spots.push([64 + ((i + 0.5) * 390) / count, 118 + d.in(-34, 34), (i % 2 ? 0.62 : 1) * Math.min(66, 190 / count + 14)])
  for (const [x, y, r] of spots) art += `<ellipse cx="${f(x + r * 0.5)}" cy="${f(y + r * 0.42)}" rx="${f(r * 1.16)}" ry="${f(r)}" fill="#141414" opacity=".72" filter="url(#b)"/>`
  spots.forEach(([x, y, r], i) => {
    art += circle(x, y, r, 'url(#p)') + circle(x, y, r * 0.72, 'url(#q)')
    if (i % 2) art += circle(x, y, r * 0.62, 26) + `<path d="M${f(x - r * 0.4)} ${f(y - r * 0.3)}A${f(r * 0.5)} ${f(r * 0.5)} 0 0 1 ${f(x + r * 0.1)} ${f(y - r * 0.5)}" stroke="#a9a9a9" stroke-width="3" fill="none"/><path d="M${f(x + r * 0.9)} ${f(y - r * 0.24)}q${f(r * 0.62)} ${f(r * 0.24)} 0 ${f(r * 0.5)}" stroke="#dadada" stroke-width="${f(r * 0.17)}" fill="none"/>`
    else {
      const a = d.in(-0.5, 0.5)
      art += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a * 40)})"><path d="M-3 ${f(r * 0.6)}V-6Q-13 -22 0 -${f(r * 0.56)}Q13 -22 3 -6V${f(r * 0.6)}Z" fill="#f6f6f6" stroke="#5a5a5a" stroke-width="1"/></g>`
    }
  })
  return { defs: round('p', 'cx=".35" cy=".3" r=".8"', [0, 255], [0.7, 214], [1, 150]) + round('q', 'cx=".62" cy=".66" r=".8"', [0, 246], [0.6, 222], [1, 150]) + noise('n', '.004 .22', 3, d.r() * 900, 0, 2.6, -1.2) + blur('b', 5), art }
}

function dunes(d, n) {
  const count = Math.min(16, 8 + n)
  let art = rect(0, 0, 500, 350, 'url(#s)')
  const a = d.in(0, 6)
  const crest = (y, k) => {
    const pts = []
    for (let x = -10; x <= 510; x += 20) pts.push([x, y + (8 + 26 * k) * Math.sin(x / 150 + a + k * 2.4) + 7 * k * Math.sin(x / 46 + a * 2 + k * 5)])
    return pts
  }
  for (let i = 0; i < count; i++) {
    const k = i / count
    const y = 74 + 280 * k * k + 26 * k
    const v = 224 - k * 120
    const h = 10 + 46 * k
    art += poly([...crest(y, k), [510, 360], [-10, 360]], v) + poly([...crest(y, k), ...crest(y + h * 0.55, k + 0.02).reverse()], 74 - k * 40, ' opacity=".88"') + poly([...crest(y - 1.4, k), ...crest(y + 0.6 + k, k).reverse()], 252)
  }
  return { defs: down('s', [0, 70], [0.24, 150]), art }
}

function hardware(d, n) {
  const count = Math.min(16, 6 + n * 2)
  let art = rect(0, 0, 500, 350, 18) + rect(0, 0, 500, 350, 'url(#v)')
  for (let i = 0; i < count; i++) {
    const cols = Math.ceil(count / 2)
    const x = 40 + (((i % cols) + 0.5 + (i >= cols ? 0.3 : 0)) * 420) / cols + d.in(-10, 10)
    const y = (i < cols ? 72 : 172) + d.in(-16, 16)
    const r = d.in(17, 36)
    const kind = Math.floor(d.r() * 4)
    let shape
    if (kind === 0) {
      const teeth = 10 + Math.floor(r / 4)
      const pts = []
      for (let k = 0; k < teeth * 4; k++) {
        const q = (k / (teeth * 4)) * Math.PI * 2
        const rr = k % 4 < 2 ? r : r * 0.82
        pts.push([Math.cos(q) * rr, Math.sin(q) * rr])
      }
      shape = poly(pts, 240) + circle(0, 0, r * 0.52, 26) + circle(0, 0, r * 0.3, 224) + circle(0, 0, r * 0.12, 22)
    } else if (kind === 1) shape = poly(Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3) * r * 0.8, Math.sin((k * Math.PI) / 3) * r * 0.8]), 236) + circle(0, 0, r * 0.4, 20)
    else if (kind === 2) shape = circle(0, 0, r * 0.8, 232) + circle(0, 0, r * 0.4, 24)
    else {
      shape = `<path d="M-6 -${f(r * 1.3)}H6V-${f(r)}H3V${f(r)}L0 ${f(r * 1.4)}L-3 ${f(r)}V-${f(r)}H-6Z" fill="#efefef"/>`
      for (let k = -r * 0.5; k < r; k += 5) shape += line(-5, k, 5, k + 2.4, 236, 1.8)
    }
    const at = `translate(${f(x)} ${f(y)}) rotate(${f(d.in(0, 180))})`
    art += `<g transform="${at}">${circle(0, 0, r, 130, ' filter="url(#b)" opacity=".5"')}${shape}</g>`
  }
  return { defs: round('v', 'cx=".55" cy=".3" r=".8"', [0, 70, 0.8], [1, 10, 0.6]) + blur('b', 6), art }
}

function books(d, n) {
  let art = rect(0, 0, 500, 350, 30)
  for (let x = 16; x < 470; ) {
    const w = d.in(18, 44)
    const h = d.in(190, 268)
    const v = d.in(60, 220)
    const top = 296 - h
    art += rect(x, top, w, h, v) + rect(x, top, w * 0.22, h, 255, ' opacity=".28"') + rect(x + w * 0.76, top, w * 0.24, h, 0, ' opacity=".42"')
    if (d.r() < 0.7) art += rect(x, top + 24, w, 4, v > 130 ? 50 : 226) + rect(x, top + h - 40, w, 4, v > 130 ? 50 : 226)
    x += w + 1.5
  }
  return { defs: '', art: art + rect(0, 296, 500, 54, 96) + rect(0, 296, 500, 5, 196) + rect(0, 0, 500, 40, 0, ' opacity=".4"') }
}

// The ground the name is burned out of: a night sky left open so long that the stars drew arcs,
// one ring of them for every year since the first date in the résumé.
function night(d, n, w, h) {
  let art = rect(0, 0, w, h, 'url(#s)')
  const px = w * d.in(0.6, 0.76)
  const py = h * 0.2
  const rings = Math.min(46, 14 + n)
  let trails = ''
  for (let i = 0; i < rings; i++) {
    const r = 14 + (i * Math.max(w, h) * 1.02) / rings
    for (let k = 0; k < 2 + i / 9; k++) {
      const a = d.in(0, Math.PI * 2)
      const b = a + d.in(0.5, 1.2)
      trails += `<path d="M${f(px + Math.cos(a) * r)} ${f(py + Math.sin(a) * r)}A${f(r)} ${f(r)} 0 0 1 ${f(px + Math.cos(b) * r)} ${f(py + Math.sin(b) * r)}" stroke="${grey(d.in(84, 172))}" stroke-width="${f(d.in(0.7, 2))}"/>`
    }
  }
  art += `<g fill="none" stroke-linecap="round">${trails}</g>`
  let ridge = `M0 ${h}V${f(h * 0.9)}`
  for (let x = 0; x <= w; x += 9) ridge += `L${x} ${f(h * 0.89 - 11 * Math.sin(x / 60) - d.in(0, 11))}`
  return { defs: down('s', [0, 26], [0.7, 44], [1, 96]), art: `${art}<path d="${ridge}L${w} ${f(h * 0.9)}V${h}Z" fill="#0a0a0a"/>` }
}

const TALL = { skyline, road, pier, stairs, ridges, arches, tree, bridge, pane, roofs }
const WIDE = { tools, stones, leaves, solids, dunes, hardware, table, folds }
export const JOB_PICTURES = Object.keys(TALL)
export const PROJECT_PICTURES = Object.keys(WIDE)

export function picture(kind, seed, amount = 3) {
  const d = dice(hash(`${kind} ${seed}`))
  const n = Math.max(0, Math.round(amount))
  const wide = kind in WIDE || kind === 'books' || kind === 'night-wide'
  const [w, h] = wide ? [500, 350] : [400, 500]
  const { defs, art } = kind.startsWith('night') ? night(d, n, w, h) : kind === 'books' ? books(d, n) : (TALL[kind] || WIDE[kind])(d, n)
  // enlarger falloff, the burned-in foot where the title goes, and grain
  const foot = kind.startsWith('night') || kind === 'books' ? '' : rect(0, h * 0.5, w, h * 0.5, 'url(#zf)')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}` +
    down('zf', [0, 14, 0], [0.42, 14, 0.82], [0.7, 14, 0.94], [1, 14, 0.97]) + round('zv', 'cx=".5" cy=".45" r=".78"', [0.55, 0, 0], [1, 0, 0.42]) +
    `<filter id="zn" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="2" seed="${hash(seed) % 90}"/><feColorMatrix values="1.6 0 0 0 -.3 1.6 0 0 0 -.3 1.6 0 0 0 -.3 0 0 0 0 1"/></filter></defs>` +
    `${art}${rect(0, 0, w, h, 'url(#zv)')}${foot}<g style="mix-blend-mode:soft-light" opacity=".5">${rect(0, 0, w, h, 128, ' filter="url(#zn)"')}</g></svg>`
  return `data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E').replace(/\n/g, '')}`
}
