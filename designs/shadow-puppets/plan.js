// The prompt book: who is in each scene, where they stand, and where they wait. Offsets are in figure units
// from the middle of the paper, so a scene keeps its proportions at every size.
import { CAST, FIGURE, OBJECTS, PLACES } from './shapes'

export const ORDER = ['tree', 'bird', 'figure', 'boat', 'house']
export const VARIANTS = [...Object.keys(FIGURE.bodies), 'lantern']

const PARTNER = { about: null, education: 'house', work: 'house', early: 'house', projects: 'boat', skills: 'tree', contact: 'bird' }
// how far above the ground a puppet is carried
const LINE = { boat: 200, bird: 178 }
// where the handle's rod is fixed, away from the middle so that two handles never touch
export const ROD = { house: 72 }
const MARKS = {
  about: { figure: [0, 1.12] },
  education: { figure: [-6, 0.56], house: [0, 1] },
  work: { figure: [-150, 0.9], house: [42, 0.93] },
  projects: { figure: [-44, 0.74], boat: [18, 0.96] },
  skills: { figure: [-80, 0.6], tree: [0, 1] },
  contact: { figure: [-104, 0.92], bird: [88, 1.06] },
}
MARKS.early = MARKS.work

export function createPlan(scenes, { rtl, lantern }) {
  const side = rtl ? -1 : 1
  const turned = (i) => side * (scenes[i].swap ? -1 : 1)
  const cast = (i) => ['figure', PARTNER[scenes[i].id]].filter(Boolean)
  const phone = (size) => size.width < 600
  // 0 on upright paper, where the wings are narrow and puppets only look in, to 1 on wide paper
  const wings = (size) => Math.min(1, Math.max(0, (size.width / size.unit - 520) / 760))
  return {
    cast,
    line: (id) => LINE[id] || 0,
    // the bird is cut facing left, toward the figure
    face: (id) => (id === 'figure' || id === 'bird' ? side : 1),
    offset(i, id) {
      const [x, s] = MARKS[scenes[i].id][id]
      const wide = PARTNER[scenes[i].id] === 'house' && scenes[i].id !== 'education'
      return { x: x * turned(i), s: lantern && id === 'figure' ? s * 1.05 : s, wide, face: id === 'figure' || id === 'bird' ? turned(i) : 1 }
    },
    mark(i, id, size) {
      const o = this.offset(i, id)
      return { x: size.width / 2 + o.x * size.unit * (o.wide ? size.spread : 1), s: o.s, face: o.face }
    },
    // where the handle is, never off the paper and never two on one spot
    grip(id, size, x, s) {
      const out = { bird: 82, boat: 82 }[id] || 26
      return Math.min(size.width - (id === 'boat' && x > size.width / 2 ? out : 26), Math.max(id === 'bird' && x < size.width / 2 ? out : 26, x + (ROD[id] || 0) * size.unit * s))
    },
    // [share of the width, distance from the paper, size]
    rest: { tree: [0.05, 0.42, 0.96], bird: [0.205, 0.55, 0.9], figure: [0.2, 0.4, 0.9], boat: [0.775, 0.55, 0.74], house: [0.95, 0.42, 0.96] },
    wing(id, size) {
      const [at, d] = this.rest[id]
      const shy = at < 0.5 ? -0.05 - at / 8 : 1.02 + (at - 0.77) / 4
      const x = shy + (at - shy) * wings(size)
      return [(rtl ? 1 - x : x) * size.width, d]
    },
    wait(id, size) {
      const left = this.rest[id][0] < 0.5
      const x = phone(size) ? (left ? 0.13 : id === 'house' ? 0.7 : 0.87) : left ? 0.17 : id === 'house' ? 0.8 : 0.83
      return [(rtl ? 1 - x : x) * size.width, 0.3]
    },
    offstage: (size) => (rtl ? size.width + 60 : -60),
    pose: (i) => scenes[i].pages[scenes[i].page || 0]?.pose || scenes[i].pose,
    shape(i, id) {
      const kind = scenes[i].pages[scenes[i].page || 0]?.kind || scenes[i].kind
      if (id === 'figure') return null
      if (scenes[i].id === 'education') return CAST.doorway
      if (id === 'house') return PLACES[kind]
      if (id === 'boat') return OBJECTS[kind]
      if (id === 'bird') return CAST.post
      return 'words'
    },
    // the scene to make when a puppet is picked up that the present one has no use for
    next(i, id) {
      for (let n = 1; n <= scenes.length; n++) if (cast((i + n) % scenes.length).includes(id)) return (i + n) % scenes.length
      return -1
    },
  }
}
