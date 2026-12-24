// Turns a résumé into a walk: which places stand on the island, in what order,
// and what each card says. No three.js here, so the page can use it on the server.
import { period } from '../../lib/format.js'
import { BOXES, PLOTS, SITES, SPREAD, plotBox, stallBox, stallSpots } from './places.js'
import { chooseBuildings, chooseHobby } from './match.js'

export const STALLS = 8
export const PARTS = ['about', 'education', 'work', 'outside', 'side', 'skills', 'projects', 'contact']
export const COLORS = { accent: '#b2351f', card: '#fbf4e4', ink: '#1d2a30', lamp: '#ffc873' }
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

// The first sentence of a text, and what follows it. "Dr." alone is not a sentence.
export function firstSentence(text) {
  const flat = String(text || '').trim()
  const end = /[.!?](?=\s|$)|[。！？]/g
  for (let m = end.exec(flat); m; m = end.exec(flat)) {
    if (m.index < 24 && /[.!?]/.test(m[0]) && m.index + 1 < flat.length) continue
    return [flat.slice(0, m.index + 1), flat.slice(m.index + 1).trim()]
  }
  return [flat, '']
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const LETTER = /\p{L}/gu
export const isRtl = (text) => (String(text).match(RTL) || []).length > (String(text).match(LETTER) || []).length / 2

// How wide the widest unbreakable piece of a name is, in ems, so the type can shrink to fit.
export function widest(name) {
  const wide = (c) => (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1 : /[MWmw@]/.test(c) ? 0.86 : /[ilIjt.,'’ -]/.test(c) ? 0.36 : 0.58)
  const pieces = String(name).split(/\s+|(?<=-)/).filter(Boolean)
  const size = (p) => (/[\u2e80-\u9fff]/.test(p) ? 2 : [...p].reduce((n, c) => n + wide(c), 0))
  return Math.max(2, ...pieces.map(size))
}

// Oldest first, shared out evenly over at most five plots.
function chapters(work) {
  const old = [...work].reverse()
  const n = Math.min(5, old.length)
  return Array.from({ length: n }, (_, i) => old.slice(Math.floor((i * old.length) / n), Math.floor(((i + 1) * old.length) / n)))
}

export function makePlan(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const list = Array.isArray(settings.sections) ? settings.sections : PARTS
  const on = (part) => list.includes(part)
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, d]) => [k, HEX.test(settings.colors?.[k]) ? settings.colors[k] : d]))
  const rtl = isRtl(`${basics.name} ${basics.summary}`)

  /* the first card says one sentence; the cottage says the rest */
  const [sentence, rest] = firstSentence(basics.summary)
  const whole = !extras.why && !rest // the summary is a single sentence and all there is
  const about = whole ? (basics.label ? basics.summary : '') : rest
  const hero = { name: basics.name, label: basics.label, sentence: whole && basics.label && on('about') ? '' : sentence }

  const contact = on('contact') && Boolean(basics.email || basics.url || basics.profiles.length)
  const places = []
  const landmarks = {}
  const put = (id, site, name, data = {}) => {
    const side = rtl ? (site.side === 'left' ? 'right' : 'left') : site.side
    places.push({ ...site, id, name, pages: 1, ...data, side })
    return places.length - 1
  }

  put('island', SITES.top, 'The island', { kind: 'top' })

  const cottage = on('about') && Boolean(extras.why || about)
  if (cottage) {
    const name = extras.why ? 'Why I do this' : 'About me'
    landmarks.cottage = { place: put('about', SITES.cottage, name, { kind: 'cottage', why: extras.why, about }), name, box: BOXES.cottage }
  }

  const schools = on('education') ? [...education].reverse() : []
  if (schools.length) landmarks.desk = { place: put('education', SITES.desk, 'Where I studied', { kind: 'desk', schools }), name: 'Where I studied', box: BOXES.desk }

  const groups = on('work') ? chapters(work) : []
  const buildings = chooseBuildings(groups, settings.buildings)
  const plots = [null, null, null, null, null]
  groups.forEach((jobs, i) => {
    const slot = SPREAD[groups.length][i]
    const plot = PLOTS[slot]
    plots[slot] = buildings[i]
    const more = jobs.length - 1
    const name = more ? `${jobs[0].name} and ${more} more` : jobs[0].name
    const place = put(`work-${i + 1}`, plot, name, { kind: 'work', jobs, pages: jobs.length, building: buildings[i], when: period(jobs[0].startDate, jobs[more].endDate) })
    landmarks[`plot${slot}`] = { place, name, box: plotBox(plot.stand) }
    if (slot === 3) landmarks.harbour = { place, name, box: BOXES.harbour }
  })

  const outside = on('outside') && Boolean(extras.outside || interests.length)
  const hobby = outside ? chooseHobby(interests, extras.outside, settings.hobby) : null
  if (outside) landmarks.clearing = { place: put('outside', SITES.clearing, 'Outside work', { kind: 'outside', hobby, text: extras.outside, interests }), name: 'Outside work', box: BOXES.clearing }

  const side = extras.sideProject
  if (on('side') && side.name) landmarks.lighthouse = { place: put('side-project', SITES.lighthouse, 'On the side', { kind: 'side', project: side }), name: side.name, box: BOXES.lighthouse }

  const kinds = on('skills') ? skills : []
  const how = on('skills') ? extras.how : ''
  const workshop = Boolean(kinds.length || how)
  if (workshop) {
    const name = kinds.length ? 'What I work with' : 'How I work'
    landmarks.workshop = { place: put('skills', SITES.workshop, name, { kind: 'skills', skills: kinds, how }), name, box: BOXES.workshop }
  }

  const made = on('projects') ? projects : []
  const stalls = Math.min(STALLS, made.length)
  if (stalls) {
    const place = put('projects', SITES.lookout, 'Projects', { kind: 'projects', projects: made })
    landmarks.lookout = { place, name: 'Projects', box: BOXES.lookout }
    stallSpots(stalls).forEach((s, i) => (landmarks[`stall${i}`] = { place, name: made[i].name, box: stallBox(s) }))
  }

  // the gate always closes the walk, with or without an address on it
  const next = on('contact') ? extras.next : ''
  const last = contact ? 'Where to find me' : next ? 'What comes next' : 'The end of the path'
  landmarks.gate = { place: put('contact', SITES.gate, last, { kind: 'gate', contact, next }), name: last, box: BOXES.gate }

  return {
    hero,
    places,
    landmarks,
    colors,
    rtl,
    world: {
      accent: colors.accent,
      lamp: colors.lamp,
      cottage,
      books: Math.min(6, schools.length ? schools.length + 2 : 0),
      plots,
      hobby,
      workshop,
      // one tool on the wall for each skill, painted by the kind it belongs to
      tools: kinds.map((k) => Math.max(1, k.keywords.length)),
      stalls,
    },
  }
}
