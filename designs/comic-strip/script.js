// The writer: turns a résumé into strips, strips into panels, and texts into balloons.
import { host, period, place, plainUrl, year } from '../../lib/format'
import { hash } from './pen.js'
import { chooseSetting } from './scenes.js'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const BALLOON = 90 // characters in one balloon
const STRIPS = 10 // jobs that get a strip; the rest share a montage
const WALLS = ['blue', 'sun', 'red', 'sea', 'yellow']

// "One sentence. Another one." in pieces of at most ninety characters, cut between sentences
// where that works, else between words.
export function pieces(text, max = BALLOON) {
  const out = []
  const sentences = String(text || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+|(?<=[。！？])/).filter(Boolean)
  for (const sentence of sentences) {
    const last = out[out.length - 1]
    if (last && last.length + 1 + sentence.length <= max) {
      out[out.length - 1] = `${last} ${sentence}`
      continue
    }
    let left = sentence
    while (left.length > max) {
      const want = Math.ceil(left.length / Math.ceil(left.length / max))
      let cut = -1
      for (let d = 0; d < want * 0.3 && cut < 0; d++) {
        if (/[,;:] /.test(left.slice(want - d - 1, want - d + 1))) cut = want - d
        else if (want + d <= max && /[,;:] /.test(left.slice(want + d - 1, want + d + 1))) cut = want + d
      }
      for (let d = 0; d < max && cut < 0; d++) {
        if (want - d > 0 && left[want - d] === ' ') cut = want - d
        else if (want + d <= max && left[want + d] === ' ') cut = want + d
      }
      if (cut < 0) break // one endless word: the balloon wraps it
      out.push(left.slice(0, cut))
      left = left.slice(cut + 1)
    }
    out.push(left)
  }
  return out
}
// two balloons at most; what is left goes in the caption box under the strip
function speak(texts, under, limit = 2) {
  const all = pieces(texts)
  if (all.length > limit) under.push(all.slice(limit).join(' '))
  return all.slice(0, limit)
}

// Widths on the twelve columns: d on a desk, t on a tablet. A phone gives every panel the full width.
const THREES = [[4, 4, 4], [6, 3, 3], [4, 4, 4], [3, 3, 6]]
function widths(panels, turn) {
  const n = panels.length
  const heavy = panels.map((p) => (p.balloons || []).length > 1)
  let d
  if (n === 1) d = [12]
  else if (n === 2) d = heavy[1] && !heavy[0] ? [5, 7] : [7, 5]
  else if (n === 3) {
    const i = heavy.indexOf(true)
    d = heavy.filter(Boolean).length > 1 ? [4, 4, 4] : i >= 0 ? [0, 1, 2].map((k) => (k === i ? 6 : 3)) : THREES[turn % 4]
  } else if (n === 4) d = heavy.some(Boolean) ? [heavy[1] ? 5 : 7, heavy[1] ? 7 : 5, heavy[3] ? 5 : 7, heavy[3] ? 7 : 5] : [3, 3, 3, 3]
  else {
    d = []
    let left = n
    for (let row = turn; left > 0; row++) {
      const k = left === 4 || left % 3 === 1 || (left % 3 === 2 && left >= 8) ? 4 : Math.min(3, left)
      d.push(...(k === 4 ? [3, 3, 3, 3] : k === 3 ? THREES[row % 4] : k === 2 ? [7, 5] : [12]))
      left -= k
    }
  }
  const t = []
  const full = n % 2 ? (turn % 2 ? n - 1 : 0) : -1
  for (let i = 0, pair = turn; i < n; ) {
    if (i === full) {
      t.push(12)
      i++
    } else {
      const eq = panels[i + 1] && Boolean(heavy[i]) === Boolean(heavy[i + 1])
      t.push(...(eq ? [6, 6] : heavy[i] ? [7, 5] : [5, 7]))
      pair++
      i += 2
    }
  }
  return panels.map((p, i) => ({ ...p, d: d[i], t: t[i] }))
}

const SAYS = {
  door: { field: 'at a garden gate', other: 'arriving at a front door' },
  burst: 'cheering in a burst of rays',
  close: 'close up, a hand to its chin',
  shadow: 'walking, black against a large sun',
  road: 'walking down a road past hills',
  town: 'beside a row of small roofs',
}
const PLACES = {
  desk: 'at a desk', workbench: 'at a workbench', ward: 'by a hospital bed', classroom: 'at a blackboard', counter: 'behind a counter', vehicle: 'at the wheel of a van',
  field: 'digging in a field', stage: 'on a stage', kitchen: 'at a stove', lab: 'beside a bench of flasks', site: 'by a half-built wall', library: 'among bookshelves',
  studio: 'at an easel', meeting: 'at a chart in front of two others', machine: 'at a rack of machines', warehouse: 'pushing a trolley of boxes',
}
export const describe = (panels) =>
  'Drawing: a small round-headed figure in a scarf, ' +
  panels
    .map((p) => {
      if (p.shot === 'setting' || p.shot === 'empty') return PLACES[p.setting]
      if (p.shot === 'door') return ['field', 'site', 'vehicle'].includes(p.setting) ? SAYS.door.field : SAYS.door.other
      return SAYS[p.shot]
    })
    .join('; then ') +
  '.'

