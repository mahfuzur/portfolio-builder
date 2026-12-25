// The board itself: cells of two hinged halves, drawn on a canvas. A cell cannot jump to a letter. It turns through
// the ones before it on its drum, the upper half falling onto the lower, and then it stops.
import { isRtl } from './model'

const FLAP = 28 // ms for one flap
const MOST = 12 // flaps a cell may turn for one change
const ROW = 60 // ms each row waits for the one above
export const CELLS = { time: 4, dest: 24, platform: 2, remark: 14 }
export const CELLS_TWO = { time: 4, dest: 20, platform: 2, remark: 14 }

// scripts that join their letters, or stack marks on them, get one wide flap for each whole word
const JOINED =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Tibetan}\p{Script=Myanmar}\p{Script=Khmer}]/u
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
const upper = (t) => String(t || '').normalize('NFC').toLocaleUpperCase().replace(/\s+/g, ' ').trim()

function letters(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(text), (x) => x.segment)
  return Array.from(text)
}

const BLANK = { key: ' ' }
const LETTER = new Map()
const letter = (ch) => {
  if (ch === ' ') return BLANK
  if (!LETTER.has(ch)) LETTER.set(ch, { key: ch, ch })
  return LETTER.get(ch)
}
const slice = (word, span, i) => ({ key: `${word}/${span}/${i}`, word, span, i })

// The drum: a blank, then every character the résumé uses, letters first.
export function drum(texts) {
  const set = new Set()
  const words = new Set()
  for (const t of texts)
    for (const w of upper(t).split(' ')) {
      if (JOINED.test(w)) words.add(w)
      else for (const ch of letters(w)) set.add(ch)
    }
  const kind = (c) => (/\p{L}/u.test(c) ? 0 : /\p{N}/u.test(c) ? 1 : 2)
  const chars = [' ', ...[...set].sort((a, b) => kind(a) - kind(b) || a.codePointAt(0) - b.codePointAt(0))]
  return { chars, at: new Map(chars.map((c, i) => [c, i])), words: [...words] }
}

// Sets a text into n cells. `end` puts it against the far edge. Returns a face for each cell, left to right.
function set(text, n, { end, rtl, span }) {
  const own = isRtl(text)
  const runs = [] // one for each word, each a list of faces
  let used = 0
  for (const word of upper(text).split(' ').filter(Boolean)) {
    const gap = runs.length ? 1 : 0
    const room = n - used - gap
    if (room < 1) break
    if (JOINED.test(word)) {
      const want = span(word)
      // the first word is drawn smaller when it must; a later one is left for the panel
      if (want > room && runs.length && want > room * 1.4) break
      const w = Math.min(want, room)
      runs.push(Array.from({ length: w }, (_, i) => slice(word, w, i)))
      used += gap + w
      continue
    }
    const all = letters(word)
    // a word that would leave only a letter or three behind is left off
    if (all.length > room && room < 4 && runs.length) break
    const cut = all.slice(0, room)
    runs.push(cut.map(letter))
    used += gap + cut.length
    if (all.length > room) break
  }
  const line = []
  for (const r of own ? runs.reverse() : runs) line.push(...(line.length ? [BLANK] : []), ...r)
  const pad = Array(Math.max(0, n - line.length)).fill(BLANK)
  return end !== Boolean(rtl) ? [...pad, ...line] : [...line, ...pad]
}

