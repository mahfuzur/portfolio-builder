// Sizes the lettering so that it can be read from the furthest view, then measures what CSS has laid out.
// offsetLeft and its kind are used throughout: they do not change with the scale of the board.
import { E, makePlan, turnInner, turnPlan } from './plan.js'

const NAME = {
  wide: { most: 9.2, least: 44, room: 62 },
  tablet: { most: 9, least: 44, room: 58 },
  phone: { most: 8.4, least: 34, room: 42 },
}
// how tall a cluster's title should stand in the furthest view, in screen pixels
const TITLE = { wide: 27, tablet: 26, phone: 19 }

let pen = null
function inkWidth(text, size, weight, family) {
  pen ??= document.createElement('canvas').getContext('2d')
  pen.font = `${weight} 100px ${family}`
  return (pen.measureText(text).width / 100) * size
}

// a rectangle inside `base`, whatever is positioned in between
function inside(el, base) {
  let x = 0
  let y = 0
  for (let n = el; n && n !== base; n = n.offsetParent) {
    // offsets are counted from inside the border of what they are in
    const edge = n.offsetParent && n.offsetParent !== base ? n.offsetParent : null
    x += n.offsetLeft + (edge?.clientLeft || 0)
    y += n.offsetTop + (edge?.clientTop || 0)
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

// The name on two lines at most, as large as its longer line allows.
function fitName(me, h1, kind, rtl) {
  const { most, least, room } = NAME[kind]
  const family = getComputedStyle(h1).fontFamily
  const wide = (t) => inkWidth(t, 1, 800, family) - (rtl ? 0 : 0.034) * t.length // the name is set tighter than the font draws it
  // the browser may break after a space or a hyphen
  const bits = h1.textContent.trim().split(/(?<=[\s-])/)
  let line = wide(bits.join(''))
  for (let i = 1; i < bits.length; i++) line = Math.min(line, Math.max(wide(bits.slice(0, i).join('').trim()), wide(bits.slice(i).join(''))))
  const size = Math.min(most, room / line)
  h1.style.fontSize = `${size.toFixed(3)}em`
  h1.style.width = `${(line * 1.03 + 0.05).toFixed(3)}em`
  // with nothing but a name in the middle there is no paragraph to make room for
  const only = me.childElementCount < 2
  me.style.width = `${Math.max(only ? 0 : least, line * size * 1.04 + 0.6).toFixed(2)}em`
}

// The name of a card as large as the card can hold, for the far view.
function fitHeadline(el, family) {
  const card = el.parentElement
  const w = (card.offsetWidth / E) * 0.86
  const h = card.offsetHeight / E - 0.9
  const wide = (t) => inkWidth(t, 1, 700, family)
  const words = el.textContent.trim().split(/\s+/)
  let size = 3
  for (; size > 1.5; size -= 0.1) {
    let rows = 1
    let line = ''
    let whole = true
    for (const word of words) {
      if (wide(word) * size > w) whole = false
      const next = line ? `${line} ${word}` : word
      if (line && wide(next) * size > w) {
        rows++
        line = word
      } else line = next
    }
    if (whole && rows * size * 1.08 <= h) break
  }
  el.firstElementChild.style.fontSize = `${size.toFixed(2)}em`
}

export function layOut({ world, model, kind, W, H }) {
  const $ = (q, from = world) => [...from.querySelectorAll(q)]
  const me = $('[data-zone="me"]')[0]
  const h1 = $('h1')[0]
  fitName(me, h1, kind, model.rtl)

  const caveat = getComputedStyle(world).getPropertyValue('--ic-caveat') || 'cursive'
  const inkOf = (t, size) => inkWidth(t, size, 600, caveat)
  const onest = getComputedStyle(h1).fontFamily
  const zones = $('[data-zone]').filter((z) => z !== me)
  const rtl = model.rtl

  let plan = null
  let far = kind === 'phone' ? 4.4 : 7
  // the titles change the size of the clusters, and that changes how far out the furthest view is: twice is enough
  for (let round = 0; round < 3; round++) {
    for (const z of zones) {
      const title = z.querySelector('h2')
      const room = Math.max(z.querySelector('[data-items]').offsetWidth / E, 13)
      const fits = room / inkWidth(title.textContent, 1, 800, onest)
      title.style.fontSize = `${Math.max(2.6, Math.min(TITLE[kind] / far, fits, 7)).toFixed(3)}em`
    }
    const seen = { me: { w: me.offsetWidth, h: me.offsetHeight }, clusters: {}, notes: [], sketches: [] }
    for (const z of zones) {
      const w = z.offsetWidth
      const inner = (el) => (rtl ? turnInner(inside(el, z), w) : inside(el, z))
      const id = z.dataset.zone
      seen.clusters[id] = { w, h: z.offsetHeight, title: inner(z.querySelector('h2')), cards: $('[data-card]', z).map((c) => ({ id: c.dataset.card, ...inner(c) })) }
      for (const n of $('[data-notes]', z)) seen.notes.push({ id: n.dataset.notes, home: id, rect: inner(n) })
      for (const k of $('[data-sketch]', z)) seen.sketches.push({ id: k.dataset.sketch, home: id, parts: $('li', k).map(inner), title: inner(k.parentElement.querySelector('h3')) })
    }
    const box = (el) => (rtl ? turnInner(inside(el, me), me.offsetWidth) : inside(el, me))
    for (const n of $('[data-notes]', me)) seen.notes.push({ id: 'me', home: 'me', rect: box(n) })
    plan = makePlan({ seen, model, kind, W, H, inkOf })
    const s = $('[data-sentence]', me)[0] || h1
    const first = box(s)
    plan.sentence = { ...first, x: first.x + plan.zones.me.x, y: first.y + plan.zones.me.y }
    const p = $('[data-paras]', me)[0]
    plan.closer = p ? [{ ...box(p), x: box(p).x + plan.zones.me.x, y: box(p).y + plan.zones.me.y }] : []
    far = plan.far
  }
  for (const el of $('[data-headline]')) fitHeadline(el, onest)
  if (rtl) {
    plan = { ...turnPlan(plan), sentence: turnInner(plan.sentence, 0), closer: plan.closer.map((r) => turnInner(r, 0)) }
  }
  for (const z of [me, ...zones]) {
    const at = plan.zones[z.dataset.zone]
    z.style.left = `${Math.round(at.x)}px`
    z.style.top = `${Math.round(at.y)}px`
  }
  return plan
}

// Everything the view fades, with what has to be in sight for it to step back.
export function layersOf(world, plan) {
  const note = Object.fromEntries(plan.notes.map((n) => [n.id, [n.rect]]))
  return [...world.querySelectorAll('[data-fade]')].map((el) => {
    const kind = el.dataset.fade
    const of = el.dataset.of
    if (kind === 'title') return { el, kind, of, below: of === 'me' ? plan.closer : Object.values(plan.cards).filter((c) => c.home === of) }
    return { el, kind, of, below: note[of] || [] }
  })
}

// Back to a plain page: take off every size the board has set.
export function strip(world) {
  for (const el of world.querySelectorAll('[data-zone], [data-zone] h1, [data-zone] h2')) for (const k of ['left', 'top', 'width', 'fontSize']) el.style[k] = ''
}
