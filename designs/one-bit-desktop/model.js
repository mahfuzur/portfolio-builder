// Turns a résumé into the files on the desktop. A part with nothing in it makes no file.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { SHAPE_COUNT, numbers } from './solids'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`

// "Linnea Okafor" -> "LO"
function initials(name) {
  const words = name.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  const first = (w) => (w.match(/[\p{L}\p{N}]\p{M}*/u) || [''])[0].toLocaleUpperCase()
  if (!words.length) return '•'
  return words.length > 1 && !/[\u3040-\u9fff\uac00-\ud7af]/.test(name) ? first(words[0]) + first(words[words.length - 1]) : first(words[0])
}

// the opening sentence of the summary, for the note
function opening(summary) {
  const p = paragraphs(summary)[0] || ''
  const m = p.match(/^[\s\S]{12,}?[.!?。！？](?=\s|$)/)
  return m ? m[0] : p
}

export function readFiles(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const show = (k) => wanted.includes(k)
  const files = {}
  const desk = [] // what stands on the desktop, in order
  const add = (f, top) => {
    files[f.id] = f
    if (top) desk.push(f.id)
    return f.id
  }

  // every distinct keyword owns one solid, in order of first appearance
  const shapes = new Map()
  for (const p of projects) for (const k of p.keywords) if (!shapes.has(k.toLowerCase())) shapes.set(k.toLowerCase(), shapes.size % SHAPE_COUNT)
  const shapeOf = (k) => shapes.get(k.toLowerCase())
  const madeUp = (seed, n) => {
    const next = numbers(seed)
    const start = Math.floor(next() * SHAPE_COUNT)
    return Array.from({ length: n }, (_, i) => (start + i * 5) % SHAPE_COUNT)
  }

  if (show('experience') && work.length)
    add(
      {
        id: 'experience',
        kind: 'folder',
        icon: 'experience',
        title: 'Experience',
        count: many(work.length, 'job', 'jobs'),
        columns: ['Role', 'Year'],
        items: work.map((w, i) => {
          const name = w.position || w.name
          return add({
            id: `job-${i + 1}`,
            kind: 'job',
            icon: 'job',
            parent: 'experience',
            place: [i + 1, work.length],
            name,
            year: year(w.startDate) || year(w.endDate),
            title: [name, year(w.startDate) || year(w.endDate)].filter(Boolean).join(', '),
            under: w.position ? w.name : '',
            url: w.url,
            when: period(w.startDate, w.endDate),
            from: w.startDate,
            to: w.endDate,
            text: paragraphs(w.summary),
            points: w.highlights,
          })
        }),
      },
      true
    )

  const side = extras.sideProject
  if (show('projects') && (projects.length || side.name)) {
    const total = projects.length + (side.name ? 1 : 0)
    const items = projects.map((p, i) => {
      const drawn = [...new Set(p.keywords.map(shapeOf))].slice(0, 4)
      const id = `project-${i + 1}`
      return add({
        id,
        kind: 'project',
        icon: 'project',
        parent: 'projects',
        place: [i + 1, total],
        name: p.name,
        year: year(p.startDate) || year(p.endDate),
        title: p.name,
        // without an end nothing says whether it still goes on, so only the year it began is given
        when: p.endDate ? period(p.startDate, p.endDate) : year(p.startDate),
        from: p.startDate,
        to: p.endDate || p.startDate,
        solids: drawn.length ? drawn : madeUp(`${p.name} ${i}`, 1 + (i % 3)),
        keys: p.keywords.map((k) => [k, shapeOf(k)]),
        text: paragraphs(p.description),
        points: p.highlights,
        url: p.url,
      })
    })
    if (side.name)
      items.push(
        add({
          id: 'side',
          kind: 'project',
          icon: 'side',
          parent: 'projects',
          place: [total, total],
          name: side.name,
          year: '',
          title: side.name,
          when: '',
          tag: 'On the side',
          solids: madeUp(side.name, 2),
          keys: [],
          text: paragraphs(side.description),
          points: [],
          url: side.url,
        })
      )
    add({ id: 'projects', kind: 'folder', icon: 'projects', title: 'Projects', count: many(total, 'project', 'projects'), columns: ['Name', 'Year'], items }, true)
  }

  const likes = extras.outside ? [] : interests
  const parts = [
    { head: '', text: paragraphs(basics.summary) },
    { head: 'Why I do this', text: paragraphs(extras.why) },
    { head: 'How I work', text: paragraphs(extras.how) },
    {
      head: 'Outside work',
      text: paragraphs(extras.outside),
      points: likes.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name)),
    },
    { head: 'What comes next', text: paragraphs(extras.next) },
  ].filter((p) => p.text.length || p.points?.length)
  if (show('about') && parts.length) add({ id: 'about', kind: 'about', icon: 'about', title: 'About', parts }, true)

  if (show('skills') && skills.length) add({ id: 'skills', kind: 'skills', icon: 'skills', title: 'Skills', areas: skills }, true)

  if (show('education') && education.length)
    add(
      {
        id: 'education',
        kind: 'education',
        icon: 'education',
        title: 'Education',
        person: basics.name,
        papers: education.map((e) => {
          const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
          return { head: degree || e.institution, under: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
        }),
      },
      true
    )

  const where = place(basics.location)
  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)
  if (show('contact') && links.length) add({ id: 'contact', kind: 'contact', icon: 'contact', title: 'Contact', person: basics.name, label: basics.label, where, links }, true)

  const drawn = [...new Set(shapes.values())].slice(0, 6)
  const papers = (files.experience?.items.length || 0) + (files.projects?.items.length || 0)
  files.note = {
    id: 'note',
    kind: 'note',
    title: 'A note',
    name: basics.name,
    label: basics.label,
    where,
    image: basics.image,
    line: show('about') ? opening(basics.summary) : '',
    solids: drawn.length > 2 ? drawn : [...drawn, ...madeUp(basics.name, 6).filter((s) => !drawn.includes(s))].slice(0, 5),
    first: desk.map((id) => files[id]).find((f) => f.kind === 'folder')?.title || files[desk[0]]?.title || '',
    compare: papers > 1,
  }

  // the years every job and project is measured against
  const spans = [...work, ...projects].filter((x) => x.startDate)
  const years = spans.length ? { from: Math.min(...spans.map((x) => +year(x.startDate))), to: Math.max(...spans.map((x) => +year(x.endDate || x.startDate))), open: work.some((x) => x.startDate && !x.endDate) } : null

  return { files, desk, years, name: basics.name, label: basics.label, initials: initials(basics.name), rtl: RTL.test(basics.name) }
}

// "about" first, then the rest in the order they stand on the desktop: the reading order of the plain list
export const readingOrder = (m) => [...m.desk].sort((a, b) => SECTIONS.indexOf(a) - SECTIONS.indexOf(b))