export function createBoard(canvas, { colors, texts, rtl, onLand }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const reel = drum(texts)
  let geo = null
  let cells = []
  let sprites = new Map()
  let raf = 0
  let shown = []
  let family = 'sans-serif'

  // ---- where the cells are. The sizes are set in the stylesheet, so that the table on top of the canvas agrees.
  function measure() {
    const box = canvas.parentElement
    const css = getComputedStyle(box)
    const px = (k) => parseFloat(css.getPropertyValue(k)) || 0
    family = css.fontFamily
    const dpr = Math.min(3, window.devicePixelRatio || 1)
    const two = px('--lines') === 2
    const next = {
      dpr,
      two,
      w: box.clientWidth,
      h: box.clientHeight,
      rows: px('--rows'),
      pitch: px('--pitch'),
      cell: px('--cell'),
      seam: px('--seam'), // between the two lines of a row
      gap: px('--gap'),
    }
    const same = geo && Object.keys(next).every((k) => next[k] === geo[k])
    geo = next
    return !same
  }

  const shape = () => (geo.two ? CELLS_TWO : CELLS)
  function fields() {
    const n = shape()
    const lines = geo.two ? [['dest'], ['time', 'platform', 'remark']] : [['time', 'dest', 'platform', 'remark']]
    const out = []
    lines.forEach((names, l) => {
      const count = names.reduce((a, k) => a + n[k], 0)
      const step = (geo.w - geo.gap * (names.length - 1)) / count
      let x = 0
      for (const name of names) {
        out.push({ name, n: n[name], x: rtl ? geo.w - x - n[name] * step : x, step, line: l })
        x += n[name] * step + geo.gap
      }
    })
    return out
  }

  function lay() {
    const { dpr } = geo
    canvas.width = Math.round(geo.w * dpr)
    canvas.height = Math.round(geo.h * dpr)
    sprites = new Map()
    cells = []
    const tall = geo.two ? geo.cell * 2 + geo.seam : geo.cell
    for (let row = 0; row < geo.rows; row++) {
      const top = row * geo.pitch + (geo.pitch - tall) / 2
      for (const f of fields())
        for (let i = 0; i < f.n; i++) {
          const x = Math.round((f.x + i * f.step) * dpr)
          cells.push({
            row,
            field: f.name,
            x,
            y: Math.round((top + f.line * (geo.cell + geo.seam)) * dpr),
            w: Math.round((f.x + (i + 1) * f.step) * dpr) - x,
            face: BLANK,
            tone: 'letters',
            seq: null,
          })
        }
    }
  }

  // ---- drawing a face
  const font = (size) => `600 ${size}px ${family}`
  const height = () => Math.round(geo.cell * geo.dpr)

  function plate(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,0.085)')
    g.addColorStop(0.49, 'rgba(255,255,255,0.03)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.065)')
    g.addColorStop(1, 'rgba(255,255,255,0.015)')
    c.fillStyle = colors.flap
    c.fillRect(0, 0, w, h)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }

  function sprite(face, tone, w) {
    const key = `${face.word ? `${face.word}/${face.span}` : face.key}|${face === BLANK ? '' : tone}|${w}`
    const had = sprites.get(key)
    if (had) return had
    const h = height()
    const n = face.word ? face.span : 1
    const c = document.createElement('canvas')
    c.width = w * n
    c.height = h
    const g = c.getContext('2d')
    const gap = Math.max(1, Math.round(geo.dpr * (w / geo.dpr > 16 ? 1 : 0.5))) // the slit on each side of a flap
    const r = 2 * geo.dpr
    g.beginPath()
    if (g.roundRect) g.roundRect(gap, 0, c.width - gap * 2, h, r)
    else g.rect(gap, 0, c.width - gap * 2, h)
    g.clip()
    plate(g, c.width, h)
    const text = face.word || face.ch
    if (text) {
      const joined = Boolean(face.word)
      const wide = !joined && WIDE.test(text)
      let size = Math.round(joined ? h * 0.6 : wide ? Math.min(h * 0.62, w * 0.86) : Math.min(h * 0.84, w * 1.36))
      g.font = font(size)
      g.fillStyle = colors[tone]
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      const room = c.width - gap * 2 - w * (joined ? 0.24 : 0.1)
      const m = g.measureText(text)
      const squeeze = Math.min(1, room / m.width)
      const box = joined || wide ? m : g.measureText('H')
      const y = h / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
      g.save()
      g.translate(c.width / 2, y)
      // a word keeps its shape when it shrinks; a letter is only narrowed, or lowered to make room for its accent
      const low = Math.min(1, (y - 2.5 * geo.dpr) / m.actualBoundingBoxAscent)
      if (joined) g.scale(squeeze, squeeze)
      else g.scale(Math.max(squeeze, 0.62), low)
      g.fillText(text, 0, 0)
      g.restore()
    }
    // the hairline where the halves meet, and the hinge at each end of it
    const line = Math.max(1, Math.round(geo.dpr))
    g.fillStyle = 'rgba(0,0,0,0.85)'
    g.fillRect(0, Math.round(h / 2 - line / 2), c.width, line)
    g.fillStyle = 'rgba(255,255,255,0.09)'
    g.fillRect(0, Math.round(h / 2 - line / 2) + line, c.width, line)
    const pin = Math.max(1, Math.round(1.5 * geo.dpr))
    g.fillStyle = 'rgba(0,0,0,0.9)'
    g.fillRect(gap, h / 2 - pin, pin, pin * 2)
    g.fillRect(c.width - gap - pin, h / 2 - pin, pin, pin * 2)
    sprites.set(key, c)
    return c
  }

  // part: 0 the upper half, 1 the lower half. `to` and `tall` say where on the cell it lands and how high it is.
  function half(cell, face, tone, part, to, tall) {
    const img = sprite(face, tone, cell.w)
    const h = img.height
    const mid = Math.round(h / 2)
    const sy = part ? mid : 0
    const sh = part ? h - mid : mid
    const sx = face.word ? face.i * cell.w : 0
    ctx.drawImage(img, sx, sy, cell.w, sh, cell.x, cell.y + to, cell.w, tall)
  }

  function draw(cell, next, nextTone, p) {
    const h = height()
    const mid = Math.round(h / 2)
    ctx.clearRect(cell.x, cell.y, cell.w, h)
    if (!next) {
      half(cell, cell.face, cell.tone, 0, 0, mid)
      half(cell, cell.face, cell.tone, 1, mid, h - mid)
      return
    }
    half(cell, next, nextTone, 0, 0, mid)
    half(cell, cell.face, cell.tone, 1, mid, h - mid)
    const lean = Math.cos(p * Math.PI) // 1 upright, 0 edge on, -1 fallen
    if (lean > 0.04) {
      half(cell, cell.face, cell.tone, 0, mid - mid * lean, mid * lean)
      ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - lean)})`
      ctx.fillRect(cell.x, cell.y + mid - mid * lean, cell.w, mid * lean)
    } else if (lean < -0.04) {
      half(cell, next, nextTone, 1, mid, (h - mid) * -lean)
      ctx.fillStyle = `rgba(255,255,255,${0.1 * (1 + lean)})`
      ctx.fillRect(cell.x, cell.y + mid, cell.w, (h - mid) * -lean)
    }
  }

  // ---- turning
  // The faces between the one showing and the one asked for, ending on it.
  function turn(from, to) {
    if (to.word) {
      const others = reel.words.filter((w) => w !== to.word && span(w) <= to.span).slice(0, 5)
      return [BLANK, ...others.map((w) => slice(w, to.span, to.i)), to]
    }
    const n = reel.chars.length
    const a = from.word ? 0 : reel.at.get(from.key) ?? 0
    const b = reel.at.get(to.key) ?? 0
    const steps = Math.min((b - a + n) % n || n, MOST)
    return Array.from({ length: steps }, (_, i) => (i === steps - 1 ? to : letter(reel.chars[(b - steps + 1 + i + n) % n])))
  }

  function frame(now) {
    raf = 0
    let busy = false
    let landed = 0
    for (const c of cells) {
      if (!c.seq) continue
      if (c.go.at === null) c.go.at = now
      const t = now - c.go.at - c.wait
      if (t >= 0) {
        const n = Math.min(c.seq.length, Math.floor(t / FLAP))
        if (n > c.done) {
          landed++
          c.done = n
          c.face = c.seq[n - 1]
          c.tone = c.toTone
        }
        if (n >= c.seq.length) {
          c.seq = null
          draw(c)
          continue
        }
        draw(c, c.seq[n], c.toTone, t / FLAP - n)
      }
      busy = true
    }
    if (landed) onLand?.(landed)
    if (busy) raf = requestAnimationFrame(frame)
  }

  // how many cells a joined word needs
  function span(word) {
    const f = fields().find((x) => x.name === 'dest')
    ctx.font = font(geo.cell * 0.6)
    return Math.max(2, Math.ceil(ctx.measureText(word).width / f.step + 0.4))
  }

  function want(rows) {
    const n = shape()
    const faces = []
    for (let r = 0; r < geo.rows; r++) {
      const row = rows[r]
      const text = {
        time: row?.time,
        dest: row?.dest,
        platform: row?.platform,
        remark: row?.remark,
      }
      const own = {}
      for (const k of Object.keys(n)) own[k] = set(text[k], n[k], { end: k === 'platform', rtl, span })
      for (const f of fields())
        for (let i = 0; i < f.n; i++) {
          const tone = f.name === 'remark' && row?.current ? 'remark' : row?.newest ? 'newest' : 'letters'
          faces.push({ face: own[f.name][i], tone })
        }
    }
    return faces
  }

  function show(rows, { instant } = {}) {
    shown = rows
    if (!geo) return
    const go = { at: null }
    want(rows).forEach(({ face, tone }, i) => {
      const c = cells[i]
      if (instant) {
        Object.assign(c, { face, tone, seq: null })
        return draw(c)
      }
      const target = c.seq ? c.seq[c.seq.length - 1] : c.face
      const targetTone = c.seq ? c.toTone : c.tone
      if (target.key === face.key && (targetTone === tone || face === BLANK)) return
      c.seq = turn(c.face, face)
      c.toTone = face === BLANK ? c.tone : tone
      c.done = 0
      c.go = go
      // two neighbours never start on quite the same instant
      c.wait = c.row * ROW + (face.word ? 0 : (i * 7) % 5) * 5
    })
    if (instant) {
      cancelAnimationFrame(raf)
      raf = 0
    } else if (!raf) raf = requestAnimationFrame(frame)
  }

  // Fits the canvas to its place again. Returns the number of rows, or 0 when nothing changed.
  function fit() {
    if (!canvas.parentElement.clientWidth || !measure()) return 0
    lay()
    show(shown, { instant: true })
    return geo.rows
  }

  return {
    fit,
    show,
    // fonts came in, or the colours changed: draw every letter again
    redraw() {
      sprites = new Map()
      if (geo) show(shown, { instant: true })
    },
    letters: reel.chars.join('') + reel.words.join(' '),
    destroy() {
      cancelAnimationFrame(raf)
      sprites = new Map()
    },
  }
}
