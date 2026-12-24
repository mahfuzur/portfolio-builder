// Turns a résumé into the paper's copy: a list of pieces, each with an id that is its address
// on the page. Nothing here measures or draws; see fit.js and impose.js for that.
import { host, paragraphs, period, place, plainUrl, slugify } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'notes', 'education', 'skills', 'contact']
const FULL = 24 // reports set in full, three to a panel; what is over goes to the back issues
const LINE = 28 // characters in one line of a sideways headline
const ACROSS = 2 // projects printed across one job

const words = (text) => String(text || '').split(/\s+/).filter(Boolean)
const has = (text, part) => {
  const plain = (t) => ` ${slugify(t).replace(/-/g, ' ')} `
  return plain(part).trim().length > 3 && plain(text).includes(plain(part))
}

// True when the first letter that has a direction runs right to left.
export const isRtl = (text) => {
  const m = String(text || '').match(/[\p{L}]/u)
  return Boolean(m && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(m[0]))
}

// "Tidewater Parks Trust" -> lines of at most 28 characters. A longer single word keeps its line.
export function headlineLines(text) {
  const lines = []
  for (const w of words(text)) {
    const last = lines[lines.length - 1]
    if (last !== undefined && `${last} ${w}`.length <= LINE) lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  return lines
}

// The first sentence, and the rest. Short text is all first sentence.
function openers(text) {
  const t = text.trim()
  if (t.length <= 150) return [t, '']
  const m = t.match(/^[\s\S]{20,220}?[.!?。؟](?=\s)/)
  return m ? [m[0], t.slice(m[0].length).trim()] : ['', t]
}

// Months since year 0, so that dates of different exactness can be compared.
const month = (date, end) => {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}

// The job a project belongs to: the one whose text names it, or the only one whose years hold it.
// Anything less certain than that stays untagged.
function jobOf(p, jobs) {
  const named = jobs.find((j) => has([j.summary, ...j.highlights].join(' . '), p.name) || has([p.description, ...p.highlights, ...p.keywords].join(' . '), j.name))
  if (named) return { job: named, why: 'named' }
  const from = month(p.startDate)
  const to = month(p.endDate || p.startDate, true)
  if (from === null) return null
  const within = jobs.filter((j) => j.startDate && from >= month(j.startDate) - (p.startDate.length === 4 ? 11 : 0) && to <= (j.endDate ? month(j.endDate, true) : Infinity))
  return within.length === 1 ? { job: within[0], why: 'years' } : null
}

export function copy(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)

  const used = new Set(['name', 'editorial', 'index', 'imprint', 'read', 'sheet'])
  const idFor = (text, fallback) => {
    const base = slugify(text) || fallback
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    return id
  }

  // how many of each are set in full
  const nJobs = on('work') ? work.length : 0
  const nProjects = on('projects') ? projects.length : 0
  let jobsFull = nJobs
  let projectsFull = nProjects
  if (nJobs + nProjects > FULL) {
    projectsFull = Math.min(nProjects, Math.max(12, FULL - nJobs))
    jobsFull = Math.min(nJobs, FULL - projectsFull)
    // a back-issues list of one or two would look like a mistake
    if (nJobs > jobsFull && nJobs - jobsFull < 3) jobsFull = nJobs - 3
  }

  const jobs = work.slice(0, jobsFull).map((w, i) => {
    const [lede, rest] = openers(w.summary)
    return {
      ...w,
      kind: 'job',
      id: idFor(w.name, `report-${i + 1}`),
      title: w.name,
      no: i + 1,
      when: period(w.startDate, w.endDate),
      lines: headlineLines(w.name),
      lede,
      rest: paragraphs(rest),
      rich: Boolean(w.summary || w.highlights.length),
      rtl: isRtl(w.name),
      across: [],
    }
  })
  const notes = projects.slice(0, projectsFull).map((p, i) => {
    const [lede, rest] = openers(p.description)
    return {
      ...p,
      kind: 'project',
      id: idFor(p.name, `note-${i + 1}`),
      title: p.name,
      no: i + 1,
      when: period(p.startDate, p.endDate),
      text: [lede, ...paragraphs(rest)].filter(Boolean),
      rtl: isRtl(p.name),
    }
  })
  for (const p of notes) {
    const tag = jobOf(p, jobs)
    if (!tag || tag.job.across.length >= ACROSS) continue
    tag.job.across.push(p.id)
    p.over = tag.job.id
    p.overWhy = tag.why === 'named' ? `See ${tag.job.name}` : `Same years as ${tag.job.name}`
  }

  const back = [
    ...work.slice(jobsFull, nJobs).map((w) => ({ title: w.name, text: w.position, when: period(w.startDate, w.endDate) })),
    ...projects.slice(projectsFull, nProjects).map((p) => ({ title: p.name, text: '', when: period(p.startDate, p.endDate) })),
  ]

  // the sentence under the name: the plainest true thing the résumé can say
  const where = place(basics.location)
  const first = on('work') ? work[0] : null
  // the joining word is English, so it only joins Latin text
  const latin = (t) => !/[^\u0000-\u024f\u1e00-\u20ff]/.test(t)
  const joined = (a, word, b) => (a && b ? `${a}${latin(a + b) ? ` ${word} ` : ' · '}${b}` : a || b)
  const plain = basics.label
    ? joined(basics.label, 'in', where)
    : first?.position
      ? joined(first.position, 'at', first.name)
      : where
  const sentence = plain ? plain.replace(/[.\s]+$/, '') + '.' : ''

  const summary = paragraphs(basics.summary)
  const editorial = on('about') && (summary.length || extras.why) ? { lead: summary[0] || '', more: summary.slice(1), why: paragraphs(extras.why) } : null

  const outside = extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ') + '.'] : []
  const side = extras.sideProject
  const briefs = on('notes')
    ? [
        extras.how && { id: idFor('how-the-work-is-done'), look: 'method', title: 'How the work is done', text: paragraphs(extras.how) },
        side.name && { id: idFor('on-the-side'), look: 'side', title: 'On the side', name: side.name, text: paragraphs(side.description), url: side.url },
        outside.length && { id: idFor('off-duty'), look: 'off', title: 'Off duty', text: outside },
        extras.next && { id: idFor('tomorrow'), look: 'next', title: 'Tomorrow', text: paragraphs(extras.next) },
      ].filter(Boolean)
    : []

  const schools = on('education')
    ? education.map((e) => ({
        what: [e.studyType, e.area].filter(Boolean).join(' in '),
        where: e.institution,
        when: period(e.startDate, e.endDate),
        url: e.url,
      }))
    : []

  const contact = on('contact')
    ? [
        basics.email && { label: 'Letters', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  return {
    name: basics.name,
    rtl: isRtl(basics.name),
    sentence,
    where,
    editorial,
    jobs,
    projects: notes,
    back: back.length ? { id: idFor('back-issues'), items: back } : null,
    briefs,
    education: schools.length ? { id: idFor('corrections'), items: schools } : null,
    skills: on('skills') ? skills : [],
    contact,
    // panels, by the brief's rule: one for the name, one for every three reports, one for each other part
    panels: Math.min(
      12,
      1 + (editorial ? 1 : 0) + Math.ceil((jobs.length + notes.length) / 3) + (back.length ? 1 : 0) + (briefs.length || schools.length ? 1 : 0) + (contact.length ? 1 : 0)
    ),
  }
}

