// When each letter of a file is typed. `rows` are its visible lines; at(ms) says how many letters are there by then.
// A file takes about a second whatever its length. The first one is typed by hand: an empty page, the name at a
// human pace, a pause, the sentence, and then the rest at once.
const SECOND = 900

export function makeSchedule(rows, byHand) {
  const total = rows.reduce((n, r) => n + r.length + 1, 0) - 1
  if (!byHand) {
    const time = Math.min(SECOND, 250 + total * 3)
    return { total, at: (ms) => Math.floor((ms / time) * total) }
  }
  const times = []
  let t = 800
  // the same uneven rhythm every time: no two strokes take quite as long
  const stroke = (i) => 0.65 + 0.7 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)
  const type = (text, pace) => {
    for (let i = 0; i < text.length; i++) times.push((t += pace * stroke(i) * (text[i] === ' ' ? 1.5 : 1)))
  }
  const name = rows[0]
  type(name, Math.min(95, 2200 / name.length))
  t += 650
  times.push(t)
  const sentence = rows[1] || ''
  if (sentence) type(sentence, Math.min(34, 1700 / sentence.length))
  t += 300
  const rest = total - times.length
  for (let i = 0; i < rest; i++) times.push((t += 700 / rest))
  let n = 0
  return {
    total,
    at(ms) {
      while (n < times.length && times[n] <= ms) n++
      return n
    },
  }
}
