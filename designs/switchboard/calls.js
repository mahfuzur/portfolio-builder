// Who is plugged in where. Pure: every function takes the state and gives back the next one.
//
// A pair is one cord with a plug at each end. An end is null (the plug is on the shelf) or
// { id, home }: the socket it is meant for, and whether it has arrived.
import { linkOf } from './model'

export const PAIRS = 4

export const quiet = () => ({
  pairs: Array.from({ length: PAIRS }, () => [null, null]),
  active: null, // the pair being talked about
  order: [], // pairs in use, oldest first
})

const alone = (m, id) => ['study', 'line'].includes(m.items[id].kind) // sockets that need no partner
const ids = (st, p) => st.pairs[p].map((e) => e && e.id)
export const usedBy = (st, id) => {
  for (let p = 0; p < st.pairs.length; p++) for (let e = 0; e < 2; e++) if (st.pairs[p][e]?.id === id) return { p, e }
  return null
}

const set = (st, p, ends) => ({ ...st, pairs: st.pairs.map((x, i) => (i === p ? ends : x)) })
const plug = (id) => ({ id, home: false })
const free = (st, p) => ({ ...set(st, p, [null, null]), active: st.active === p ? null : st.active, order: st.order.filter((x) => x !== p) })
const use = (st, p) => ({ ...st, active: p, order: [...st.order.filter((x) => x !== p), p] })

// a call that never found a line goes back to the shelf when the visitor turns to something else
const settle = (m, st, except) => {
  const p = st.active
  if (p === null || p === except) return st
  const [a, b] = ids(st, p)
  return linkOf(m, a, b) ? st : free(st, p)
}
// taking a socket ends whatever call was in it
const take = (st, id, except) => {
  const at = usedBy(st, id)
  return at && at.p !== except ? free(st, at.p) : st
}

// `begin` plugs a fresh pair into one socket, or two
function begin(m, st, ...want) {
  let s = settle(m, st, -1)
  for (const id of want) s = take(s, id, -1)
  // the cords lie from the outside in: take the first that is free, or the one that has hung longest
  let p = s.pairs.findIndex((x) => !x[0] && !x[1])
  if (p < 0) {
    p = s.order[0]
    s = free(s, p)
  }
  const ends = [null, null]
  // the near end goes to the near half, so the cord does not cross itself
  if (want.length === 2) want.forEach((id, i) => (ends[i] = plug(id)))
  else ends[m.items[want[0]].half === 'right' ? 1 : 0] = plug(want[0])
  return use(set(s, p, ends), p)
}

// One socket pressed.
export function press(m, st, id) {
  const at = usedBy(st, id)
  if (st.active !== null) {
    if (at && at.p === st.active) return free(st, at.p) // pressed again: the plug comes out
    const [a, b] = ids(st, st.active)
    const other = a || b
    if (!alone(m, id) && !alone(m, other)) {
      const opposite = (x) => m.items[x].half !== m.items[id].half
      if (!a || !b) {
        const e = a ? 0 : 1
        const ends = [...st.pairs[st.active]]
        // a partner, or anything across the board, takes the second plug; a neighbour takes the first one over
        if (linkOf(m, other, id) || opposite(other)) ends[1 - e] = plug(id)
        else ends[e] = plug(id)
        return use(set(take(st, id, st.active), st.active, ends), st.active)
      }
      if (!linkOf(m, a, b)) {
        const keep = linkOf(m, a, id) ? 0 : linkOf(m, b, id) ? 1 : opposite(a) ? 0 : 1
        const ends = [...st.pairs[st.active]]
        ends[1 - keep] = plug(id)
        return use(set(take(st, id, st.active), st.active, ends), st.active)
      }
    }
  }
  if (at) return use(settle(m, st, at.p), at.p)
  return begin(m, st, id)
}

// Two sockets joined in one go, from a name on the story card.
export function connect(m, st, a, b) {
  if (st.active !== null) {
    const e = ids(st, st.active).indexOf(a)
    if (e >= 0) {
      const ends = [...st.pairs[st.active]]
      ends[1 - e] = plug(b)
      return use(set(take(st, b, st.active), st.active, ends), st.active)
    }
  }
  return begin(m, st, a, b)
}

// A plug let go over a socket, after being carried there.
export function drop(m, st, p, e, id) {
  let s = take(settle(m, st, p), id, p)
  const ends = [...s.pairs[p]]
  ends[e] = plug(id)
  if (ends[1 - e] && (alone(m, id) || alone(m, ends[1 - e].id) || ends[1 - e].id === id)) ends[1 - e] = null
  return use(set(s, p, ends), p)
}

// A plug pulled out by hand. Its partner stays where it is.
export function lift(m, st, p, e) {
  const ends = [...st.pairs[p]]
  ends[e] = null
  return ends[1 - e] ? use(set(settle(m, st, p), p, ends), p) : free(st, p)
}

export const clear = (st) => (st.active === null ? st : free(st, st.active))

export function arrive(st, p, e, id) {
  const end = st.pairs[p][e]
  if (!end || end.id !== id || end.home) return st
  const ends = [...st.pairs[p]]
  ends[e] = { id, home: true }
  return set(st, p, ends)
}

// What the lamps and the card say.
export function reading(m, st) {
  const lit = new Set()
  const blink = new Set()
  st.pairs.forEach((ends) => {
    const [a, b] = ends
    if (a && b) {
      if (a.home && b.home && linkOf(m, a.id, b.id)) lit.add(a.id).add(b.id)
    } else {
      const one = a || b
      if (one?.home && !m.items[one.id].partners.length) lit.add(one.id)
    }
  })
  let call = null
  if (st.active !== null) {
    const both = st.pairs[st.active].filter(Boolean)
    const home = both.every((x) => x.home)
    const [a, b] = both.map((x) => x.id)
    // the skill is always named first
    const flip = b && (m.items[b].kind === 'skill' || (m.items[a].half === 'right' && m.items[b].half === 'left'))
    call = { a: flip ? b : a, b: b && (flip ? a : b), home, link: linkOf(m, a, b), pair: st.active }
    if (home && !call.link) for (const x of [a, b]) if (x) for (const y of m.items[x].partners) if (y !== a && y !== b) blink.add(y)
  }
  return { lit, blink, call }
}
