// Turns a résumé into the panels of the hallway. A part with nothing in it gets no panel.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { letterName } from './letters'

export const KEYS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const PLANT = { about: 'iris', experience: 'wisteria', projects: 'poppy', skills: 'honesty', education: 'ginkgo', contact: 'laurel' }
const FIT = 6 // jobs one panel holds before the work is hung as two

const isRtl = (t) => {
  const letters = String(t).match(/\p{L}/gu) || []
  return letters.filter((c) => /[\u0590-\u08ff\ufb1d-\ufefc]/.test(c)).length > letters.length / 2
}

// the opening sentence, and whatever follows it
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^([\s\S]+?[.!?。！？۔।])(?:\s+|$)([\s\S]*)$/u)
  if (!m) return [first, rest]
  return [m[1], [m[2], ...rest].filter(Boolean)]
}

const years = (jobs) => {
  const dated = jobs.filter((j) => j.startDate || j.endDate)
  if (dated.length < jobs.length) return ''
  const first = dated[dated.length - 1]
  return period(first.startDate || first.endDate, dated.some((j) => !j.endDate) ? '' : dated[0].endDate)
}

export function hang(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : KEYS
  const has = (k) => wanted.includes(k)
  const title = (k) => (typeof settings?.titles?.[k] === 'string' && settings.titles[k].trim()) || TITLES[k]

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const groups = skills.map((g) => (g.keywords.length ? { name: g.name, items: g.keywords } : { name: '', items: [g.name] })).filter((g) => g.items.some(Boolean))
  const side = extras.sideProject.name ? extras.sideProject : null

  const shown = {
    experience: has('experience') && work.length > 0,
    projects: has('projects') && (projects.length > 0 || Boolean(side)),
    skills: has('skills') && groups.length > 0,
    education: has('education') && education.length > 0,
    contact: has('contact') && links.length > 0,
  }

  const panels = []
  const about = has('about')
  // a sentence whose own panel is not hung is read out in the first one
  let [sentence, rest] = about ? opening(basics.summary) : ['', []]
  const why = about ? paragraphs(extras.why) : []
  if (about && !sentence && why.length) {
    const [s, r] = opening(why.shift())
    sentence = s
    why.unshift(...r)
  }
  panels.push({
    id: 'about',
    kind: 'about',
    title: basics.name,
    lettering: letterName(basics.name),
    label: about ? basics.label : '',
    place: about ? place(basics.location) : '',
    sentence,
    paras: [...rest, ...why],
    asides: about
      ? [
          !shown.skills && extras.how && { name: 'How I work', text: extras.how },
          (extras.outside || interests.length > 0) && { name: 'Outside work', text: extras.outside || interests.map((i) => i.name).join(', ') },
          !shown.contact && extras.next && { name: 'What comes next', text: extras.next },
        ].filter(Boolean)
      : [],
  })

  // a name and nothing else: the halo hangs in a panel with no window for words
  const first = panels[0]
  first.bare = !(first.label || first.place || first.sentence || first.paras.length || first.asides.length)

  if (shown.experience) {
    const jobs = work.map((w) => ({ ...w, when: period(w.startDate, w.endDate) }))
    const name = title('experience')
    if (jobs.length <= FIT) panels.push({ id: 'experience', kind: 'experience', title: name, jobs })
    else {
      const half = Math.ceil(jobs.length / 2)
      ;[jobs.slice(0, half), jobs.slice(half)].forEach((part, i) => {
        const span = years(part)
        panels.push({ id: i ? 'earlier-experience' : 'experience', kind: 'experience', title: span || name, over: span ? name : i ? 'Earlier' : 'Recent', spoken: span ? `${name}, ${span}` : `${name}, ${i ? 'earlier' : 'recent'}`, jobs: part })
      })
    }
  }
  if (shown.projects) panels.push({ id: 'projects', kind: 'projects', title: title('projects'), side, projects: projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate), text: p.description || p.highlights[0] || '' })) })
  if (shown.skills) panels.push({ id: 'skills', kind: 'skills', title: title('skills'), groups, how: extras.how })
  if (shown.education)
    panels.push({
      id: 'education',
      kind: 'education',
      title: title('education'),
      studies: education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: degree || e.institution, by: degree ? e.institution : '', url: e.url, when: period(e.startDate, e.endDate) }
      }),
    })
  if (shown.contact) panels.push({ id: 'contact', kind: 'contact', title: title('contact'), next: extras.next, links })

  return { panels: panels.map((p) => ({ ...p, plant: PLANT[p.kind] })), rtl: isRtl(basics.name + basics.label + basics.summary) }
}
