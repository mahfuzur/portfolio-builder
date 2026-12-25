// Where the labels of a plate stand and what each one points at. Units are the figure's own: 900 to its height.
import { ENDS } from './drawing/nerves'
import { POSTS, assignOrgans, organ } from './drawing/vessels'

// parts of the figure to label, top to bottom, six to a side
const MUSCLES = {
  r: [['deltoid-r', 101, 206], ['biceps-r', 106, 284], ['forearm-r', 153, 372], ['vastus-r', 78, 522], ['tailor-r', 27, 584], ['shin-r', 49, 708]],
  l: [['trapezius-l', -56, 160], ['pectoral-l', -48, 222], ['oblique-l', -54, 346], ['thigh-l', -58, 492], ['knee-l', -45, 634], ['calf-l', -23, 712]],
}
// best first, sides by turns
const BONES = [['ribs', 70, 268], ['femur-l', -67, 508], ['skull', 36, 52], ['humerus-l', -99, 244], ['tibia-r', 45, 706], ['pelvis-l', -66, 404], ['radius-r', 151, 390], ['clavicle-l', -56, 170], ['patella-r', 46, 612], ['tibia-l', -45, 706], ['foot-r', 46, 846], ['foot-l', -46, 846]]

const TOP = 26
const END = 890

const cut = (t, n) => (t.length <= n ? t : t.slice(0, n - 1).replace(/[\s,]+\S{0,12}$/, '') + '…')
const lines = (t, n) => (t ? Math.ceil(t.length / n) : 0)

// What a label says: three lines of 22 letters for the name, fewer on a crowded side. The caption has the rest.
function wording({ item, notes }, tight) {
  const drawn = notes === 'skills' ? (item.all || item.skills).map((k) => k.name).join(', ') : notes === 'next' && item.next ? `then ${item.next.name}` : ''
  const long = tight ? 34 : 56
  const when = item.when || ''
  const role = item.role ? cut(item.role, Math.max(12, long - when.length)) : ''
  return {
    name: cut(item.name, tight ? 40 : 62),
    sub: item.kind === 'line' ? cut(item.link, 60) : item.role === undefined ? cut(item.sub, long) : [role, when].filter(Boolean).join(', '),
    drawn: cut(drawn, long),
  }
}
// room for a label in units: the most it takes on a small desktop window or in the narrower margins of a tablet
const tall = ({ name, sub, drawn }, wide, small, unit) => (lines(name, wide) * 20 + (lines(sub, small) + lines(drawn, small)) * 17 + 10) / unit
const height = (l) => Math.max(tall(l, 21, 28, 0.63), tall(l, 15, 19, 0.82))

// Pushes labels on one side apart until none overlap, keeping them as near their targets as they can be.
function spread(list) {
  if (!list.length) return
  list.sort((a, b) => a.y - b.y)
  let need
  for (const tight of [false, true]) {
    for (const l of list) l.label = wording(l, tight)
    need = list.map((l) => height(l.label))
    if (need.reduce((a, b) => a + b, 0) <= END - TOP) break
  }
  const all = need.reduce((a, b) => a + b, 0)
  if (all > END - TOP) need = need.map((n) => (n * (END - TOP)) / all)
  list.forEach((l, i) => (l.top = Math.max(i ? list[i - 1].top + need[i - 1] : TOP, l.y - 14)))
  for (let i = list.length - 1, low = END; i >= 0; i--) {
    list[i].top = Math.min(list[i].top, low - need[i])
    low = list[i].top
  }
}

// `page` is the items of one plate; returns a mark for each, in the same order
export function place(leaf, page, rtl, notes = '') {
  const [first, second] = rtl ? ['r', 'l'] : ['l', 'r']
  let marks
  if (leaf === 'muscle') {
    const rows = Math.ceil(page.length / 2)
    marks = page.map((item, i) => {
      const side = i % 2 ? second : first
      const [part, x, y] = MUSCLES[side][Math.min(5, Math.floor(((Math.floor(i / 2) + 0.5) / rows) * 6))]
      return { item, part, x, y, side }
    })
  } else if (leaf === 'vessel') {
    const jobs = page.filter((x) => x.kind === 'job')
    const taps = new Map(jobs.map((j, i) => [j, POSTS[i].tap]))
    const works = page.filter((x) => x.kind !== 'job')
    const given = assignOrgans(works.map((w) => taps.get(w.home)))
    const count = { l: 0, r: 0 }
    marks = page.map((item) => {
      const post = POSTS[jobs.indexOf(item)]
      if (!post) return { item }
      const side = post.side ? 'l' : post.at[0] > 0 ? 'r' : 'l'
      count[side]++
      return { item, part: post.part, x: post.at[0], y: post.at[1], side }
    })
    for (const m of marks) {
      if (m.part) continue
      const i = given[works.indexOf(m.item)]
      const { key, at } = organ(i)
      const near = at[0] > 0 ? 'r' : 'l'
      const far = near === 'r' ? 'l' : 'r'
      m.side = count[near] >= 6 || count[near] > count[far] + 1 ? far : near
      count[m.side]++
      Object.assign(m, { part: key, organ: i, tap: taps.get(m.item.home) || null, x: at[0], y: at[1] })
    }
  } else {
    const spots = leaf === 'bone' ? BONES : ENDS.map((e) => [e.part, ...e.at])
    marks = page.map((item, i) => {
      const [part, x, y] = spots[i]
      return { item, part, x, y, side: x > 0 ? 'r' : 'l' }
    })
  }
  for (const m of marks) m.notes = notes
  for (const side of ['l', 'r']) spread(marks.filter((m) => m.side === side))
  return marks
}
