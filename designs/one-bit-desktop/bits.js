// Pictures made of black and white points and nothing else.
// A Bits is a small sheet of points: 0 is see-through, 1 is black, 2 is white.

// The order in which an 8x8 patch fills up as a tone gets darker (an ordered dither).
const BAYER = (() => {
  let m = [[0]]
  while (m.length < 8) {
    const n = m.length
    m = Array.from({ length: n * 2 }, (_, y) =>
      Array.from({ length: n * 2 }, (_, x) => 4 * m[y % n][x % n] + (y < n ? (x < n ? 0 : 2) : x < n ? 3 : 1))
    )
  }
  return m
})()

// Is this point white when the tone here is `light` (0 black to 1 white)?
export const isWhite = (light, x, y) => light > (BAYER[y & 7][x & 7] + 0.5) / 64

export class Bits {
  constructor(w, h, fill = 0) {
    this.w = w
    this.h = h
    this.d = new Uint8Array(w * h).fill(fill)
  }
  set(x, y, v = 1) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v
    return this
  }
  get(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0
  }
  fill(x, y, w, h, v = 1) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, v)
    return this
  }
  // a box with a one-point outline
  box(x, y, w, h, inside = 2) {
    this.fill(x, y, w, h, 1)
    return this.fill(x + 1, y + 1, w - 2, h - 2, inside)
  }
  tone(x, y, w, h, light) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, isWhite(light, i, j) ? 2 : 1)
    return this
  }
  line(x0, y0, x1, y1, v = 1) {
    const dx = Math.abs(x1 - x0)
    const dy = -Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    let err = dx + dy
    for (;;) {
      this.set(x0, y0, v)
      if (x0 === x1 && y0 === y1) return this
      const e = 2 * err
      if (e >= dy) {
        err += dy
        x0 += sx
      }
      if (e <= dx) {
        err += dx
        y0 += sy
      }
    }
  }
  disc(cx, cy, r, v = 1) {
    for (let j = Math.floor(cy - r); j <= cy + r; j++)
      for (let i = Math.floor(cx - r); i <= cx + r; i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) this.set(i, j, v)
    return this
  }
  // lays another sheet on this one; its see-through points stay see-through
  put(bits, x, y) {
    for (let j = 0; j < bits.h; j++) for (let i = 0; i < bits.w; i++) if (bits.get(i, j)) this.set(x + i, y + j, bits.get(i, j))
    return this
  }
  // rows of text: "#" is black, "o" is white, anything else is left alone
  rows(x, y, rows) {
    rows.forEach((row, j) => [...row].forEach((c, i) => (c === '#' || c === 'o') && this.set(x + i, y + j, c === '#' ? 1 : 2)))
    return this
  }
  // one SVG path per colour, a flat bar for every run of points
  path(v) {
    let out = ''
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.d[y * this.w + x] !== v) continue
        let n = 1
        while (x + n < this.w && this.d[y * this.w + x + n] === v) n++
        out += `M${x} ${y}h${n}v1h-${n}z`
        x += n
      }
    return out
  }
  // a one-bit BMP as a data address, in the two colours given as [r, g, b]
  url(black, white) {
    const stride = Math.ceil(this.w / 32) * 4
    const size = 62 + stride * this.h
    const b = new Uint8Array(size)
    const v = new DataView(b.buffer)
    b[0] = 66
    b[1] = 77
    v.setUint32(2, size, true)
    v.setUint32(10, 62, true)
    v.setUint32(14, 40, true)
    v.setInt32(18, this.w, true)
    v.setInt32(22, this.h, true)
    v.setUint16(26, 1, true)
    v.setUint16(28, 1, true)
    v.setUint32(34, stride * this.h, true)
    v.setUint32(46, 2, true)
    b.set([black[2], black[1], black[0], 0, white[2], white[1], white[0], 0], 54)
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) if (this.d[y * this.w + x] === 2) b[62 + (this.h - 1 - y) * stride + (x >> 3)] |= 128 >> (x & 7)
    let s = ''
    for (let i = 0; i < size; i++) s += String.fromCharCode(b[i])
    return `data:image/bmp;base64,${btoa(s)}`
  }
}

// "#f5f5ee" or "#fff" -> [r, g, b]
export function rgb(hex) {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
