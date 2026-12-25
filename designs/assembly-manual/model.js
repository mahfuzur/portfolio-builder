// Turns a résumé into a booklet: a list of panels, and the unit that is built in them.
import { period, slugify } from '../../lib/format'
import { FITTINGS, OBJECTS, TOOLS } from './things'
import { layout } from './unit'

export const SECTIONS = ['before', 'parts', 'education', 'work', 'projects', 'finished', 'rest', 'contact']
export const COLORS = { paper: '#fbfbf8', line: '#161616', tint: '#e9e8e3', active: '#e4572e', grey: '#8a8a85', tick: '#2e8b57' }
export const WORDS = {
  page: 'Page',
  before: 'Before you begin',
  parts: 'Parts',
  steps: 'Steps',
  step: 'Step',
  accessory: 'Optional accessory',
  preassembled: 'Pre-assembled',
  finished: 'Finished',
  next: 'Room for one more',
  rest: 'When not in use',
  missing: 'Part missing?',
  email: 'Email',
  website: 'Website',
  more: 'more',
  less: 'less',
  now: 'now',
  back: 'Back',
  forward: 'Next',
  apart: 'Take this part off',
  together: 'Put this part on',
  first: 'first used in step',
  ring: 'first use',
  count: 'steps that name it',
}
const STEPS = 12 // modules at most; more jobs than this and the earliest become one block
const EACH = 26 // more skills than letters: a letter then stands for a whole group

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const clean = (given, known, ok) => ({ ...known, ...Object.fromEntries(Object.entries(isMap(given) ? given : {}).filter(([k, v]) => k in known && ok(v))) })
export const colorsOf = (settings) => clean(settings?.colors, COLORS, (v) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v))
export const wordsOf = (settings) => clean(settings?.words, WORDS, (v) => typeof v === 'string' && v.trim())
export const sectionsOf = (settings) => (Array.isArray(settings?.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS)

// ---- script: which way the page runs and which digits it counts in
const ZERO = [[/[پچژگ]/, 0x6f0], [/\p{Script=Arabic}/u, 0x660], [/\p{Script=Devanagari}/u, 0x966], [/\p{Script=Bengali}/u, 0x9e6]]
export function scriptOf(resume, settings) {
  const { name, label } = resume.basics
  const wanted = settings?.direction
  const rtl = wanted === 'rtl' || (wanted !== 'ltr' && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(name))
  const zero = ZERO.find(([test]) => test.test(name + label) && ZERO.some(([t]) => t.test(name)))?.[1]
  return { rtl, digits: (n) => (zero ? String(n).replace(/\d/g, (d) => String.fromCodePoint(zero + Number(d))) : String(n)) }
}

export const sentences = (text) => String(text || '').split(/(?<=[.!?؟।])\s+|(?<=[。！？])/).map((t) => t.trim()).filter(Boolean)

// ---- dates
const later = (a, b) => {
  const n = Math.min(a.length, b.length)
  return a.slice(0, n) >= b.slice(0, n)
}
const during = (p, j) => Boolean(p.startDate && j.startDate) && later(p.startDate, j.startDate) && (!j.endDate || later(j.endDate, p.endDate || p.startDate))
const months = (d) => Number(d.slice(0, 4)) * 12 + (Number(d.slice(5, 7)) || 1)
function sizeOf({ startDate, endDate }) {
  if (!startDate) return 'm'
  if (!endDate) return 'l' // still going
  const long = months(endDate) - months(startDate)
  return long <= 24 ? 's' : long <= 48 ? 'm' : 'l'
}

// ---- which steps name a skill
const stem = (word) => (word.length > 4 ? word.replace(/(ings?|ers?|ed|age|es|s|e)$/, '') : word)
// words too common to prove anything
const COMMON = new Set(['design', 'development', 'management', 'manager', 'working', 'project', 'system', 'general', 'skill', 'software', 'engineer', 'tool', 'space', 'service', 'people', 'other', 'basic', 'advanced', 'product', 'business'].map((w) => stem(w)))
const wordsIn = (text) => text.toLowerCase().match(/[\p{L}\p{N}+#.]*[\p{L}\p{N}+#]/gu) || []
function names(text, skill) {
  const low = ` ${wordsIn(text).join(' ')} `
  const words = wordsIn(skill)
  if (!words.length) return false
  if (low.includes(` ${words.join(' ')} `)) return true
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(skill)) return text.includes(skill)
  const stems = new Set(low.split(' ').map(stem))
  const telling = words.map(stem).filter((w, i) => words[i].length > 4 && w.length > 3 && !COMMON.has(w))
  return telling.length > 0 && telling.filter((w) => stems.has(w)).length * 2 >= telling.length
}
const letter = (i) => (i < 26 ? '' : letter(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26))

const listed = (settings, key) => (isMap(settings?.[key]) ? settings[key] : {})

export function booklet(resume, settings, word) {
  const { basics, extras } = resume
  const on = new Set(sectionsOf(settings))
  const work = on.has('work') ? [...resume.work].reverse() : []
  const projects = on.has('projects') ? [...resume.projects].reverse() : []
  const schools = on.has('education') ? [...resume.education].reverse() : []
  const when = (x) => period(x.startDate, x.endDate).replace(/now$/, word.now)

  // every project is an object, in the order they were made
  const kinds = Object.keys(OBJECTS)
  const chosen = listed(settings, 'objects')
  const things = projects.map((p, i) => ({
    key: `p${i}`,
    kind: Object.hasOwn(OBJECTS, chosen[p.name]) ? chosen[p.name] : kinds[i % kinds.length],
    name: p.name,
    when: p.startDate || p.endDate ? when(p.endDate ? p : { startDate: p.startDate, endDate: p.startDate }) : '',
    text: p.description,
    points: p.highlights,
    keywords: p.keywords,
    url: p.url,
    raw: p,
  }))
  const said = (x) => [x.position, x.name, x.summary, x.text, ...(x.highlights || []), ...(x.points || []), ...(x.keywords || [])].filter(Boolean).join(' . ')

  // the modules: jobs, or projects when there are no jobs
  const jobs = work.map((w) => ({ job: w, inside: [] }))
  const place = listed(settings, 'projects')
  const loose = []
  if (jobs.length) {
    for (const t of things) {
      const asked = place[t.name]
      let home = typeof asked === 'string' ? jobs.find((j) => j.job.name === asked) : null
      if (!home && asked !== 'own step') {
        const then = jobs.filter((j) => during(t.raw, j.job))
        if (then.length === 1) home = then[0]
        else home = jobs.find((j) => said(j.job).toLowerCase().includes(t.name.toLowerCase()))
      }
      if (home) home.inside.push(t)
      else loose.push(t)
    }
  }
  let entries = jobs.length
    ? jobs.map(({ job, inside }) => ({
        title: job.position || job.name,
        place: job.position ? job.name : '',
        when: when(job.startDate || job.endDate ? job : { startDate: '', endDate: '' }),
        url: job.url,
        text: job.summary,
        points: job.highlights,
        insets: inside,
        size: sizeOf(job),
        books: job.highlights.map((h) => h.length),
        objects: inside,
        said: [said(job), ...inside.map(said)].join(' . '),
        known: [job.name, ...inside.map((t) => t.name)],
      }))
    : things.map((t) => ({ title: t.name, place: '', when: t.when, url: t.url, text: t.text, points: t.points, insets: [], size: 'm', books: t.points.map((h) => h.length), objects: [t], said: said(t), known: [t.name] }))
  if (!jobs.length) entries = entries.map((e) => (e.when === word.now ? { ...e, when: '' } : e))
  if (entries.length > STEPS) {
    const early = entries.slice(0, entries.length - STEPS + 1)
    entries = [
      {
        block: early.map(({ title, place: at, when: years, url }) => ({ title, place: at, when: years, url })),
        title: word.preassembled,
        place: '',
        when: '',
        url: '',
        text: '',
        points: [],
        insets: early.flatMap((e) => e.insets),
        size: 'l',
        books: [],
        objects: [],
        said: early.map((e) => e.said).join(' . '),
        known: early.flatMap((e) => e.known),
      },
      ...entries.slice(early.length),
    ]
  }

  const boards = Math.max(1, Math.min(3, schools.length))
  const unit = layout(
    entries.map((e) => ({ size: e.size, books: e.books, objects: e.objects, held: e.block?.length || 0, closed: !e.block && !e.books.length && !e.objects.length })),
    boards,
  )

  // the steps
  const steps = []
  if (schools.length) {
    const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
    steps.push({
      type: 'base',
      schools: schools.map((e) => ({ title: degree(e) || e.institution, place: degree(e) ? e.institution : '', when: e.startDate || e.endDate ? when(e) : '', url: e.url })),
      insets: [],
      said: schools.map((e) => [degree(e), e.institution].join(' ')).join(' . '),
      known: schools.map((e) => e.institution),
    })
  }
  entries.forEach((e, i) => steps.push({ ...e, type: 'module', module: i }))
  const extra = (group, side) => ({ type: 'extra', side, insets: group, said: group.map(said).join(' . '), known: group.map((t) => t.name) })
  if (loose.length <= 3) loose.forEach((t) => steps.push(extra([t])))
  else {
    // more than three: shared out evenly, three to a step at most
    const sets = Math.ceil(loose.length / 3)
    for (let i = 0; i < sets; i++) steps.push(extra(loose.slice(Math.round((i * loose.length) / sets), Math.round(((i + 1) * loose.length) / sets))))
  }
  const side = extras.sideProject
  const aside = on.has('projects') && side.name ? { key: 'side', kind: Object.hasOwn(OBJECTS, chosen[side.name]) ? chosen[side.name] : kinds[things.length % kinds.length], name: side.name, when: '', text: side.description, points: [], keywords: [], url: side.url } : null
  if (aside) steps.push(extra([aside], true))
  // where each accessory goes on the unit
  let spot = 0
  const accessories = []
  steps.forEach((step, i) => {
    step.n = i + 1
    step.id = `step-${i + 1}`
    if (step.type !== 'extra') return
    step.from = accessories.length
    for (const t of step.insets) if (unit.spots[spot]) accessories.push({ ...t, ...unit.spots[spot++] })
    step.to = accessories.length
  })

  // the fittings
  const groups = resume.skills
  const loners = groups.reduce((n, g) => n + (g.keywords.length || 1), 0)
  const uses = listed(settings, 'uses')
  let count = 0
  const part = { fitting: 0, tool: 0 }
  const fitting = (name, terms, note = '') => {
    const asked = Array.isArray(uses[name]) ? uses[name] : null
    const used = steps.filter((s) => (asked ? s.known.some((k) => asked.includes(k)) : terms.some((t) => names(s.said, t)))).map((s) => s.n)
    const drawer = used.length ? 'fitting' : 'tool'
    const list = used.length ? FITTINGS : TOOLS
    return { letter: letter(count++), name, note, used, draw: [drawer, part[drawer]++ % list.length] }
  }
  const bags = on.has('parts') || on.has('work')
    ? loners <= EACH
      ? groups.map((g) => ({ name: g.keywords.length ? g.name : '', parts: (g.keywords.length ? g.keywords : [g.name]).map((k) => fitting(k, [k])) }))
      : [{ name: '', parts: groups.map((g) => fitting(g.name, [g.name, ...g.keywords], g.keywords.join(', '))) }]
    : []
  // groups without keywords share one bag
  const single = bags.filter((b) => !b.name)
  const packed = [...bags.filter((b) => b.name), ...(single.length ? [{ name: '', parts: single.flatMap((b) => b.parts) }] : [])]
  const all = bags.flatMap((b) => b.parts)
  for (const step of steps) step.fittings = all.filter((p) => p.used.includes(step.n)).map((p) => ({ ...p, first: p.used[0] === step.n }))

  // the words around it
  const spoken = sentences(basics.summary)
  const lead = spoken[0] && spoken[0].length <= 180 ? spoken[0] : ''
  const about = basics.summary.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  if (lead && about[0]) about[0] = about[0].slice(about[0].indexOf(lead) + lead.length).trim()
  const before = { about: about.filter(Boolean), why: extras.why, how: sentences(extras.how) }
  const links = [
    basics.email && { label: word.email, text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: word.website, text: basics.url, href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network, text: p.username || p.url, href: p.url })),
  ].filter(Boolean)

  const panels = [{ kind: 'cover', id: 'cover' }]
  if (on.has('before') && (before.about.length || before.why || before.how.length)) panels.push({ kind: 'before', id: 'before', title: word.before })
  if (on.has('parts') && packed.length) panels.push({ kind: 'parts', id: 'parts', title: word.parts })
  for (const step of steps) panels.push({ kind: 'step', id: step.id, step, title: `${word.step} ${step.n}` })
  if (on.has('finished') && steps.length) panels.push({ kind: 'finished', id: 'finished', title: word.finished })
  if (on.has('rest') && (extras.outside || resume.interests.length)) panels.push({ kind: 'rest', id: 'rest', title: word.rest })
  if (on.has('contact') && links.length) panels.push({ kind: 'contact', id: 'contact', title: word.missing })

  return {
    unit,
    steps,
    panels,
    accessories,
    bags: packed,
    parts: all,
    before,
    links,
    cover: { lead: lead || basics.label, label: lead ? basics.label : '' },
    next: extras.next,
    outside: extras.outside,
    interests: resume.interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')),
    key: slugify(basics.name) || 'manual',
  }
}

