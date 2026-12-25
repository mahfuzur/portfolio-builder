// Turns a résumé into sheets of film: which strips there are, which frames are circled, and what is written beside them.
import { paragraphs, period, place, plainUrl, host, slugify } from '../../lib/format'
import { KINDS, random, shuffle } from './scenes'

export const PER_STRIP = 5
export const PER_SHEET = 6
const CIRCLES = 4 // at most, on one strip
export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'outside', 'contact']

const low = (s) => String(s || '').toLowerCase()
const letter = /[\p{L}\p{N}]/u
// Is this term written in that text, as a whole word? A plural still counts.
export function mentions(text, term) {
  const t = low(term).trim()
  if (!t) return false
  const forms = new Set([t])
  if (t.length > 4 && t.endsWith('s')) forms.add(t.slice(0, -1))
  for (const f of forms) {
    let at = -1
    while ((at = low(text).indexOf(f, at + 1)) >= 0) {
      const before = low(text)[at - 1] || ' '
      const rest = low(text).slice(at + f.length)
      // scripts written without spaces have no word edges to look for
      if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(f)) return true
      if (!letter.test(before) && (!letter.test(rest[0] || ' ') || (f.length > 3 && /^s([^\p{L}\p{N}]|$)/u.test(rest)))) return true
    }
  }
  return false
}
const cites = (text, term) => mentions(text, term) || (/ and | & /.test(term) && term.split(/ and | & /).some((x) => x.trim().length > 3 && mentions(text, x)))

// months since year 0; a bare year runs from January, or to December
const month = (d, end) => {
  if (!d) return null
  const [y, m] = d.split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}
function overlap(p, w) {
  if (!p.startDate && !p.endDate) return 0
  if (!w.startDate) return 0
  const a = Math.max(month(p.startDate || p.endDate), month(w.startDate))
  const b = Math.min(month(p.endDate || p.startDate, true), w.endDate ? month(w.endDate, true) : Infinity)
  return b - a
}

const sentences = (text) =>
  String(text || '')
    .replace(/([.!?؟])\s+/g, '$1\n')
    .replace(/([。！？])/g, '$1\n')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
export const isRtl = (text) => (String(text).match(RTL) || []).length > (String(text).match(/\p{L}/gu) || []).length / 2
// Rock Salt draws Latin letters only
export const isOther = (text) => /[^\u0000-\u00ff\u0131\u0152\u0153\u02c6\u02da\u02dc\u2010-\u2026\u2039\u203a\u20ac\u2122]/.test(String(text))

// said about the picture, never about the person: these stand beside frames that hold nothing
const KEEP = ['this one', 'keep', 'yes, this', 'print it']
const ASIDES = ['same again', 'closer', 'too dark', 'half a step left', 'one for luck', 'moved', 'a second late', 'wait for the light', 'level this time', 'and again', 'too much sky', 'nearly']

