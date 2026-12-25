// Eight small drawings, each made on the squares of the page: 24 squares wide, 10 high.
// They say what sort of thing an experiment was, never what was measured in it.
import { hash, pad } from './pen'

const pencil = { kind: 'pencil' }
const fine = { kind: 'fine', rest: false }

const DRAW = {
  // a curve on two bare axes
  curve: (p) =>
    p
      .line(2, 2, 23, 2, pencil)
      .arrow(2, 9.6, 2, 0.6)
      .arrow(1.4, 9, 23, 9)
      .line(5, 8.8, 5, 9.3, fine).line(8, 8.8, 8, 9.3, fine).line(11, 8.8, 11, 9.3, fine).line(14, 8.8, 14, 9.3, fine).line(17, 8.8, 17, 9.3, fine).line(20, 8.8, 20, 9.3, fine)
      .line(1.7, 7, 2.2, 7, fine).line(1.7, 5, 2.2, 5, fine).line(1.7, 3, 2.2, 3, fine)
      .curve([[2, 8.7], [4, 8.5], [6, 7.9], [8, 6.7], [10, 5], [12, 3.7], [14.5, 2.9], [18, 2.45], [22, 2.25]])
      .line(9, 6, 9, 9, pencil)
      .line(2, 5.9, 9, 5.9, pencil),

  // boxes that hand something on, and one line back
  flow: (p) =>
    p
      .line(0, 3.5, 24, 3.5, pencil)
      .box(1, 2, 5, 3)
      .arrow(6.2, 3.5, 8.8, 3.5)
      .box(9, 1, 6, 5)
      .hatch(9, 1, 6, 5, 0.75)
      .arrow(15.2, 3.5, 17.8, 3.5)
      .box(18, 2, 5, 3)
      .path([[20.5, 5.2], [20.5, 8.5], [3.5, 8.5], [3.5, 5.4]], { rest: false })
      .head(3.5, 8, 3.5, 5.2),

  // a beaker, a measuring cylinder and a rod
  vessel: (p) =>
    p
      .line(0, 9, 24, 9)
      .curve([[3.2, 1.2], [4, 1.6], [4.05, 3], [4, 6], [4.1, 8.4], [4.6, 8.9], [8, 9], [11.4, 8.9], [11.9, 8.4], [12, 6], [12, 3], [12, 1.4]])
      .arc(8, 1.4, 4, 0.35, -170, 190)
      .arc(8, 4.6, 3.9, 0.35, 0, 360)
      .hatch(4.3, 5, 7.4, 3.7, 0.7)
      .line(13.6, 0.1, 6.6, 8.2)
      .path([[16.4, 0.8], [16.4, 8.5]], { rest: false })
      .path([[19, 0.8], [19, 8.5]], { rest: false })
      .arc(17.7, 0.8, 1.3, 0.25)
      .arc(17.7, 3.6, 1.3, 0.25)
      .path([[15.6, 9], [16.2, 8.4], [19.2, 8.4], [19.8, 9]])
      .line(17.8, 2, 18.9, 2, fine).line(18.2, 2.8, 18.9, 2.8, fine).line(17.8, 4.6, 18.9, 4.6, fine).line(18.2, 5.4, 18.9, 5.4, fine).line(17.8, 6.2, 18.9, 6.2, fine).line(18.2, 7, 18.9, 7, fine),

  // rooms and a yard from above
  plan: (p) =>
    p
      .line(0, 1, 24, 1, pencil)
      .line(14, 0, 14, 10, pencil)
      .path([[4.5, 9], [1, 9], [1, 1], [23, 1], [23, 9], [7, 9]])
      .path([[4.5, 8.6], [1.4, 8.6], [1.4, 1.4], [22.6, 1.4], [22.6, 8.6], [7, 8.6]], { kind: 'fine' })
      .path([[14, 1.4], [14, 4]])
      .path([[14, 6.5], [14, 8.6]])
      .path([[14, 5], [18, 5]], fine)
      .path([[20.4, 5], [22.6, 5]], fine)
      .line(4.5, 9, 4.5, 6.5, fine)
      .arc(4.5, 9, 2.5, 2.5, -90, 0, fine)
      .arc(14, 4, 2.5, 2.5, 90, 180, fine)
      .arc(5, 4, 1.3, 1.3).arc(5, 4, 0.2, 0.2)
      .arc(9.2, 3.4, 1, 1).arc(9.2, 3.4, 0.2, 0.2)
      .arc(10.8, 6.6, 1.1, 1.1).arc(10.8, 6.6, 0.2, 0.2)
      .hatch(18.4, 5.6, 3.8, 2.6, 0.6),

  // a cut through the ground, with a deck standing on posts over water
  section: (p) =>
    p
      .line(0, 4, 24, 4, pencil)
      .curve([[0, 3.6], [2.5, 3.7], [4.6, 4.4], [6.6, 6.3], [9.5, 7.4], [13, 7.7], [16, 7.2], [18.4, 5.6], [20.4, 4.3], [24, 3.7]])
      .path([[3, 2.6], [21, 2.6]])
      .path([[3, 3], [21, 3]], { kind: 'fine' })
      .path([[7, 3], [7, 8.9]]).path([[10.5, 3], [10.5, 9.6]]).path([[14, 3], [14, 9.6]]).path([[17.5, 3], [17.5, 8.9]])
      .path([[3.4, 2.6], [3.4, 1.2], [20.6, 1.2], [20.6, 2.6]], { kind: 'fine' })
      .curve([[6, 5.3], [7.4, 5.15], [9, 5.35], [11, 5.15], [13, 5.35], [15.4, 5.15], [18.4, 5.3]], { kind: 'fine' })
      .line(8.2, 5.9, 9.6, 5.9, fine).line(11.6, 6, 13.2, 6, fine).line(15, 5.9, 16.2, 5.9, fine)
      .hatch(0.4, 4.6, 3, 3, 0.65)
      .hatch(20.8, 5, 3, 3, 0.65)
      .line(11.4, 8.4, 10.9, 9.1, fine).line(12.6, 8.5, 12, 9.3, fine).line(9, 8.2, 8.5, 9, fine).line(15.6, 8.2, 15, 9, fine),

  // courses laid in a bond, some of them tried in another way
  bond: (p) => {
    p.line(1, 0, 1, 10, pencil).line(23, 0, 23, 10, pencil)
    for (let y = 1; y <= 9; y += 2) p.line(1, y, 23, y, y === 1 || y === 9 ? {} : { rest: false })
    p.line(1, 1, 1, 9).line(23, 1, 23, 9)
    for (let row = 0; row < 4; row++) for (let x = row % 2 ? 3 : 5; x < 23; x += 4) p.line(x, 1 + row * 2, x, 3 + row * 2, { kind: 'fine' })
    return p.hatch(5, 1, 4, 2, 0.5).hatch(11, 3, 4, 2, 0.5).hatch(17, 5, 4, 2, 0.5).hatch(3, 7, 2, 2, 0.5)
  },

  // two wheels, a belt and what it lifts
  belt: (p) =>
    p
      .line(6, 0, 6, 10, pencil).line(17, 0, 17, 10, pencil)
      .arc(6, 5.5, 3.5, 3.5).arc(6, 5.5, 0.35, 0.35)
      .arc(17, 3.4, 1.8, 1.8).arc(17, 3.4, 0.3, 0.3)
      .line(5.4, 2, 17, 1.6, { rest: false })
      .line(6.6, 8.95, 17.3, 5.2, { rest: false })
      .line(6, 5.1, 6, 2.6, fine).line(6.3, 5.7, 8.5, 6.9, fine).line(5.7, 5.7, 3.5, 6.9, fine)
      .line(18.8, 3.4, 18.8, 6.6, { rest: false })
      .path([[17.8, 6.6], [19.8, 6.6], [20.3, 9], [17.3, 9], [17.8, 6.6]])
      .hatch(17.9, 7, 2, 1.8, 0.5)
      .arc(6, 5.5, 4.3, 4.3, 200, 250, fine).head(3.6, 1.8, 4.6, 1.4, fine),

  // light through a lens
  lens: (p) =>
    p
      .line(0, 5, 24, 5, pencil)
      .curve([[11, 1], [12.1, 3], [12.4, 5], [12.1, 7], [11, 9]])
      .curve([[11, 1], [9.9, 3], [9.6, 5], [9.9, 7], [11, 9]])
      .arrow(3, 5, 3, 2)
      .path([[3, 2], [11, 2], [22.6, 9.25]], { rest: false })
      .path([[3, 2], [22.6, 7.6]], { rest: false })
      .line(3, 2, 11, 6.75, { rest: false })
      .line(11, 6.75, 22.6, 6.75, { rest: false })
      .line(17, 4.7, 17, 5.3, fine).line(5, 4.7, 5, 5.3, fine)
      .arrow(20, 5, 20, 6.9),
}
export const KINDS = Object.keys(DRAW)

