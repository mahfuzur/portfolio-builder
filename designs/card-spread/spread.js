// Where the cards lie. Lengths are in units: one unit is --u in card-spread.module.css, and
// the numbers here and there describe the same three tables.
//
//   wide   an arc of 150 degrees above the person's card
//   tall   the same arc, closer in, over a larger centre card (a tablet held upright)
//   phone  a flat arc of 90 degrees along the bottom, cards overlapping like a hand of them
export const TABLES = {
  wide: { w: 150, h: 240, r: 400, arc: 150, step: 22 },
  tall: { w: 132, h: 211, r: 296, arc: 140, step: 21 },
  phone: { w: 84, h: 134, r: 249, arc: 90, step: 20 },
}

// Place i of n, counted from the end the script starts at. The middle of the arc is the origin.
export function spot(mode, i, n, rtl) {
  const { r, arc, step } = TABLES[mode]
  const by = n > 1 ? Math.min(step, arc / (n - 1)) : 0
  const deg = (i - (n - 1) / 2) * by * (rtl ? -1 : 1)
  const a = (deg * Math.PI) / 180
  return { deg, x: r * Math.sin(a), y: -r * Math.cos(a) }
}

export const shuffled = (keys) => {
  const out = [...keys]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// The deck in dealing order. The Messenger is always the last card in it.
export const cutDeck = (keys, mix) => {
  const last = keys.filter((k) => k === 'messenger')
  const rest = keys.filter((k) => k !== 'messenger')
  return [...(mix ? shuffled(rest) : rest), ...last]
}

// Takes a card (the top one, or a named one) to the next place in the arc. When that place
// is taken, its card, the oldest on the table, goes to the bottom of the deck.
export function put(state, key = state.deck[0]) {
  if (!key || !state.deck.includes(key)) return state
  const places = [...state.places]
  const old = places[state.next]
  places[state.next] = key
  const deck = state.deck.filter((k) => k !== key)
  if (old) deck.push(old)
  return { deck, places, next: (state.next + 1) % places.length, last: key }
}
