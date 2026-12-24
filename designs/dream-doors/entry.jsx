import { More } from './parts'
import { cut, lines } from './fit'

// One job or one project under its door or window: how many of its points fit in
// the column, decided from the text alone. What is left goes on a slip.
//
// box: { w, h } in units, with the sizes the stylesheet uses there:
//   head: the title, meta: the italic line, body: the text
function measure(title, metas, box) {
  let h = lines(title, (box.w / box.head) * 0.94) * box.head * 1.08
  for (const m of metas) if (m) h += lines(m, (box.w / box.meta) * 0.94) * box.meta * 1.3
  const left = box.h - h
  const need = (list) => list.reduce((a, p) => a + lines(p, (box.w / box.body) * 0.93) * box.body * 1.42 + box.body * 0.4, 0)
  return { left, need }
}
export function plan(title, metas, points, boxes) {
  const ms = boxes.map((b) => ({ b, ...measure(title, metas, b) }))
  const fits = (list, spare) => ms.every(({ b, left, need }) => need(list) + (spare ? b.body * 2.8 : 0) <= left)
  if (fits(points, false)) return { shown: points, rest: 0 }
  let n = points.length - 1
  while (n > 0 && !fits(points.slice(0, n), true)) n--
  if (n) return { shown: points.slice(0, n), rest: points.length - n }
  const { shown } = cut([points[0]], ms.map(({ b, left }) => ({ w: b.w * 0.93, h: Math.max(b.body * 3, left - b.body * 3), min: b.body })))
  return { shown, rest: points.length }
}

// Room a title and its shown points take, for stacking them on a phone.
export function used(title, metas, points, box) {
  const { shown, rest } = plan(title, metas, points, [box])
  const { left, need } = measure(title, metas, box)
  return Math.round(box.h - left + need(shown) + (rest ? box.body * 2.8 : 0))
}

// On a tablet two of them stand side by side. What is shown is already decided,
// so here the type gives way: the largest size at which every one of them fits.
const typed = (b, body) => ({ ...b, body, head: body * 1.5, meta: body * 1.15 })
const depth = ({ title, metas, shown, rest }, box) => {
  const { left, need } = measure(title, metas, box)
  return box.h - left + need(shown) + (rest ? box.body * 2.8 : 0)
}
export function snug(items, box, max, min) {
  let body = max
  while (body > min && items.some((d) => depth(d, typed(box, body)) > box.h)) body = Math.round((body - 0.05) * 100) / 100
  return { body, depth: Math.round(Math.max(...items.map((d) => depth(d, typed(box, body))))) }
}

export function Points({ shown, rest, all }) {
  return (
    <>
      {shown.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {rest > 0 && (
        <More label={shown.length && all[0] === shown[0] ? `${rest} more` : 'Read it all'}>
          {all.map((p, i) => (
            <p key={i} dir="auto">
              {p}
            </p>
          ))}
        </More>
      )}
    </>
  )
}
