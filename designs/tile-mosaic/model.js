import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const LABELS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }

const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/
// scripts whose letters must not be spaced apart
export const joined = (text) => /[\u0590-\u1CFF\u2E80-\uFAFF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(text)

const firstSentence = (text) => {
  const p = paragraphs(text)[0] || ''
  const hit = p.match(/^[\s\S]*?[.!?。！？؟](?=\s|$)/)
  return (hit ? hit[0] : p).trim()
}

// Turns a résumé into what the wall can say. A part with nothing in it gets no medallion.
export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const outside = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')

  const notes = [
    ['Why', extras.why],
    ['How I work', extras.how],
    ['Outside work', outside],
    ['Next', extras.next],
  ]
    .map(([title, text]) => ({ title, text: paragraphs(text) }))
    .filter((n) => n.text.length)
  const side = extras.sideProject
  if (side.name || side.description) notes.push({ title: 'On the side', name: side.name, url: side.url, text: paragraphs(side.description) })

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    where: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
  }))
  const schools = education.map((e) => ({
    title: degree(e) || e.institution,
    where: degree(e) ? e.institution : '',
    url: e.url,
    when: period(e.startDate, e.endDate),
    text: [],
    points: [],
  }))
  const works = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate), text: paragraphs(p.description) }))
  const areas = skills
    .map((k) => ({ name: k.keywords.length ? k.name : '', tiles: k.keywords.length ? k.keywords : [k.name] }))
    .filter((k) => k.tiles.some(Boolean))
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const about = paragraphs(basics.summary)
  const where = place(basics.location)
  const has = {
    about: about.length + notes.length > 0,
    experience: jobs.length > 0,
    projects: works.length > 0,
    skills: areas.length > 0,
    education: schools.length > 0,
    contact: links.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const labels = Object.fromEntries(
    SECTIONS.map((k) => [k, typeof settings?.labels?.[k] === 'string' && settings.labels[k].trim() ? settings.labels[k].trim() : LABELS[k]])
  )

  const sentence = firstSentence(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  return {
    name: basics.name,
    line: (sentence.length <= 150 && sentence) || basics.label || latest || sentence || where,
    role: [basics.label, where].filter(Boolean),
    rtl: RTL.test(basics.name) || RTL.test(basics.summary),
    sections: [...new Set(wanted)].filter((k) => has[k]),
    labels,
    about,
    notes,
    jobs,
    schools,
    works,
    areas,
    links,
    where,
  }
}
