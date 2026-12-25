// Turns a résumé into volumes on a shelf. Everything a book says comes from the résumé; its
// thickness comes from how much there is to read and its height from a hash of its title.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { cut, direction, ems, firstSentence, lines, nameLines, stands } from './lettering'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const LABELS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const SINGLES = 20 // projects with a volume of their own; the later ones share a box
const THIN = 44
const THICK = 96

const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h >>> 0) / 4294967296
}
const letters = (...parts) => parts.flat().join(' ').length
const low = (text) => String(text || '').toLowerCase()

// Is this name written out, as whole words, in that text?
function names(text, name) {
  const needle = low(name).trim()
  if (Array.from(needle).length < 3) return false
  const at = low(text).indexOf(needle)
  if (at < 0) return false
  const edge = (c) => !c || !/[\p{L}\p{N}]/u.test(c)
  return edge(low(text)[at - 1]) && edge(low(text)[at + needle.length])
}

const months = (date, end) => {
  if (!date) return null
  const [y, m] = String(date).split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}
function shared(p, w) {
  if (!p.startDate && !p.endDate) return 0
  if (!w.startDate) return 0
  const from = Math.max(months(p.startDate || p.endDate), months(w.startDate))
  const to = Math.min(months(p.endDate, true) ?? 120000, months(w.endDate, true) ?? 120000)
  return Math.max(0, to - from + 1)
}

// The job a project is shelved with: the one the owner names in settings, or one whose text
// names the project (or the other way round), or else the one that shares most of its months.
// `sure` is false for the last kind, and the page then says no more than where it is shelved.
function jobOf(p, work, belongs) {
  const told = belongs && typeof belongs === 'object' ? belongs[p.name] : null
  if (told) {
    const i = work.findIndex((w) => low(w.name) === low(told))
    if (i >= 0) return { i, sure: true }
  }
  const own = [p.description, ...p.highlights].join(' ')
  const i = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), p.name) || (w.name && names(own, w.name)))
  if (i >= 0) return { i, sure: true }
  let best = { i: -1, n: 0 }
  work.forEach((w, k) => {
    const n = shared(p, w)
    if (n > best.n) best = { i: k, n }
  })
  return best.i >= 0 ? { i: best.i, sure: false } : null
}

// How a volume looks from the shelf.
function bind(v, { width, tall } = {}) {
  const short = cut(v.title, 40)
  const upright = stands(short)
  const split = ems(short) > 14.5 ? lines(short, 2) : [short]
  // a second, smaller line for the role when there is only one line of title
  const second = split.length === 1 && v.spineBy ? cut(v.spineBy, 34) : ''
  let w = width ?? THIN + (THICK - THIN) * Math.min(1, v.weight / 260)
  w = Math.max(w, split.length > 1 ? 62 : second ? 58 : THIN)
  w = Math.round(Math.min(THICK, w))
  const h = hash(v.title + v.id)
  return {
    ...v,
    lines: split,
    second,
    upright,
    em: Math.max(...split.map(ems)),
    secondEm: ems(second) * 0.8,
    size: split.length > 1 ? Math.min(25, w * 0.31) : second ? Math.min(30, w * 0.34) : Math.min(32, w * 0.44),
    width: w,
    // tall and short: between 84 and 100 hundredths of the shelf's height
    tall: tall ?? 0.84 + 0.16 * h,
    shade: Math.round((hash(v.id + v.title) - 0.5) * 16),
    bands: Math.floor(hash(v.title) * 3),
  }
}

const span = (a, b) => {
  const from = year(a)
  if (!from) return year(b) ? [year(b)] : []
  const to = b ? year(b) : 'now'
  return from === to ? [from] : [from, to]
}

