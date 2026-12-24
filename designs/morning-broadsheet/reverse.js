// The reverse of the sheet, seen faintly through the paper: the résumé's own words, set in six columns and mirrored.
// Drawn once in the browser as an SVG picture, so screen readers and page search never meet it.
const escape = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export function reversePage(text, color) {
  const words = text.replace(/[\u0000-\u001f]/g, ' ').split(/\s+/).filter(Boolean)
  if (words.length < 12) return ''
  const W = 1280
  const H = 1180
  const col = W / 6
  const width = col - 24
  let at = 0
  let out = ''
  const line = (room) => {
    let t = ''
    for (let guard = 0; guard < 40; guard++) {
      const next = words[at % words.length].slice(0, room)
      if (t && t.length + next.length + 1 > room) break
      t += (t ? ' ' : '') + next
      at++
    }
    return t
  }
  for (let c = 0; c < 6; c++) {
    const x = c * col + 12
    let y = 26
    let n = c * 7
    while (y < H - 12) {
      if (n % 23 === 5 && y < H - 80) {
        // a headline on the other side
        for (let k = 0; k < 2; k++) {
          y += 24
          out += `<text x="${x}" y="${y}" font-size="25" font-weight="900" textLength="${width}" lengthAdjust="spacingAndGlyphs">${escape(line(14))}</text>`
        }
        y += 20
      } else {
        const t = line(31)
        out += `<text x="${x}" y="${y}" font-size="14" textLength="${n % 9 === 8 ? Math.round(width * 0.6) : width}" lengthAdjust="spacingAndGlyphs">${escape(t)}</text>`
        y += 18
      }
      n++
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><filter id="b"><feGaussianBlur stdDeviation=".7"/></filter><g transform="matrix(-1 0 0 1 ${W} 0)" fill="${color}" font-family="Georgia,'Times New Roman',serif" filter="url(#b)">${out}</g></svg>`
}
