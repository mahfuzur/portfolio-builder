// Turns a résumé into the things on the wall: pieces, stencils, paste-ups, tags and stickers, in the order they are met.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const SINGLE = 16 // more jobs than this and the earliest share one wide stencil
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

// the first sentence, and what is left
function lead(text) {
  const [first = '', ...more] = paragraphs(text)
  const cut = first.match(/^.*?[.!?。！？](?=\s|$)/s)?.[0] || first
  return [cut, [first.slice(cut.length).trim(), ...more].filter(Boolean)]
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const items = Object.fromEntries(SECTIONS.map((k) => [k, []]))

  // ---- about: the sentence on a poster, the job title and town as the first stencil, the interests as tags
  const [sentence, rest] = lead(basics.summary)
  const town = place(basics.location)
  if (on('about')) {
    if (sentence) items.about.push({ id: 'sentence', kind: 'poster', look: 'sun', big: true, text: [sentence] })
    if (basics.label || town) items.about.push({ id: 'label', kind: 'stencil', look: 'label', say: [basics.label, town].filter(Boolean).join(', '), title: basics.label || town, sub: basics.label ? town : '' })
    if (interests.length) items.about.push({ id: 'interests', kind: 'tags', tone: 0, name: '', tags: interests.map((i) => i.name).filter(Boolean) })
    if (rest.length) items.about.push({ id: 'rest', kind: 'poster', look: 'waves', text: rest })
    if (extras.why) items.about.push({ id: 'why', kind: 'poster', look: 'rays', title: 'Why', text: paragraphs(extras.why) })
  }

  // ---- experience: oldest furthest from the present, which is where a visitor meets it first
  if (on('experience')) {
    const jobs = work.map((w, i) => ({ ...w, id: `job-${i}`, when: period(w.startDate, w.endDate) })).reverse()
    const early = jobs.length > SINGLE ? jobs.splice(0, jobs.length - SINGLE + 1) : []
    if (early.length) items.experience.push({ id: 'early', kind: 'stencil', look: 'wide', say: `The first ${early.length} jobs`, rows: early.map((j) => ({ when: j.when, title: [j.position, j.name].filter(Boolean).join(', ') })) })
    for (const j of jobs)
      items.experience.push({ id: j.id, kind: 'stencil', look: 'job', say: [j.position, j.name].filter(Boolean).join(', ') || j.when, when: j.when, title: j.position || j.name, sub: j.position ? j.name : '', url: j.url, text: paragraphs(j.summary), points: j.highlights })
  }

  if (on('projects'))
    projects.forEach((p, i) =>
      items.projects.push({ id: `project-${i}`, kind: 'stencil', look: 'square', say: p.name, when: period(p.startDate, p.endDate), title: p.name, text: paragraphs(p.description), points: p.highlights, words: p.keywords, url: p.url, link: p.url ? plainUrl(p.url) : '' })
    )

  if (on('skills'))
    skills.forEach((k, i) => (k.name || k.keywords.length) && items.skills.push({ id: `skill-${i}`, kind: 'tags', tone: i % 4, name: k.keywords.length ? k.name : '', tags: k.keywords.length ? k.keywords : [k.name] }))

  if (on('education'))
    education.forEach((e, i) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      items.education.push({ id: `school-${i}`, kind: 'stencil', look: 'plaque', say: [degree, e.institution].filter(Boolean).join(', '), when: period(e.startDate, e.endDate), title: degree || e.institution, sub: degree ? e.institution : '', url: e.url })
    })

  if (on('contact')) {
    const links = [
      basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
      basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
      ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
    ].filter(Boolean)
    links.forEach((l, i) => items.contact.push({ id: `link-${i}`, kind: 'sticker', shape: i % 4, ...l }))
  }

  // ---- the other paste-ups hang where they belong, or by the name when that stretch was never built
  const side = extras.sideProject
  const hang = (home, item) => on('about') && items[items[home].length ? home : 'about'].push({ kind: 'poster', ...item })
  if (extras.how) hang('experience', { id: 'how', look: 'steps', title: 'How I work', text: paragraphs(extras.how) })
  if (side.name || side.description) hang('projects', { id: 'side', look: 'rings', title: 'On the side', name: side.name, text: paragraphs(side.description), url: side.url, link: side.url ? plainUrl(side.url) : '' })
  if (extras.outside) hang('skills', { id: 'outside', look: 'waves', title: 'Away from work', text: paragraphs(extras.outside) })
  if (extras.next) hang('contact', { id: 'next', look: 'arrow', title: 'What next', text: paragraphs(extras.next) })

  const sections = SECTIONS.filter((k) => k === 'about' || items[k].length).map((k) => ({ id: k, title: TITLES[k] || '', nav: k === 'about' ? 'About' : TITLES[k], items: items[k] }))
  const turned = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && RTL.test(basics.name))
  return { name: basics.name, sections, items: sections.flatMap((x) => x.items), rtl: turned }
}