export function buildShelf(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const label = (k) => {
    const own = settings?.labels?.[k]
    return typeof own === 'string' && own.trim() ? cut(own.trim(), 24) : LABELS[k]
  }
  const shows = (k) => wanted.includes(k)
  const books = {}

  // --- jobs, numbered from the first one held
  const jobs = work.map((w, i) => {
    const n = work.length - i
    return {
      id: `w${n}`,
      kind: 'job',
      cloth: 'oxblood',
      mark: ['W', String(n)],
      title: w.name || w.position || label('experience'),
      by: w.name ? w.position : '',
      spineBy: w.name ? w.position : '',
      years: period(w.startDate, w.endDate),
      span: span(w.startDate, w.endDate),
      series: work.length > 1 ? `${label('experience')}, volume ${n} of ${work.length}` : label('experience'),
      imprint: w.url ? { text: host(w.url), url: w.url } : null,
      paras: paragraphs(w.summary),
      points: w.highlights,
      refs: [],
      weight: work.length === 1 ? 999 : letters(w.summary, w.highlights),
    }
  })

  // --- projects, each with the mark of the job it is shelved with
  const taken = new Map()
  const made = projects.map((p, i) => {
    const job = shows('experience') ? jobOf(p, work, settings?.belongs) : null
    const home = job && jobs[job.i]
    const key = home ? home.id : 'p'
    const n = (taken.get(key) || 0) + 1
    taken.set(key, n)
    const v = {
      id: `p${i + 1}`,
      kind: 'project',
      cloth: 'green',
      mark: home ? [home.mark.join(''), n <= 26 ? String.fromCharCode(96 + n) : String(n)] : ['P', String(n)],
      title: p.name || `${label('projects')} ${i + 1}`,
      by: home && job.sure ? home.by : '',
      years: period(p.startDate, p.endDate),
      span: span(p.startDate, p.endDate),
      series: projects.length > 1 ? `${label('projects')}, volume ${projects.length - i} of ${projects.length}` : label('projects'),
      imprint: home && job.sure ? { text: home.title } : null,
      paras: paragraphs(p.description),
      points: p.highlights,
      subjects: p.keywords,
      url: p.url,
      refs: home ? [home.id] : [],
      weight: letters(p.description, p.highlights, p.keywords),
    }
    return { v, home }
  })
  if (shows('projects')) for (const { v, home } of made.slice(0, SINGLES)) home?.refs.push(v.id)

  const side = extras.sideProject
  if (side.name) {
    made.splice(SINGLES, 0, {
      v: {
        id: 'side',
        kind: 'project',
        cloth: 'green',
        mark: ['P', String((taken.get('p') || 0) + 1)],
        title: side.name,
        by: 'A side project',
        years: '',
        span: [],
        series: label('projects'),
        imprint: null,
        paras: paragraphs(side.description),
        points: [],
        subjects: [],
        url: side.url,
        refs: [],
        weight: letters(side.description),
      },
    })
  }
  const singles = made.slice(0, SINGLES + (side.name ? 1 : 0)).map((x) => x.v)
  const later = made.slice(singles.length).map((x) => x.v)

  books.experience = jobs.map((v) => bind(v))
  books.projects = singles.map((v) => bind(v))
  if (later.length)
    books.projects.push({
      ...bind({ id: 'collected', kind: 'box', cloth: 'green', title: 'Collected works', weight: 999, mark: ['P', '+'] }, { width: THICK, tall: 0.97 }),
      by: `${later.length} more projects`,
      years: '',
      span: [],
      series: label('projects'),
      list: later,
      refs: [],
    })

  // --- a matching reference set: one height, one thickness
  const set = skills.map((k, i) => ({
    id: `s${i + 1}`,
    kind: 'skill',
    cloth: 'black',
    mark: ['S', String(i + 1)],
    title: k.name || k.keywords[0] || label('skills'),
    by: '',
    years: '',
    span: [],
    series: skills.length > 1 ? `${label('skills')}, volume ${i + 1} of ${skills.length}` : label('skills'),
    contains: k.name ? k.keywords : k.keywords.slice(1),
    refs: [],
    weight: 0,
  }))
  const slim = Math.max(50, ...set.map((v) => bind(v).width))
  books.skills = set.map((v) => bind(v, { width: slim, tall: 0.9 }))

  // --- the oldest, most worn
  books.education = education.map((e, i) => {
    const title = e.area || e.studyType || e.institution
    return bind({
      id: `e${education.length - i}`,
      kind: 'study',
      cloth: 'tan',
      mark: ['E', String(education.length - i)],
      title,
      by: e.area ? e.studyType : '',
      years: period(e.startDate, e.endDate),
      span: span(e.startDate, e.endDate),
      series: label('education'),
      imprint: title === e.institution ? (e.url ? { text: host(e.url), url: e.url } : null) : { text: e.institution, url: e.url },
      refs: [],
      weight: letters(title, e.institution) * 1.6,
    })
  })

  // --- the volume on the stand
  const hobbies = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).filter(Boolean)
  const chapters = [
    { paras: paragraphs(basics.summary) },
    { title: 'Why I do it', paras: paragraphs(extras.why) },
    { title: 'How I work', paras: paragraphs(extras.how) },
    { title: 'Away from work', paras: extras.outside ? paragraphs(extras.outside) : hobbies.length ? [hobbies.join(', ')] : [] },
    { title: 'What I want next', paras: paragraphs(extras.next) },
  ].filter((c) => c.paras.length)
  const name = nameLines(basics.name)
  const cover = {
    id: 'about-book',
    kind: 'about',
    cloth: 'green',
    mark: ['A', '1'],
    title: basics.name,
    heading: label('about'),
    name,
    em: ems(cut(basics.name, 40)),
    upright: stands(basics.name),
    label: basics.label,
    sentence: firstSentence(basics.summary || extras.why || extras.how || extras.next) || '',
    where: place(basics.location),
    petals: 6 + (Array.from(basics.name.replace(/\s/g, '')).length % 5),
    // the cover always stands there; it opens only when there is something inside
    chapters: shows('about') ? chapters : [],
    refs: [],
  }

  const slip = [
    basics.email && { k: 'Email', text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { k: 'Website', text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ k: p.network || host(p.url), text: plainUrl(p.url), url: p.url })),
  ].filter(Boolean)

  const runs = [...new Set(wanted)]
    .filter((k) => k !== 'about' && k !== 'contact' && books[k].length)
    .map((k) => ({ id: k, label: label(k), books: books[k] }))
  const all = new Map(runs.flatMap((r) => r.books).map((v) => [v.id, v]))

  return {
    dir: direction(basics.name),
    cover,
    aboutLabel: label('about'),
    runs,
    count: all.size + (cover.chapters.length ? 1 : 0),
    find: (id) => all.get(id),
    slip: shows('contact') ? slip : [],
    contactLabel: label('contact'),
  }
}
