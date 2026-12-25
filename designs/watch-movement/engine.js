// The movement as one machine: from how far the page has been wound, the angle of every part.
import { COUNT, TURN, meshed, meshedInside } from './geometry'

const BEATS = 16 // of the balance for each stretch of scroll: two for every tooth of the escape wheel
const WINDING = 74 // degrees the ratchet wheel is wound for each stretch
const SWING = 150 // degrees the balance swings to each side when fully going

const mod = (a, b) => ((a % b) + b) % b
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
// stands, then moves on all at once
const tick = (x, hold) => Math.floor(x) + clamp((mod(x, 1) - hold) / (1 - hold), 0, 1)
// held by the click for a while, over the top, then dropped into the next notch
const detent = (u) => (u < 0.5 ? 2 ** 1.6 * u ** 2.6 : 1 - 2 ** 1.6 * (1 - u) ** 2.6)

// The turn that puts each stop under the pointer. Turning on past the last place keeps the same way round.
export const turns = (sites, dir) => sites.map((k) => k * TURN * dir)

// v: how far wound, in stretches. at: which stop each complication is. pick: turns asked for on the cards, in degrees.
export function pose(lay, sites, at, v, pick) {
  const { dir, site } = lay
  const p = lay.at
  const all = turns(sites, dir)
  const i = clamp(Math.floor(v + 1e-6), 0, all.length - 1)
  const u = clamp(v - i, 0, 1)
  const carrier = i + 1 < all.length ? all[i] + (all[i + 1] - all[i]) * detent(u) : all[i]

  // the going train, driven back from the escape wheel, which lets one half tooth by at every beat
  const going = (x) => {
    const escape = dir * tick(x * BEATS, 0.55) * (180 / COUNT.escape)
    const third = meshed(p.escape, escape, COUNT.escapePinion, p.third, COUNT.third)
    const sun = meshed(p.third, third, COUNT.thirdPinion, p.sun, COUNT.sun)
    const relay = meshed(p.sun, sun, COUNT.sun, p.relay, COUNT.relayPinion)
    const idler = meshed(p.sun, sun, COUNT.sun, p.idler, COUNT.idler)
    return { escape, third, sun, relay, idler, under: meshed(p.relay, relay, COUNT.relay, p.chrono, COUNT.under) }
  }
  const g = going(v)
  // a job chosen on the card turns the calendar by whole teeth, so the train stays in mesh behind it
  const idler = g.idler + pick.idler
  const calendar = meshed(p.idler, idler, COUNT.idler, p.calendar, COUNT.calendar)
  const ringOf = (cal) => meshedInside(p.calendar, cal, COUNT.calendar, COUNT.ring)
  const plainRing = (x) => ringOf(meshed(p.idler, going(x).idler, COUNT.idler, p.calendar, COUNT.calendar))

  // the winding side: scroll turns the crown, the crown turns the ratchet wheel
  const ratchet = site(4) + pick.course + dir * WINDING * (v - at.education)
  const transfer = meshed(p.ratchet, ratchet, COUNT.ratchet, p.transfer, COUNT.transfer)
  const winder = meshed(p.transfer, transfer, COUNT.transfer, p.winder, COUNT.winder)

  const swing = Math.sin(Math.PI * v * BEATS) * Math.min(1, Math.max(0, v) * 7)
  // the column wheel goes round one column for every section passed or project chosen
  const steps = v + pick.steps
  const column = dir * tick(steps, 0.42) * 60
  const lift = Math.sin(Math.PI * clamp((mod(steps, 1) - 0.42) / 0.58, 0, 1))
  return {
    carrier,
    escape: g.escape,
    third: g.third,
    sun: g.sun,
    barrel: meshed(p.sun, g.sun, COUNT.sun, p.barrel, COUNT.barrel),
    slow: meshed(p.sun, g.sun, COUNT.sun, p.slow, COUNT.slow),
    idler,
    calendar,
    ring: ringOf(calendar),
    // the engraving on the ring creeps with it, and is square under the pointer when its section is
    dial: site(1) + plainRing(v) - plainRing(at.experience),
    relay: g.relay,
    under: g.under,
    chrono: site(2) + pick.project + g.under - going(at.projects).under,
    column,
    lever: -7 * dir * lift,
    ratchet,
    transfer,
    winder,
    crown: mod(winder * dir, 24),
    click: 5 * dir * mod(-ratchet * dir * (COUNT.ratchet / 360), 1),
    pallet: 6 * clamp(Math.sin(Math.PI * v * BEATS) * 5, -1, 1),
    balance: SWING * swing,
  }
}

// How many degrees the idler must turn for the calendar ring to turn by about `deg`, in whole teeth of the ring.
export const idlerFor = (deg) => -Math.round((deg * COUNT.ring) / 360) * (360 / COUNT.idler)
