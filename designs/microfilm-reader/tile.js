// Paints a frame's HTML on to a small canvas: its ruled lines, drawings and every word where the browser
// put it. The moving film is made of these pictures; the sharp page on the glass is always the HTML.

export const hole = (w, h) => (w < 520 || h < 340 ? { pitch: 25, w: 10, h: 7, top: 6 } : { pitch: 34, w: 14, h: 9, top: 8 })

const clear = (c) => !c || c === 'transparent' || /,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c)
const boxOf = (r, base, k) => ({ x: (r.left - base.left) * k, y: (r.top - base.top) * k, w: r.width * k, h: r.height * k })

export function sprockets(ctx, w, h, colour) {
  const o = hole(w, h)
  ctx.fillStyle = colour
  for (let x = (o.pitch - o.w) / 2; x < w; x += o.pitch)
    for (const y of [o.top, h - o.top - o.h]) {
      ctx.beginPath()
      ctx.roundRect(x, y, o.w, o.h, 2)
      ctx.fill()
    }
}

function paintBox(ctx, el, cs, r, tilt) {
  ctx.save()
  if (tilt) {
    const w = el.offsetWidth
    const h = el.offsetHeight
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2)
    ctx.rotate((tilt * Math.PI) / 180)
    r = { x: -w / 2, y: -h / 2, w, h }
  }
  if (!clear(cs.backgroundColor)) {
    ctx.fillStyle = cs.backgroundColor
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.w, r.h, parseFloat(cs.borderTopLeftRadius) || 0)
    ctx.fill()
  }
  const side = (name, x, y, w, h) => {
    const t = parseFloat(cs[`border${name}Width`])
    if (!t || cs[`border${name}Style`] === 'none' || clear(cs[`border${name}Color`])) return
    ctx.fillStyle = cs[`border${name}Color`]
    ctx.fillRect(name === 'Right' ? x - t : x, name === 'Bottom' ? y - t : y, w || t, h || t)
  }
  side('Top', r.x, r.y, r.w, 0)
  side('Bottom', r.x, r.y + r.h, r.w, 0)
  side('Left', r.x, r.y, 0, r.h)
  side('Right', r.x + r.w, r.y, 0, r.h)
  if (el.dataset.ruled !== undefined) {
    const step = parseFloat(cs.backgroundSize.split(' ')[1]) || 0
    ctx.fillStyle = cs.outlineColor
    if (step > 4) for (let y = r.y + step; y <= r.y + r.h; y += step) ctx.fillRect(r.x, y - 1, r.w, 1)
  }
  ctx.restore()
}

function paintSvg(ctx, svg, r) {
  const v = svg.viewBox.baseVal
  if (!v || !v.width) return
  for (const p of svg.querySelectorAll('path')) {
    const cs = getComputedStyle(p)
    const at = new DOMMatrix([r.w / v.width, 0, 0, r.h / v.height, r.x, r.y])
    const path = new Path2D()
    path.addPath(new Path2D(p.getAttribute('d')), at)
    if (cs.fill !== 'none') {
      ctx.fillStyle = cs.fill
      ctx.fill(path)
    }
    if (cs.stroke !== 'none') {
      ctx.strokeStyle = cs.stroke
      ctx.lineWidth = parseFloat(cs.strokeWidth) || 1
      ctx.stroke(path)
    }
  }
}

export function paintTile(frame, w, h, colours) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return null
  const base = frame.getBoundingClientRect()
  const k = base.width ? w / base.width : 1
  ctx.fillStyle = colours.film
  ctx.fillRect(0, 0, w, h)
  sprockets(ctx, w, h, colours.hole)

  let head = null
  const range = document.createRange()
  const page = frame.querySelector('[data-page]')
  const edge = page && boxOf(page.getBoundingClientRect(), base, k)

  const walk = (el, tilt) => {
    const cs = getComputedStyle(el)
    if (cs.display === 'none') return
    const r = boxOf(el.getBoundingClientRect(), base, k)
    if (el.tagName === 'svg') return paintSvg(ctx, el, r)
    const turned = Number(el.dataset.tilt) || tilt
    if (cs.position === 'absolute' && r.w <= 1) return
    paintBox(ctx, el, cs, r, turned)
    if (el.dataset.head !== undefined && !head) head = r
    let set = false
    for (const node of el.childNodes) {
      if (node.nodeType === 1) walk(node, turned)
      if (node.nodeType !== 3) continue
      for (const m of node.data.matchAll(/\S+/g)) {
        range.setStart(node, m.index)
        range.setEnd(node, m.index + m[0].length)
        const rects = [...range.getClientRects()].filter((x) => x.width > 0.5)
        if (!rects.length) continue
        if (!set || el.childElementCount) {
          ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`
          ctx.fillStyle = cs.color
          ctx.direction = cs.direction
          if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing
          ctx.textAlign = 'center'
          ctx.textBaseline = 'alphabetic'
          set = true
        }
        const word = cs.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0]
        // a word broken over several lines gets a fair part of its letters on each
        const total = rects.reduce((n, x) => n + x.width, 0)
        const letters = [...word]
        let from = 0
        rects.forEach((rect, i) => {
          const n = i === rects.length - 1 ? letters.length : from + Math.round((letters.length * rect.width) / total)
          const text = letters.slice(from, n).join('')
          from = n
          const b = boxOf(rect, base, k)
          const size = ctx.measureText(text)
          const up = size.fontBoundingBoxAscent || b.h * 0.76
          const down = size.fontBoundingBoxDescent || b.h * 0.24
          ctx.save()
          ctx.translate(b.x + b.w / 2, b.y + b.h / 2)
          if (turned) ctx.rotate((turned * Math.PI) / 180)
          ctx.fillText(text, 0, (up - down) / 2)
          ctx.restore()
        })
      }
    }
  }
  for (const child of frame.children) {
    ctx.save()
    if (child === page && edge) {
      ctx.beginPath()
      ctx.rect(edge.x, edge.y, edge.w, edge.h)
      ctx.clip()
    }
    walk(child, 0)
    ctx.restore()
  }
  return { canvas, head, page: edge || { x: 0, y: 0, w, h } }
}
