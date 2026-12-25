// What is printed on the band: the résumé as a row of notes, then the notes cut into bars, one bar to a turn.
import { paragraphs, period, place, plainUrl, slugify } from '../../lib/format'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'also', 'contact']
export const STUDS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', also: 'Also', contact: 'Contact' }
const KEEP = 20 // a section longer than this gathers its oldest entries into one note

// words as a reader counts them; scripts written without spaces count two signs as a word
const WIDE = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/g
export const count = (text) => {
  const wide = (text.match(WIDE) || []).length
  return Math.ceil(wide / 2) + text.replace(WIDE, ' ').split(/\s+/).filter(Boolean).length
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const isRtl = (text) => (text.match(RTL) || []).length * 2 > (text.match(/\p{L}/gu) || []).length

const firstSentence = (text) => (text.match(/^.+?[.!?。！？؟।](?=\s|$|["'”’)])/su) || [text])[0].replace(/\s+/g, ' ').trim()

const P = (text) => paragraphs(text).map((t) => ({ kind: 'p', text: t }))
const LI = (list) => list.map((text) => ({ kind: 'li', text }))
const KEYS = (list) => (list.length ? [{ kind: 'keys', text: list.join(', ') }] : [])

// has the project begun by the time the job had? Compared at the coarser of the two dates.
const since = (job, project) => {
  const n = Math.min(job.length, project.length)
  return job.slice(0, n) <= project.slice(0, n)
}

// projects go after the job they began in; those without a date are shared out evenly
function between(jobs, projects) {
  const under = jobs.map(() => [])
  const loose = []
  for (const p of projects) {
    const dated = jobs.some((j) => j.startDate)
    if (!p.startDate || !dated) loose.push(p)
    else {
      const i = jobs.findIndex((j) => j.startDate && since(j.startDate, p.startDate))
      under[i < 0 ? jobs.length - 1 : i].push(p)
    }
  }
  loose.forEach((p, i) => under[Math.floor((i * jobs.length) / loose.length)].push(p))
  return under
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => PARTS.includes(x)) : PARTS
  const on = (part) => wanted.includes(part)
  const where = place(basics.location)

  const notes = []
  const ids = new Set()
  const add = (note) => {
    const base = slugify(note.name || note.title) || note.part
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    notes.push({ sub: '', subUrl: '', url: '', years: '', blocks: [], ...note, id })
  }

  // ---- the lid
  const opening = firstSentence(basics.summary)
  const sentence = opening && opening.length <= 130 ? opening : basics.label ? [basics.label, where].filter(Boolean).join(', ') : ''

  // ---- the head of the band
  notes.push({ id: 'start', kind: 'title', part: 'title', title: basics.label || `A tune for ${basics.name}`, kicker: basics.label ? `A tune for ${basics.name}` : '', sub: where, subUrl: '', url: '', years: '', blocks: [], voices: [basics.name] })

  if (on('about')) {
    if (basics.summary) add({ part: 'about', kicker: 'About', title: basics.name, blocks: P(basics.summary), voices: [basics.name, basics.label] })
    if (extras.why) add({ part: 'about', kicker: 'About', title: 'Why I do it', blocks: P(extras.why), voices: [extras.why.split(/\s+/).slice(0, 4).join(' ')] })
    if (extras.how) add({ part: 'about', kicker: 'About', title: 'How I work', blocks: P(extras.how), voices: [extras.how.split(/\s+/).slice(0, 4).join(' ')] })
  }

  // ---- jobs, with the projects between them
  const job = (w) => ({
    part: 'experience',
    kicker: 'Experience',
    title: w.position || w.name,
    name: w.name,
    sub: w.position ? w.name : '',
    subUrl: w.position ? w.url : '',
    url: w.position ? '' : w.url,
    years: period(w.startDate, w.endDate),
    blocks: [...P(w.summary), ...LI(w.highlights)],
    voices: [w.position || w.name, w.position ? w.name : ''],
  })
  const project = (p) => ({
    part: 'projects',
    kicker: 'Project',
    title: p.name,
    url: p.url,
    years: period(p.startDate, p.endDate),
    blocks: [...P(p.description), ...LI(p.highlights), ...KEYS(p.keywords)],
    voices: [p.name],
  })
  const gathered = (part, list, what) => ({ part, kicker: STUDS[part], title: 'Earlier', name: `earlier-${what}`, earlier: list, what, voices: list.slice(0, 6).map((x) => x.name || x.title).slice(0, 2) })

  const jobs = on('experience') ? work : []
  const shown = jobs.length > KEEP ? jobs.slice(0, KEEP - 1) : jobs
  const made = on('projects') ? projects : []
  const seen = made.length > KEEP ? made.slice(0, KEEP - 1) : made
  const under = jobs.length ? between(shown, seen) : []
  shown.forEach((w, i) => {
    add(job(w))
    under[i].forEach((p) => add(project(p)))
  })
  if (jobs.length > shown.length) add(gathered('experience', jobs.slice(shown.length).map(job), 'jobs'))
  if (!jobs.length) seen.forEach((p) => add(project(p)))
  if (made.length > seen.length) add(gathered('projects', made.slice(seen.length).map(project), 'projects'))
  const side = extras.sideProject
  if (on('projects') && side.name) add({ part: 'projects', kicker: 'Side project', title: side.name, url: side.url, blocks: P(side.description), voices: [side.name] })

  // ---- skills climb, one hole to a skill
  if (on('skills')) {
    const bare = skills.filter((g) => !g.keywords.length).map((g) => g.name)
    for (const g of skills) if (g.keywords.length) add({ part: 'skills', kind: 'stair', kicker: 'Skills', title: g.name, steps: g.keywords, voices: [g.name] })
    if (bare.length) add({ part: 'skills', kind: 'stair', kicker: '', title: bare.length < skills.length ? 'More skills' : 'Skills', steps: bare, voices: [bare[0]] })
  }

  if (on('education')) {
    const course = (e) => {
      const title = [e.studyType, e.area].filter(Boolean).join(', ') || e.institution
      const own = title === e.institution
      return { part: 'education', kind: 'pair', kicker: 'Education', title, name: title, sub: own ? '' : e.institution, subUrl: own ? '' : e.url, url: own ? e.url : '', years: period(e.startDate, e.endDate), voices: [title, e.institution] }
    }
    const kept = education.length > KEEP ? education.slice(0, KEEP - 1) : education
    kept.forEach((e) => add(course(e)))
    if (education.length > kept.length) add(gathered('education', education.slice(kept.length).map(course), 'courses'))
  }

  if (on('also')) {
    const likes = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
    if (extras.outside || likes.length) add({ part: 'also', kicker: 'Also', title: 'Outside work', blocks: [...P(extras.outside), ...KEYS(likes)], voices: [(extras.outside || likes.join(' ')).split(/\s+/).slice(0, 4).join(' ')] })
    if (extras.next) add({ part: 'also', kicker: 'Also', title: 'What comes next', blocks: P(extras.next), voices: [extras.next.split(/\s+/).slice(0, 4).join(' ')] })
  }

  if (on('contact')) {
    const links = []
    if (basics.email) links.push({ kind: 'link', label: 'Email', text: basics.email, href: `mailto:${basics.email}` })
    if (basics.url) links.push({ kind: 'link', label: 'Website', text: plainUrl(basics.url), href: basics.url })
    for (const p of basics.profiles) links.push({ kind: 'link', label: p.network, text: p.username || plainUrl(p.url), href: p.url })
    if (links.length) add({ part: 'contact', kind: 'label', kicker: 'Contact', title: basics.name, name: 'contact', sub: where, blocks: links, voices: [basics.name] })
  }

  const all = [basics.name, basics.label, basics.summary, ...work.map((w) => w.position + w.name)].join(' ')
  return { name: basics.name, sentence, notes, rtl: isRtl(all) }
}

// a text of at most `max` words, and the rest: cut after a sentence if one ends late enough, else after a word
function cut(text, max) {
  const parts = text.split(/(?<=[.!?。！？؟।])\s+|(?<=[。！？])/u)
  let head = ''
  let i = 0
  for (; i < parts.length; i++) {
    const next = head ? `${head} ${parts[i]}` : parts[i]
    if (count(next) > max) break
    head = next
  }
  if (head && count(head) >= max * 0.5) return [head, parts.slice(i).join(' ')]
  const words = text.split(/\s+/)
  if (words.length > 1 && count(words[0]) <= max) {
    let n = 1
    while (n < words.length && count(words.slice(0, n + 1).join(' ')) <= max) n++
    return [words.slice(0, n).join(' '), words.slice(n).join(' ')]
  }
  const signs = [...text]
  return [signs.slice(0, max * 2).join(''), signs.slice(max * 2).join('')]
}

// Cut every note into bars of at most `limitOf(note)` words, every flight of skills into `steps`, every label into `links`.
export function bars(notes, limitOf, steps, links) {
  const out = []
  const push = (note, part, n) => out.push({ ...note, ...part, note, turn: n, key: n ? `${note.id}--${n + 1}` : note.id })
  for (const note of notes) {
    if (note.kind === 'stair') {
      const flights = Math.ceil(note.steps.length / steps)
      const each = Math.ceil(note.steps.length / flights)
      for (let n = 0; n < flights; n++) push(note, { steps: note.steps.slice(n * each, (n + 1) * each) }, n)
      continue
    }
    const limit = limitOf(note)
    const pages = [[]]
    let left = limit
    for (const block of note.blocks) {
      if (block.kind === 'link') {
        if (pages[pages.length - 1].length >= links) pages.push([])
        pages[pages.length - 1].push(block)
        continue
      }
      let rest = block.text
      while (rest) {
        const words = count(rest)
        if (words <= left) {
          pages[pages.length - 1].push({ ...block, text: rest })
          left -= words
          break
        }
        if (left < Math.min(12, limit * 0.4)) {
          pages.push([])
          left = limit
          continue
        }
        const [head, tail] = cut(rest, left)
        pages[pages.length - 1].push({ ...block, text: head })
        rest = tail
        if (rest) {
          pages.push([])
          left = limit
        }
      }
    }
    pages.forEach((blocks, n) => push(note, { blocks }, n))
  }
  return out
}
