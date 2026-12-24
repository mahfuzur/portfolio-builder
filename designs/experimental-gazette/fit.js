// Sizes the display type for the window at hand: how the name breaks and how large it is cut,
// how long each sideways headline runs, and what the index words measure. Browser only.

const SIZES = {
  desktop: { margin: 100, gap: 84, rich: [1000, 860, 760], richMax: 212, brief: [520, 400, 600, 460], briefMax: 164, ring: [34, 26, 40, 30] },
  tablet: { margin: 84, gap: 62, rich: [900, 780, 700], richMax: 180, brief: [470, 380, 540, 420], briefMax: 142, ring: [30, 24, 34, 27] },
  phone: { margin: 46, gap: 40, rich: [600, 540, 500], richMax: 96, brief: [330, 270, 380, 300], briefMax: 78, ring: [17, 14, 19, 15] },
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const LEAD = 1.0 // line height of the name, in ems

let pen
function ruler(family) {
  pen = pen || document.createElement('canvas').getContext('2d')
  return (text) => {
    // other scripts are set in the heaviest cut they have, see the stylesheet
    const heavy = /[^\u0000-\u024f\u1e00-\u20ff]/.test(text) ? '900 ' : ''
    pen.font = `${heavy}100px ${family}`
    return pen.measureText(text.toUpperCase()).width / 100
  }
}

// Splits the name into n lines, in order, so that the widest is as narrow as it can be.
function breakInto(tokens, n, em) {
  const line = (a, b) => tokens.slice(a, b).join('').trim()
  let best = null
  const walk = (from, left, lines) => {
    if (left === 1) {
      const all = [...lines, line(from)]
      const widest = Math.max(...all.map(em))
      if (!best || widest < best.widest) best = { lines: all, widest }
      return
    }
    for (let i = from + 1; i <= tokens.length - left + 1; i++) walk(i, left - 1, [...lines, line(from, i)])
  }
  walk(0, n, [])
  return best
}

export function fit(copy, vw, vh, family) {
  const tier = vw < 600 ? 'phone' : vw < 1000 ? 'tablet' : 'desktop'
  const k = tier === 'phone' ? clamp(vw / 390, 0.82, 1.3) : tier === 'tablet' ? clamp(vw / 820, 0.8, 1.15) : clamp(vw / 1280, 0.84, 1.45)
  const z = SIZES[tier]
  const em = ruler(family)
  const margin = z.margin * k
  const gap = z.gap * k

  // The name. More lines let it be cut larger; the cut that puts most ink on the first screen wins.
  const room = tier === 'phone' ? vw * 2 - margin * 2 : vw * 1.7
  const tall = vh * (tier === 'desktop' ? 0.66 : 0.54)
  // it may break at a space or after a hyphen; a very long string of parts is grouped first
  let tokens = copy.name.match(/[^\s-]+-?\s*/g) || [copy.name]
  while (tokens.length > 8) tokens = tokens.reduce((all, t, i) => (i % 2 ? [...all.slice(0, -1), all[all.length - 1] + t] : [...all, t]), [])
  let name = null
  for (let n = 1; n <= Math.min(tokens.length, 5); n++) {
    const cut = breakInto(tokens, n, em)
    const size = Math.min(tall / (n * LEAD), room / cut.widest)
    const score = size * n * (1 - 0.06 * n)
    if (!name || score > name.score) name = { score, size, lines: cut.lines }
  }
  // Later lines step to the right until the frame crops them, part of the way through a letter.
  const widths = name.lines.map((t) => em(t) * name.size)
  const lines = name.lines.map((text, i) => {
    const crop = Math.max(vw * 1.065 - margin - widths[i], widths[i] > vw ? vw * 0.07 : 0)
    const x = i % 2 && tier !== 'phone' ? clamp(crop, 0, room - widths[i]) : i % 2 ? Math.max(0, Math.min(vw * 0.16, room - widths[i])) : 0
    return { text, x }
  })
  const width = Math.max(...lines.map((l, i) => l.x + widths[i]))

  // Sideways headlines: the newest and fullest reports climb highest.
  const heads = {}
  copy.jobs.forEach((j, i) => {
    const rich = j.rich || copy.jobs.length < 3
    const run = rich ? z.rich[Math.min(i, z.rich.length - 1)] : z.brief[i % z.brief.length]
    const widest = Math.max(...j.lines.map(em))
    heads[j.id] = Math.min((run * k) / widest, (rich ? z.richMax : z.briefMax) * k)
  })

  // The index words, in the order they run round the edge.
  const ring = copy.skills
    .flatMap((g) => [{ text: g.name, group: true }, ...g.keywords.map((text) => ({ text }))])
    .map((w, i) => {
      const size = (w.group ? (tier === 'phone' ? 11 : 15) : z.ring[i % z.ring.length]) * k
      return { ...w, size, w: w.group ? w.text.length * size * 0.62 + 12 * k : em(w.text) * size }
    })

  return { tier, k, vw, vh, margin, gap, name: { size: name.size, lines, width }, heads, ring }
}
