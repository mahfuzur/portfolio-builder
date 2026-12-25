// What the résumé puts on show: the rooms, the numbered stops in them, and every label, cut into
// the short lines the guide reads. No drawing and no positions here; building.js puts it up.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format.js'

export const LABEL = 80 // words on a label before it asks to be read on
const MOST = 6 // stops in one room

const CJK = /[\u2e80-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g

// How long a text takes to say, in words. Scripts written without spaces count two signs as a word.
export function words(text) {
  const signs = (text.match(CJK) || []).length
  return text.replace(CJK, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length + signs / 2
}

// A text as sentences, each a list of short lines. Joined up again they are the text, letter for letter.
function sentences(text) {
  const tokens = (text.match(/\S+\s*/g) || []).flatMap((t) => (t.match(CJK) || []).length > 20 ? t.match(/[^。！？、，]{1,24}[。！？、，]?/g) || [t] : [t])
  const out = []
  let sentence = []
  let line = ''
  const endLine = () => {
    if (line) sentence.push(line)
    line = ''
  }
  tokens.forEach((t, i) => {
    line += t
    const bare = t.trim()
    const n = words(line)
    if (/[.!?。！？؟…]["'”’)]*$/.test(bare)) {
      endLine()
      out.push(sentence)
      sentence = []
    } else if ((/[,;:、，،]$/.test(bare) && n >= 6) || (n >= 12 && i < tokens.length - 3)) endLine()
  })
  endLine()
  if (sentence.length) out.push(sentence)
  return out
}

// Blocks of text become pages of at most LABEL words, broken between sentences (inside one only when it is longer than a page).
function paginate(blocks) {
  const pages = [[]]
  let used = 0
  for (const { li, text } of blocks) {
    let open = null
    const units = sentences(text).flatMap((s) => (words(s.join('')) > LABEL ? s.map((l) => [l]) : [s]))
    for (const unit of units) {
      const n = words(unit.join(''))
      if (used && used + n > LABEL) {
        pages.push([])
        used = 0
        open = null
      }
      if (!open) pages[pages.length - 1].push((open = { li, lines: [] }))
      open.lines.push(...unit)
      used += n
    }
  }
  return pages.filter((p) => p.length)
}

const p = (text) => paragraphs(text).map((t) => ({ text: t.replace(/\s+/g, ' ') }))
const li = (items) => items.map((t) => ({ li: true, text: t.replace(/\s+/g, ' ') }))

// One stop for each thing; when there are more than fit, the last stop lists what is left.
function capped(things, room, toStop, toLine, rest) {
  if (things.length <= room) return things.map(toStop)
  return [...things.slice(0, room - 1).map(toStop), rest(things.slice(room - 1).map(toLine))]
}

// Months since year 0; a bare year begins in January and ends in December.
const month = (date, end) => {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m || (end ? 12 : 1))
}

// The job a project belongs to, going only by what the résumé says: one names the other,
// or else the job whose dates it shares most of. Neither: no job, and nothing is guessed.
function jobOf(project, work) {
  const has = (text, name) => name.length > 3 && text.toLowerCase().includes(name.toLowerCase())
  const said = work.findIndex((j) => has([j.summary, ...j.highlights].join('\n'), project.name) || has([project.description, ...project.highlights].join('\n'), j.name))
  if (said >= 0) return said
  const from = month(project.startDate || project.endDate)
  if (from === null) return -1
  const to = project.endDate ? month(project.endDate, true) : project.startDate ? Infinity : from
  let best = -1
  let most = 0
  work.forEach((j, i) => {
    const a = month(j.startDate)
    if (a === null) return
    const shared = Math.min(to, month(j.endDate, true) ?? 1e6) - Math.max(from, a) + 1
    if (shared > most) {
      most = shared
      best = i
    }
  })
  return best
}

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'outside', 'next', 'contact']

export function exhibits(resume, settings) {
  const { basics, skills, education, interests, extras } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS)
  const work = on.has('experience') ? resume.work : []
  const projects = on.has('projects') ? resume.projects : []
  const where = place(basics.location)

  const about = on.has('about')
  const hall = {
    kind: 'hall',
    wing: 'hall',
    name: 'Entrance hall',
    stops: [
      { title: basics.name, sub: [basics.label, where].filter(Boolean).join(' · '), body: about ? p(basics.summary) : [], brief: 'Introduction' },
      about && extras.why && { title: 'Why this work', body: p(extras.why) },
      about && extras.how && { title: 'How I work', body: p(extras.how) },
    ].filter(Boolean),
  }

  const jobs = work.map((j) => {
    const sub = [j.position, period(j.startDate, j.endDate)].filter(Boolean).join(' · ')
    return {
      kind: 'job',
      wing: 'gallery',
      name: j.name,
      attached: [],
      stops: [
        { title: j.name, sub, body: p(j.summary), link: j.url, brief: j.position || 'About this gallery' },
        ...capped(
          j.highlights,
          MOST - 1,
          (h) => ({ title: j.name, sub: j.position, body: p(h), brief: h, work: true }),
          (h) => h,
          (left) => ({ title: j.name, sub: 'Further works in this room', body: li(left), brief: 'Further works in this room', work: true })
        ),
      ],
    }
  })

  const loose = []
  for (const x of projects) {
    const i = jobOf(x, work)
    const room = {
      kind: 'project',
      wing: 'exhibition',
      name: x.name,
      frames: Math.min(x.highlights.length, 4),
      stops: [
        {
          title: x.name,
          sub: period(x.startDate, x.endDate),
          body: [...p(x.description), ...li(x.highlights)],
          tags: x.keywords,
          link: x.url,
          note: i >= 0 ? `Opens off the ${work[i].name} gallery` : '',
          brief: 'About this room',
        },
      ],
    }
    if (i >= 0) jobs[i].attached.push(room)
    else loose.push(room)
  }
  const side = extras.sideProject
  if (on.has('projects') && side.name)
    loose.push({ kind: 'project', wing: 'exhibition', name: side.name, stops: [{ title: side.name, sub: 'Side project', body: p(side.description), link: side.url, brief: 'Side project' }] })
  if (on.has('next') && extras.next)
    loose.push({ kind: 'next', wing: 'shut', name: 'In preparation', stops: [{ title: 'In preparation', sub: 'What I want to do next', body: p(extras.next), brief: 'What I want to do next' }] })

  const schools = on.has('education') ? education : []
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
  const founders = schools.length > 0 && {
    kind: 'founders',
    wing: 'gallery',
    name: 'Founders’ room',
    stops: capped(
      schools,
      MOST,
      (e) => ({ title: e.institution, sub: period(e.startDate, e.endDate), body: p(degree(e)), link: e.url, brief: e.institution }),
      (e) => [e.institution, degree(e), period(e.startDate, e.endDate)].filter(Boolean).join(', '),
      (left) => ({ title: 'Founders’ room', sub: 'Further schools', body: li(left), brief: 'Further schools' })
    ),
  }

  const groups = on.has('skills') ? skills : []
  const study = groups.length > 0 && {
    kind: 'study',
    wing: 'study',
    name: 'Study collection',
    stops: capped(
      groups,
      MOST,
      (g) => ({ title: g.name, sub: 'Study collection', body: li(g.keywords), brief: g.name, held: g.keywords.length }),
      (g) => (g.keywords.length ? `${g.name}: ${g.keywords.join(', ')}` : g.name),
      (left) => ({ title: 'Study collection', sub: 'Further cases', body: li(left), brief: 'Further cases', held: left.length })
    ),
  }

  const aside = extras.outside ? p(extras.outside) : li(interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')))
  const forecourt = on.has('outside') && aside.length > 0 && { kind: 'forecourt', wing: 'outdoors', name: 'Forecourt', stops: [{ title: 'Outside work', body: aside, brief: 'Outside work' }] }

  const links = !on.has('contact')
    ? []
    : [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((x) => ({ label: x.network || host(x.url), text: x.username || plainUrl(x.url), href: x.url })),
      ].filter(Boolean)
  const desk = links.length > 0 && { title: 'Information desk', sub: where, body: [], links, brief: 'Information desk' }

  for (const room of [hall, ...jobs, ...jobs.flatMap((j) => j.attached), ...loose, founders, study, forecourt].filter(Boolean)) for (const s of room.stops) s.pages = paginate(s.body)
  if (desk) desk.pages = []

  // one sentence to print beside the entrance
  const first = sentences((paragraphs(basics.summary)[0] || '').replace(/\s+/g, ' ')).map((s) => s.join('').trim())[0] || ''
  const intro = about && first.length <= 170 ? first : ''

  const sample = [basics.name, basics.label, basics.summary].join(' ')
  const rtl = (sample.match(/[\u0590-\u08ff\ufb1d-\ufeff]/g) || []).length > (sample.match(/\p{Script=Latin}/gu) || []).length
  return { hall, jobs, loose, founders, study, forecourt, desk, intro, rtl, name: basics.name, label: [basics.label, where].filter(Boolean).join(' · ') }
}