// Which drawing suits which words, counted over the project's own text.
const WORDS = [
  ['section', /\b(harbou?r|marsh|tid(e|al)|river|coast\w*|bridge|boardwalk|pier|dock|landing|ferry|water\w*|flood\w*|pond|tunnel|soil|ground|quarry|steps)\b/i],
  ['bond', /\b(bricks?|brickworks|pav(e|ed|ing)|tiles?|tiling|textiles?|fabric|weav\w+|print\w*|pattern\w*|walls?|masonry|library|components?|design system)\b/i],
  ['plan', /\b(yards?|schoolyards?|garden\w*|parks?|houses?|homes?|buildings?|rooms?|offices?|shops?|streets?|orchard|city|campus|exhibition|floor|space)\b/i],
  ['lens', /\b(photo\w*|film\w*|light\w*|cameras?|video\w*|optic\w*|vision|images?|lens|glass\w*)\b/i],
  ['belt', /\b(machine\w*|engines?|motors?|robot\w*|mechani\w*|hardware|tools?|vehicles?|bikes?|transport|tram|train|depot|factory|automat\w*)\b/i],
  ['curve', /\b(data|research|stud(y|ies)|model\w*|measur\w*|analy\w*|forecast\w*|statistic\w*|growth|financ\w*|econom\w*|survey\w*|health)\b/i],
  ['flow', /\b(app|apps|platform|software|system\w*|service\w*|process\w*|pipeline\w*|payment\w*|website|web|api|tool|booking|order\w*|network\w*|workflow\w*)\b/i],
  ['vessel', /\b(food|bread|bak\w+|cook\w*|kitchen|chem\w*|medic\w*|brew\w*|recipe\w*|lab|laborator\w*|material\w*|dye\w*|clay|paint\w*)\b/i],
]