function span(a, b) {
  if (!a || !b) return ''
  // two bare years say no more than the difference between them
  const bare = a.length < 7 || b.length < 7
  const m = bare ? (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 - 1 : month(b) - month(a)
  if (m < 1) return ''
  const y = Math.round((m + 1) / 12)
  return y < 1 ? 'less than a year' : y === 1 ? 'about a year' : `about ${y} years`
}

export function build(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const own = settings.notes && typeof settings.notes === 'object' && !Array.isArray(settings.notes) ? settings.notes : {}
  const noteFor = (name) => {
    const hit = Object.entries(own).find(([k, v]) => low(k).trim() === low(name).trim() && typeof v === 'string')
    return hit ? hit[1].trim().slice(0, 90) : ''
  }
  const crossed = Array.isArray(settings.crossed) ? settings.crossed.filter((x) => typeof x === 'string').map((x) => low(x).trim()) : []

  const jobs = on('work') ? work : []
  const works = on('projects') ? projects : []

  // which job a project belongs to: one that names it, or the one whose years hold most of it
  const jobText = (w) => [w.name, w.position, w.summary, ...w.highlights].join('\n')
  const projectText = (p) => [p.name, p.description, ...p.highlights, ...p.keywords].join('\n')
  const placed = jobs.map(() => [])
  const loose = []
  works.forEach((p) => {
    let at = jobs.findIndex((w) => mentions(jobText(w), p.name) || mentions(projectText(p), w.name))
    let how = 'named'
    if (at < 0) {
      const spans = jobs.map((w) => overlap(p, w))
      const best = Math.max(0, ...spans)
      if (best > 0) at = spans.indexOf(best)
      how = 'years'
    }
    if (at < 0) loose.push({ p })
    else placed[at].push({ p, how })
  })

  const terms = on('skills') ? skills.flatMap((k) => (k.keywords.length ? k.keywords : [k.name])) : []
  const used = new Set()

  const linkOf = (url) => (url ? { url, text: plainUrl(url) } : null)
  const projectItem = ({ p, how }, job) => ({
    kind: 'project',
    starred: true,
    name: p.name,
    title: p.name,
    when: period(p.startDate, p.endDate),
    body: paragraphs(p.description),
    points: p.highlights,
    words: p.keywords,
    link: linkOf(p.url),
    from: job && [how === 'named' ? 'On the strip of' : 'From the same years as', [job.position, job.name].filter(Boolean).join(', ')],
    note: noteFor(p.name) || span(p.startDate, p.endDate) || p.keywords.slice(0, 2).join(', ').toLowerCase(),
  })

  // only said when every job has both its dates and one is clearly the longest
  const stays = jobs.map((w) => (w.startDate && w.endDate ? month(w.endDate) - month(w.startDate) : NaN))
  const [most, second] = [...stays].sort((a, b) => b - a)
  const longest = jobs.length > 1 && !stays.some(Number.isNaN) && most - second > 11 ? jobs[stays.indexOf(most)] : null

  const strips = []

  // the first strip: who this is
  if (on('about')) {
    const items = []
    const groups = on('skills') ? skills.map((k) => ({ name: k.name, words: k.keywords })) : []
    if (basics.summary || basics.label || basics.image || groups.length)
      items.push({
        kind: 'about',
        name: basics.name,
        title: basics.name,
        sub: [basics.label, place(basics.location)].filter(Boolean).join(', '),
        body: paragraphs(basics.summary),
        groups,
        photo: basics.image,
        note: noteFor(basics.name) || place(basics.location),
      })
    if (extras.why) items.push({ kind: 'why', name: 'Why', title: 'Why', body: paragraphs(extras.why), note: noteFor('Why') || 'the reason' })
    if (extras.how) items.push({ kind: 'how', name: 'How I work', title: 'How I work', body: paragraphs(extras.how), note: noteFor('How I work') || 'the method' })
    if (items.length) strips.push({ kind: 'about', role: 'About', items })
  } else if (on('skills') && skills.length) {
    strips.push({ kind: 'about', role: 'Skills', items: [{ kind: 'skills', name: 'Skills', title: 'Skills', groups: skills.map((k) => ({ name: k.name, words: k.keywords })), note: '' }] })
  }

  jobs.forEach((w, i) => {
    const mine = placed[i]
    const stars = mine.slice(0, CIRCLES - 1)
    const room = CIRCLES - 1 - stars.length
    const text = [jobText(w), ...mine.map((x) => projectText(x.p))].join('\n')
    const known = terms.filter((t) => cites(text, t))
    known.forEach((t) => used.add(t))
    const tags = mine.flatMap((x) => x.p.keywords)
    // a word already said inside another term is not written twice
    const words = [...known, ...tags].reduce((list, t) => (list.some((x) => mentions(x, t) || mentions(t, x)) ? list : [...list, t]), [])
    const what = w.position || w.name
    strips.push({
      kind: 'work',
      role: what,
      at: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      words,
      items: [
        {
          kind: 'job',
          name: w.name,
          title: what,
          sub: w.position ? w.name : '',
          when: period(w.startDate, w.endDate),
          body: paragraphs(w.summary),
          // what has no frame of its own is told here
          points: w.highlights.slice(room),
          more: mine.slice(CIRCLES - 1).map((x) => projectItem(x, w)),
          used: known,
          link: linkOf(w.url),
          note: noteFor(w.name) || (w.startDate && !w.endDate ? 'still here' : w === longest ? 'the longest stay' : jobs.length > 1 && i === jobs.length - 1 && w.startDate ? 'the first one here' : span(w.startDate, w.endDate)),
        },
        ...stars.map((x) => projectItem(x, w)),
        ...w.highlights.slice(0, room).map((h) => ({ kind: 'moment', name: h, title: h, from: ['From the strip of', [w.position, w.name].filter(Boolean).join(', ')], when: period(w.startDate, w.endDate), note: noteFor(h) })),
      ],
    })
  })

  for (let i = 0; i < loose.length; i += CIRCLES) {
    const four = loose.slice(i, i + CIRCLES)
    const said = new Set()
    strips.push({
      kind: 'projects',
      role: i ? 'Projects, continued' : 'Projects',
      words: four.flatMap((x) => x.p.keywords).filter((t) => !said.has(low(t)) && said.add(low(t))),
      items: four.map((x) => projectItem(x)),
    })
  }

  if (on('outside')) {
    const items = []
    const side = extras.sideProject
    if (extras.outside || interests.length)
      items.push({
        kind: 'outside',
        name: 'Outside work',
        title: 'Outside work',
        body: paragraphs(extras.outside),
        groups: interests.map((x) => ({ name: x.name, words: x.keywords })),
        note: noteFor('Outside work') || 'off the clock',
      })
    if (side.name) items.push({ kind: 'side', name: side.name, title: side.name, sub: 'Side project', body: paragraphs(side.description), link: linkOf(side.url), note: noteFor(side.name) || 'on the side' })
    if (extras.next) items.push({ kind: 'next', name: 'What comes next', title: 'What comes next', body: paragraphs(extras.next), note: noteFor('What comes next') || 'not taken yet' })
    if (items.length) strips.push({ kind: 'outside', role: 'Off the clock', items })
  }

  if (on('education') && education.length) {
    const item = (e) => {
      const what = [e.studyType, e.area].filter(Boolean).join(', ')
      return {
        kind: 'school',
        name: what || e.institution,
        title: what || e.institution,
        sub: what ? e.institution : '',
        when: period(e.startDate, e.endDate),
        link: linkOf(e.url),
        note: noteFor(e.institution) || span(e.startDate, e.endDate),
      }
    }
    const items = education.map(item)
    const first = items.slice(0, CIRCLES)
    if (items.length > CIRCLES) first[CIRCLES - 1].more = items.slice(CIRCLES)
    const years = education.flatMap((e) => [e.startDate, e.endDate]).filter(Boolean).sort()
    strips.push({ kind: 'school', role: 'Education', when: years.length ? period(years[0], years[years.length - 1]) : '', items: first })
  }

  // the terms no strip can claim go in the margin of the first one
  const rest = terms.filter((t) => !used.has(t))
  if (strips[0]?.kind === 'about') strips[0].words = rest

  // nothing at all but a name: one circled frame, so there is still a sheet to look at
  if (!strips.length) strips.push({ kind: 'about', role: 'About', items: [{ kind: 'about', name: basics.name, title: basics.name, note: '' }] })

  // what the person says in their own words, short enough to pencil beside a frame
  const voice = on('about') ? [extras.why, extras.how] : []
  if (on('outside')) voice.push(extras.next, extras.outside)
  const lines = [...new Set(voice.flatMap(sentences))].filter((x) => x.length <= 62)

  const rnd = random(basics.name)
  const deck = []
  const aside = []
  const ids = new Map()
  let kept = 0
  let struck = 0
  strips.forEach((strip, i) => {
    const r = random(`${basics.name}/${strip.role}/${strip.at || ''}/${i}`)
    strip.roll = strips.length - i // the oldest at the foot of the last sheet is roll 1
    strip.key = `roll-${strip.roll}`
    const k = strip.items.length
    const slots = shuffle({ 1: [[1], [2], [3]], 2: [[0, 2], [1, 3], [1, 4], [0, 3]], 3: [[0, 1, 3], [0, 2, 4], [1, 2, 4], [0, 2, 3]], 4: [[0, 1, 2, 4], [0, 1, 3, 4], [0, 2, 3, 4]] }[k], r)[0]
    const start = 2 + Math.floor(r() * 29)
    let subject = -1
    strip.frames = Array.from({ length: PER_STRIP }, (_, f) => {
      const at = slots.indexOf(f)
      return { n: start + f, item: at >= 0 ? strip.items[at] : null }
    })
    // each circled frame is a subject; the frames next to it are other tries at the same one
    const subjects = strip.items.map((_, j) => {
      if (!deck.length) deck.push(...shuffle(KINDS, rnd))
      return { kind: deck.pop(), seed: `${basics.name}/${i}/${j}` }
    })
    strip.frames.forEach((frame, f) => {
      if (frame.item) subject = strip.items.indexOf(frame.item)
      const s = subjects[Math.max(0, subject)]
      frame.scene = { ...s, step: frame.item ? 0 : f + 1 }
      frame.key = `${s.kind}/${s.seed}/${frame.scene.step}`
      frame.photo = strip.items[Math.max(0, subject)].photo || ''
      frame.mark = `${basics.name}/${i}/${f}`
      if (frame.item) {
        const it = frame.item
        if (!it.note) it.note = KEEP[kept++ % KEEP.length]
        const id = slugify(it.name).slice(0, 48) || 'frame'
        const seen = (ids.get(id) || 0) + 1
        ids.set(id, seen)
        Object.assign(it, { id: seen > 1 ? `${id}-${seen}` : id, frame, strip: i, sheet: Math.floor(i / PER_SHEET), crossed: crossed.includes(low(it.name).trim()) })
      } else {
        if (lines.length) frame.note = lines.shift()
        else if (r() > 0.45) {
          if (!aside.length) aside.push(...shuffle(ASIDES, rnd))
          frame.note = aside.pop()
        }
      }
    })
    // on some strips one of the spare tries is struck out. It holds nothing of the person's.
    const spare = strip.frames.filter((f) => !f.item)
    if (i % PER_SHEET === 0) struck = 0
    if (spare.length > 1 && struck < 2 && r() > 0.45) {
      struck++
      spare[Math.floor(r() * spare.length)].struck = true
    }
  })

  const sheets = []
  for (let i = 0; i < strips.length; i += PER_SHEET) sheets.push(strips.slice(i, i + PER_SHEET))
  const items = strips.flatMap((s) => s.frames.filter((f) => f.item).map((f) => f.item))

  const contact = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username && p.username.length < 40 ? p.username : plainUrl(p.url), url: p.url })),
      ].filter(Boolean)
    : []

  return {
    name: basics.name,
    line: on('about') ? sentences(basics.summary)[0] || basics.label : '',
    where: place(basics.location),
    strips,
    sheets,
    items,
    contact,
    rtl: isRtl([basics.name, basics.label, basics.summary, ...work.map((w) => w.position)].join(' ')),
  }
}
