// Turns a résumé into a book: a cover, sections made of blocks, and a back cover.
// The same blocks are printed as one long column in the document and cut into pages by paginate.js.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { setAuthor, setTitle } from './lettering'

export const COVERS = ['street', 'window', 'road', 'door']
const PARTS = ['about', 'work', 'projects', 'skills', 'education', 'extras', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const isRtl = (text) => {
  const letters = [...text].filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2
}

export function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return (h ^ (h >>> 15)) >>> 0
}

// highlights are notes; in a book they end like sentences
const stop = (text) => (/[.!?…:;。！？؟।"”’)]$/.test(text) ? text : `${text}.`)
const sentences = (text) => text.split(/(?<=[.!?…؟।]["”’)]?)\s+|(?<=[。！？])/u).map((t) => t.trim()).filter(Boolean)
const clip = (text, max) => (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`)

// Which job a project comes after: the last one that had begun when the project did.
// Projects without a date are shared out evenly.
function placeProjects(projects, jobs) {
  const began = (job, project) => {
    const fine = job.length > 4 && project.length > 4
    return fine ? job.slice(0, 7) <= project.slice(0, 7) : year(job) <= year(project)
  }
  const slots = Array.from({ length: Math.max(1, jobs.length) }, () => [])
  const dated = projects.filter((p) => p.startDate).sort((a, b) => a.startDate.localeCompare(b.startDate))
  const undated = projects.filter((p) => !p.startDate)
  dated.forEach((p) => {
    let slot = 0
    jobs.forEach((j, i) => j.startDate && began(j.startDate, p.startDate) && (slot = i))
    slots[slot].push(p)
  })
  undated.forEach((p, i) => slots[Math.floor((i * slots.length) / undated.length)].push(p))
  return slots
}

export function bind(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = Object.fromEntries(PARTS.map((p) => [p, wanted.includes(p)]))

  const jobs = [...work].reverse()
  const title = basics.label || work[0]?.position || education[0]?.area || skills[0]?.name || basics.name
  const author = title === basics.name ? '' : basics.name

  // the strapline: the first sentence of the summary that is short enough for a cover
  const about = paragraphs(basics.summary)
  const said = (about.length ? about : paragraphs(extras.why)).flatMap(sentences)
  const line = said.find((t) => t.length <= 130) || said[0] || ''
  const strapline = clip(line, 130)

  const sections = []
  const add = (id, kind, name, blocks, more) => blocks.length && sections.push({ id, kind, name, blocks, ...more })
  const link = (url) => ({ t: 'link', text: plainUrl(url), href: url })

  if (on.skills && skills.length)
    add('also', 'also', 'Also by this author', [
      { t: 'alsohead', title: 'Also by', name: basics.name },
      ...skills.flatMap((k) => [{ t: 'family', text: k.name, bare: !k.keywords.length }, ...k.keywords.map((w) => ({ t: 'work', text: w }))]),
    ])

  let count = 0
  const chapter = (name, sub, body) => {
    const no = ++count
    add(`chapter-${no}`, 'chapter', name, [{ t: 'opener', no, title: name, sub }, ...body, { t: 'tail' }], { no })
  }
  const prose = (texts, t = 'p') => texts.map((text, i) => ({ t, text, first: i === 0 }))

  if (on.about) {
    const body = [...about, ...paragraphs(extras.why)]
    if (body.length) chapter('To Begin With', '', prose(body))
  }

  let asides = 0
  const interlude = (name, sub, texts, words, url) =>
    add(`interlude-${++asides}`, 'interlude', name, [{ t: 'inter', title: name, sub }, ...prose(texts, 'ip'), ...(words.length ? [{ t: 'words', text: words.join(', ') }] : []), ...(url ? [link(url)] : [])])
  const printProject = (p) => interlude(p.name, period(p.startDate, p.endDate), [...paragraphs(p.description), ...p.highlights.map(stop)], p.keywords, p.url)

  const slots = placeProjects(on.projects ? projects : [], on.work ? jobs : [])
  if (on.work) {
    // a post held more than once cannot name the chapter: the employer does
    const seen = new Map()
    jobs.forEach((j) => seen.set(j.position, (seen.get(j.position) || 0) + 1))
    jobs.forEach((j, i) => {
      const byPost = j.position && seen.get(j.position) === 1 && j.position.length <= 60
      const sub = [byPost ? j.name : j.position, period(j.startDate, j.endDate)].filter(Boolean).join(', ')
      chapter(byPost ? j.position : j.name, sub, [...prose([...paragraphs(j.summary), ...j.highlights.map(stop)]), ...(j.url ? [link(j.url)] : [])])
      slots[i].forEach(printProject)
    })
  }
  if (!on.work || !jobs.length) slots.flat().forEach(printProject)

  if (on.extras) {
    if (extras.how) chapter('How It Is Done', '', prose(paragraphs(extras.how)))
    const free = extras.outside || (interests.length ? stop(interests.map((i) => i.name).join('. ')) : '')
    if (free) chapter('After Hours', '', prose(paragraphs(free)))
    const side = extras.sideProject
    if (side.name) interlude(side.name, '', paragraphs(side.description), [], side.url)
    if (extras.next) chapter('What Comes Next', '', prose(paragraphs(extras.next)))
  }

  if (on.education) {
    const where = place(basics.location)
    const schools = education.map((e) => {
      const what = e.area && e.studyType ? `${e.area} (${e.studyType})` : e.area || e.studyType
      const when = period(e.startDate, e.endDate)
      return { what, at: e.institution, when }
    })
    if (schools.length || where) add('author', 'author', 'About the author', [{ t: 'authorhead' }, { t: 'note', name: basics.name, schools, where }, { t: 'tail' }])
  }

  const links = on.contact
    ? [basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url }, ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url }))].filter(Boolean)
    : []
  const email = on.contact ? basics.email : ''

  // the blurb is what the summary says after the strapline
  const rest = [...about.flatMap(sentences), ...paragraphs(extras.why).flatMap(sentences)].filter((t) => t !== line)
  let blurb = ''
  for (const t of rest) {
    if (blurb.length + t.length > 260) break
    blurb = blurb ? `${blurb} ${t}` : t
  }

  const entries = sections.map((x) => ({ t: 'toc', ref: x.id, name: x.name, no: x.no, aside: x.kind === 'interlude' }))
  if (email || links.length) entries.push({ t: 'toc', ref: 'back', name: 'Where to write', back: true })
  if (entries.length) sections.unshift({ id: 'contents', kind: 'contents', name: 'Contents', blocks: [{ t: 'conthead' }, ...entries] })
  sections.forEach((x) => x.blocks.forEach((b, i) => (b.key = `${x.id}:${i}`)))

  const sample = [basics.label, basics.name, basics.summary].join(' ')
  const picked = COVERS.includes(settings?.cover) ? settings.cover : COVERS[hash(basics.name) % COVERS.length]
  return {
    name: basics.name,
    title,
    author,
    strapline,
    blurb,
    email,
    links,
    sections,
    scene: picked,
    lettering: setTitle(title),
    byline: author && setAuthor(author),
    rtl: isRtl(sample),
    storeKey: `pulp-paperback:${hash(`${basics.name}|${title}`).toString(36)}`,
  }
}

// Printed only when the last page would face an empty one. It says how the book is made, nothing about the person.
export const TYPE_NOTE = {
  id: 'type',
  kind: 'type',
  name: 'A note on the type',
  blocks: [
    { t: 'typehead', key: 'type:0' },
    { t: 'type', key: 'type:1', text: 'This book is set in Libre Baskerville. The title on the cover is Bowlby One, slanted, and the lines around it are Oswald. All three are open typefaces.' },
  ],
}