// One kind for each project. A name in the settings wins, then the words, and no two pages running show the
// same drawing while there is another to show.
export function pickSketches(projects, chosen) {
  const used = []
  const texts = projects.map((p) => [p.name, p.description, ...p.keywords, ...p.highlights].join(' '))
  const hits = (w, text) => (text.match(new RegExp(w.source, 'gi')) || []).length
  // a kind that suits many of the projects is worth less to each of them
  const wanted = Object.fromEntries(WORDS.map(([k, w]) => [k, texts.filter((t) => w.test(t)).length]))
  return projects.map((p, i) => {
    const want = chosen && typeof chosen === 'object' ? chosen[p.name] : ''
    if (want === 'none') return null
    const recent = used.slice(-(KINDS.length - 1))
    const fits = WORDS.filter(([, w]) => w.test(texts[i]))
      .map(([k, w]) => [k, (w.test(p.name) ? 2 : 0) + Math.min(3, hits(w, texts[i])) - wanted[k]])
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k)
    const kind = KINDS.includes(want) ? want : fits.find((k) => !recent.includes(k)) || KINDS.find((k) => !recent.includes(k))
    used.push(kind)
    return { kind, seed: hash(p.name + kind) }
  })
}

export const draw = ({ kind, seed }) => DRAW[kind](pad(seed)).strokes

// The owner's page: up to three funnels feeding one flask, and a jar for what comes out. 24 by 14 squares.
export function apparatus(funnels) {
  const p = pad(129)
  const at = funnels >= 3 ? [4, 12, 20] : funnels === 2 ? [6, 18] : [12]
  p.line(0, 13, 24, 13, { by: 0.04 })
  p.line(12, 0, 12, 14, pencil)
  // the flask
  p.curve([[11.4, 6.6], [11.35, 7.8], [10.5, 8.5], [9.7, 9.7], [9.9, 11.2], [11, 12.1], [12, 12.25], [13, 12.1], [14.1, 11.2], [14.3, 9.7], [13.5, 8.5], [12.65, 7.8], [12.6, 6.6]])
  p.arc(12, 6.6, 0.75, 0.16)
  p.curve([[9.8, 10.2], [10.8, 10.05], [12, 10.25], [13.2, 10.05], [14.2, 10.2]], { rest: false })
  p.line(10.1, 10.8, 13.9, 10.8, fine).line(10.2, 11.3, 13.8, 11.3, fine).line(10.8, 11.8, 13.2, 11.8, fine)
  p.arc(11.3, 9.4, 0.18, 0.18, 0, 360, fine).arc(12.6, 9.1, 0.14, 0.14, 0, 360, fine)
  // the tripod under it
  p.line(9.6, 12.3, 14.4, 12.3, { rest: false }).line(10, 12.3, 9.5, 13).line(14, 12.3, 14.5, 13)
  // funnels and their tubes
  for (const x of at) {
    p.path([[x - 1.6, 2.2], [x - 0.3, 4], [x - 0.3, 4.8]], { rest: false }).path([[x + 1.6, 2.2], [x + 0.3, 4], [x + 0.3, 4.8]], { rest: false })
    p.arc(x, 2.2, 1.6, 0.26)
    p.line(x - 1.1, 2.9, x + 1.1, 2.9, fine).line(x - 0.75, 3.35, x + 0.75, 3.35, fine)
    if (x === 12) p.line(12, 4.8, 12, 7.4)
    else {
      const s = x < 12 ? -1 : 1
      p.curve([[x, 4.8], [x, 5.2], [x - s * 0.5, 5.6], [x - s * 1.2, 5.65], [12 + s * 1.6, 5.7], [12 + s * 0.6, 5.85], [12 + s * 0.3, 6.4], [12 + s * 0.3, 7.4]])
    }
  }
  // the arm to the jar
  p.curve([[13.2, 8.1], [14.6, 7.5], [16.4, 7.3], [18, 7.5], [18.8, 8.2], [19, 9.4]])
  p.arc(19, 10.1, 0.1, 0.16, 0, 360, fine)
  p.path([[17, 9.2], [17, 13]], { rest: false }).path([[21, 9.2], [21, 13]], { rest: false }).arc(19, 9.2, 2, 0.24)
  p.arc(19, 11.2, 1.95, 0.2).line(17.4, 11.8, 20.6, 11.8, fine).line(17.5, 12.4, 20.5, 12.4, fine)
  return { strokes: p.strokes, at }
}