// The name in up to three lines, as even as they can be, and the size at which the longest fits the page
// (in hundredths of the column's width).
export function nameLines(name) {
  const words = name.split(/(?<=-)|\s+/).filter(Boolean)
  const glue = (a, b) => (a.endsWith('-') ? a + b : `${a} ${b}`)
  const width = (t) => [...t].reduce((n, ch) => n + (/[ .,'’\-iIjl1]/.test(ch) ? 0.42 : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch) ? 1.02 : /[mwMW]/.test(ch) ? 0.98 : 0.79), 0)
  let best = [words.reduce(glue)]
  const score = (lines) => Math.max(...lines.map(width))
  const consider = (lines) => {
    // another line must earn its place
    if (score(lines) < score(best) * (lines.length > best.length ? 0.86 : 1)) best = lines
  }
  for (let i = 1; i < words.length; i++) {
    const [head, tail] = [words.slice(0, i), words.slice(i)]
    consider([head.reduce(glue), tail.reduce(glue)])
  }
  for (let i = 1; i < words.length - 1; i++)
    for (let j = i + 1; j < words.length; j++) consider([words.slice(0, i), words.slice(i, j), words.slice(j)].map((l) => l.reduce(glue)))
  return { lines: best, size: Math.max(4.4, Math.min(16.5, 97 / score(best))) }
}
