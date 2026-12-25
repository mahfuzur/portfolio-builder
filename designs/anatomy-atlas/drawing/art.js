// Puts the drawings together as SVG. A leaf is clear, so what a bone or a vessel hides on its own leaf has to be
// hidden without a coat of paint: each leaf is one mask, lines in white and bodies in black, and the ink shows through it.
import { bones } from './bones'
import { muscles } from './muscles'
import { nerves } from './nerves'
import { feeder, organ, vessels } from './vessels'

const cut = (f) =>
  `<path d="${f.edge}" fill="#000"${f.rim ? '' : ' stroke="#fff" stroke-width="1.35"'}/>` +
  (f.rim ? `<path d="${f.rim}" fill="none" stroke="#fff" stroke-width="1.2"/>` : '') +
  (f.line ? `<path d="${f.line}" fill="none" stroke="#fff" stroke-width="1.1"/>` : '') +
  `<path d="${f.hatch}" fill="#fff"/>`
const parts = (list) => list.flatMap((p) => p.forms).map(cut).join('')
const mask = (id, body) => `<mask id="aa-m-${id}" maskUnits="userSpaceOnUse" x="-215" y="0" width="430" height="900">${body}</mask>`
const leaf = (id, ink) => `<g id="aa-${id}"><rect x="-215" width="430" height="900" style="fill:var(--${ink})" mask="url(#aa-m-${id})"/></g>`
const FRONT = ['stomach', 'liver', 'bowel']

// `plates` holds, for every vessel plate, the marks that are organs
export function engrave(plates) {
  const all = { bone: bones(), muscle: muscles(), vessel: vessels(), nerve: nerves() }
  let defs = ''
  for (const k of ['bone', 'muscle', 'nerve']) defs += mask(k, parts(all[k])) + leaf(k, k)
  const core = ['aorta', 'heart', 'arch']
  defs += `<g id="aa-limbs">${parts(all.vessel.filter((p) => !core.includes(p.key)))}</g><g id="aa-core">${parts(all.vessel.filter((p) => core.includes(p.key)))}</g>`
  plates.forEach((marks, i) => {
    const drawn = marks.map((m) => organ(m.organ))
    const lines = marks.filter((m) => m.tap).map((m) => feeder(m.tap, m.organ)).join('')
    defs += mask(`vessel-${i}`, `<use href="#aa-limbs"/>${parts(drawn.filter((o) => !FRONT.includes(o.key)))}<use href="#aa-core"/><path d="${lines}" fill="#fff"/>${parts(drawn.filter((o) => FRONT.includes(o.key)))}`) + leaf(`vessel-${i}`, 'vessel')
  })

  // one part on its own, inked in full over the rest
  const single = (key, i) => {
    const forms = i === undefined ? Object.values(all).flat().filter((p) => p.key === key).flatMap((p) => p.forms) : organ(i).forms
    return forms.map((f) => `<path d="${f.rim || f.edge}${f.line || ''}" fill="none" stroke-width="2"/><path d="${f.hatch}" stroke-width=".7"/>`).join('')
  }
  const branch = (m) => (m.tap ? `<path d="${feeder(m.tap, m.organ)}" stroke-width="1"/>` : '')
  return { defs, single, branch }
}