const RTL = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u

export function write(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const listed = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => listed.includes(k)
  const tags = lower(settings?.settings)
  const given = lower(settings?.thoughts)
  const thoughtFor = (key, text = '') => given[key.toLowerCase()] || text
  let turn = hash(basics.name) % 5
  const paint = () => WALLS[turn++ % 5]
  const panel = (p) => ({ wall: paint(), seed: hash(basics.name) + turn * 101, ...p })
  const strips = []
  const add = (section, strip) => strips.push({ section, id: `${section}-${strips.length}`, under: [], ...strip })

  // a thought is the person's own words or it is not there; more than a bubble holds goes under the strip
  const think = (text, under) => {
    const all = pieces(text, 180)
    if (all.length > 1) under.push(all.slice(1).join(' '))
    return all[0] || ''
  }

  // the oldest job first: the strip is read in the order it happened
  const jobs = [...work].reverse().map((w, i) => ({ ...w, i, when: period(w.startDate, w.endDate), age: work.length < 5 ? Math.min(3, i) : Math.min(3, Math.floor((i / work.length) * 4)) }))
  const grown = Math.min(3, Math.max(1, work.length))

  // ---------- who, where, why ----------
  if (on('about')) {
    const under = []
    const panels = []
    const where = place(basics.location)
    const outside = extras.outside || interests.map((x) => x.name).join(', ')
    const line = [basics.name, basics.label].filter(Boolean).join('. ')
    if (basics.summary || basics.label || outside)
      panels.push(panel({ shot: 'setting', setting: 'desk', wall: 'blue', pose: 'sit', caption: /[.!?]$/.test(line) ? line : `${line}.`, balloons: speak(basics.summary, under), thought: think(thoughtFor('about', outside), under), age: grown }))
    if (where) panels.push(panel({ shot: 'town', wall: 'red', sign: where, balloons: [], pose: 'point', age: grown }))
    if (extras.why) panels.push(panel({ shot: 'close', wall: 'sun', balloons: speak(extras.why, under), thought: thoughtFor('why'), age: grown }))
    if (panels.length) add('about', { panels: widths(panels, 0), under, opening: true })
    turn = 1
  }

  // ---------- a strip for each job ----------
  if (on('work') && jobs.length) {
    const newest = jobs[jobs.length - 1]
    const early = jobs.slice(0, Math.max(0, jobs.length - STRIPS))
    const told = []
    if (early.length) {
      const years = [year(early[0].startDate), year(early[early.length - 1].endDate)].filter(Boolean)
      told.push({ i: -1, montage: early.map((w, k) => ({ name: w.name, position: w.position, when: w.when, url: w.url, setting: chooseSetting(tags[w.name.toLowerCase()], [w.position], k), age: w.age, seed: hash(w.name) + k })), caption: ['Earlier on', [...new Set(years)].join('–')].filter(Boolean).join(', ') })
    }
    for (const w of jobs.slice(early.length)) {
      const setting = chooseSetting(tags[w.name.toLowerCase()], [w.position, w.summary], w.i)
      const under = []
      const thought = think(thoughtFor(w.name, w === newest ? extras.how : ''), under)
      const base = { setting, age: w.age }
      const setup = { ...base, shot: 'door', caption: w.when, sign: w.name, url: w.url, balloons: pieces(w.position).slice(0, 2) }
      const beats = [w.summary, ...w.highlights.slice(0, 2)].filter(Boolean)
      if (!beats.length) {
        // only a title and dates: one panel, and neighbours of the same kind share a row
        const shots = ['setting', 'door', 'burst', 'setting', 'road', 'close', 'setting', 'door', 'shadow', 'setting']
        told.push({ i: w.i, single: panel({ ...setup, shot: jobs.length === 1 ? 'setting' : shots[(w.i + shots.length - (early.length % shots.length)) % shots.length], thought, big: true }), under })
        continue
      }
      const panels = [panel(setup)]
      // every second long story opens on one wide panel instead of two
      const merge = beats.length === 3 && w.i % 2 === 1 && pieces(beats[0]).length === 1 && setup.balloons.length === 1
      if (merge) {
        panels[0].balloons = [...setup.balloons, beats.shift()]
        panels[0].thought = thought
      }
      beats.forEach((text, k) => {
        const action = k === 0 && !merge
        const shot = action ? 'setting' : merge && k === 0 ? 'setting' : k === beats.length - 1 ? 'burst' : 'close'
        panels.push(panel({ ...base, shot, sound: shot === 'setting', balloons: speak(text, under), thought: action ? thought : '' }))
      })
      if (w.highlights.length > 2) under.push(...w.highlights.slice(2))
      // two panels leave room for one with nothing said in it
      if (panels.length === 2) panels.push(panel({ ...base, shot: w === newest ? 'shadow' : 'road', balloons: [] }))
      told.push({ i: w.i, panels: widths(panels, w.i), under })
    }
    if (settings?.order === 'newest') told.reverse()
    gather(told, (t) => add('work', t))
  }

  // ---------- projects ----------
  const project = (x, k, extra = {}) => {
    const setting = chooseSetting(tags[x.name.toLowerCase()], [...x.keywords, x.name, x.description], k + 3)
    const under = []
    const box = { tags: x.keywords, url: x.url }
    const say = speak(x.description, under)
    const base = panel({ setting, age: 3, caption: period(x.startDate, x.endDate), sign: x.name, thought: think(thoughtFor(x.name), under), ...extra })
    const marks = x.highlights.slice(0, 2).map((h) => speak(h, under))
    if (x.highlights.length > 2) under.push(...x.highlights.slice(2))
    if (!marks.length) return { single: { ...base, shot: ['setting', 'setting', 'burst', 'setting', 'close'][k % 5], sound: true, balloons: say, big: true, box: { ...box, under } }, under: [] }
    const poses = marks.length === 2 ? ['point', 'think', 'cheer'] : say.length ? ['point', 'cheer'] : ['cheer']
    return { wide: { ...base, shot: 'empty', beats: [say, ...marks].filter((b) => b.length).map((balloons, i) => ({ balloons, pose: poses[i] || 'cheer' })) }, box: { ...box, under } }
  }
  if (on('projects')) {
    gather(projects.map((x, k) => project(x, k)), (t) => add('projects', t))
    const side = extras.sideProject
    if (side.name) {
      const p = project({ ...side, highlights: [], keywords: [], startDate: '', endDate: '' }, projects.length, { caption: 'Meanwhile, after hours…' })
      add('side', { panels: widths([{ ...p.single, shot: 'setting', big: true }], 0) })
    }
  }

  // ---------- skills ----------
  if (on('skills') && skills.length) {
    const how = jobs.length && on('work') ? '' : extras.how
    add('skills', { shelf: skills.map((x) => ({ name: x.keywords.length ? x.name : '', items: x.keywords.length ? x.keywords : [x.name] })), wall: 'red', balloons: pieces(how), thought: thoughtFor('skills'), seed: hash(basics.name) + 7 })
  }

  // ---------- school, as a flashback ----------
  if (on('education') && education.length) {
    const told = [...education].reverse().map((e, k) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
      const base = { kid: true, age: 0, setting: 'classroom', wall: 'yellow' }
      const first = panel({ ...base, shot: 'door', caption: period(e.startDate, e.endDate), sign: e.institution, url: e.url, balloons: pieces(degree).slice(0, 2), thought: thoughtFor(e.institution) })
      if (education.length > 1 || !degree) return { single: { ...first, shot: k % 2 ? 'setting' : 'door', big: true }, under: [] }
      const panels = [{ ...first, balloons: [] }, panel({ ...base, shot: 'setting', sound: true, balloons: first.balloons })]
      if (e.endDate) panels.push(panel({ ...base, shot: 'burst', balloons: [] }))
      return { panels: widths(panels, 0), under: [] }
    })
    gather(told, (t) => add('education', { ...t, flashback: true }))
  }

  // ---------- the last panel ----------
  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)
  if (on('contact')) add('contact', { last: true, links, thought: pieces(thoughtFor('contact', extras.next), 180)[0] || '', more: pieces(thoughtFor('contact', extras.next), 180).slice(1).join(' '), age: grown, seed: hash(basics.name) + 9 })

  return { name: basics.name, label: basics.label, strips, rtl: RTL.test(basics.name) }
}

const lower = (map) =>
  Object.fromEntries(
    Object.entries(map && typeof map === 'object' && !Array.isArray(map) ? map : {})
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([k, v]) => [k.toLowerCase(), v.trim()])
  )

// one-panel strips that follow each other are laid in rows together
function gather(told, add) {
  let run = []
  let turn = 0
  const flush = () => {
    if (run.length) add({ panels: widths(run.map((t) => t.single), turn++), under: run.flatMap((t) => t.under || []), singles: true })
    run = []
  }
  for (const t of told) {
    if (t.single) run.push(t)
    else {
      flush()
      add(t)
    }
  }
  flush()
}
