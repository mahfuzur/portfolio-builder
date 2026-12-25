// Turns a résumé into patches: what each one is, what its label says and what is under it.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'notes', 'experience', 'projects', 'side', 'education', 'skills', 'contact']

// How many patches of a kind are sewn on singly. Past that the oldest are gathered into one scrap block.
const SINGLY = { work: 9, project: 12, school: 6 }
const SQUARES = 36 // skill squares in the border before the rest share one

// a steady number from a text, so the same person always gets the same quilt
export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// the first sentence, or as many whole words of it as fit on the name block
function firstSentence(text, max = 120) {
  const line = paragraphs(text)[0]?.replace(/\s+/g, ' ') || ''
  const one = line.match(/^.+?[.!?。！？।؟](?=\s|$)/u)?.[0] || line
  if (one.length <= max) return one
  const words = one.split(' ').map((w) => (w.length > 34 ? w.slice(0, 32) + '…' : w))
  let out = ''
  for (const w of words) {
    if ((out + ' ' + w).length > max) break
    out += (out ? ' ' : '') + w
  }
  if (out && out === words.join(' ')) return out
  return (out || [...one].slice(0, max).join('')).replace(/[\s,;:.…]+$/u, '') + '…'
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const direction = (text) => {
  const first = text.match(/\p{L}/u)?.[0]
  return first && RTL.test(first) ? 'rtl' : 'ltr'
}

// more than `n` of a kind (and more than one over): the newest stay single, the oldest go together
const gather = (list, n) => (list.length > n + 1 ? [list.slice(0, n), list.slice(n)] : [list, []])

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const job = (w) => ({
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
  })
  const thing = (p) => ({
    title: p.name,
    sub: '',
    when: period(p.startDate, p.endDate),
    text: paragraphs(p.description),
    points: p.highlights,
    words: p.keywords,
    url: p.url,
  })
  const course = (e) => {
    const what = [e.studyType, e.area].filter(Boolean).join(', ')
    return {
      title: what || e.institution,
      sub: what ? e.institution : '',
      when: period(e.startDate, e.endDate),
      ring: String(e.endDate || e.startDate).slice(0, 4),
      text: [],
      points: [],
      url: e.url,
    }
  }

  const patches = []
  const add = (kind, w, h, list, make, scrapTitle) => {
    const [single, rest] = gather(list, SINGLY[kind])
    single.forEach((x, i) => patches.push({ id: `${kind}-${i + 1}`, kind, w, h, ...make(x) }))
    if (rest.length)
      patches.push({ id: `${kind}-scraps`, kind, w: 2, h: 2, scraps: true, title: scrapTitle, sub: String(rest.length), when: '', text: [], points: [], list: rest.map(make) })
  }
  if (on('experience')) add('work', 1, 1, work, job, 'Earlier work')
  if (on('projects')) add('project', 2, 1, projects, thing, 'Earlier projects')

  const note = (id, title, text) => text && patches.push({ id, kind: 'note', w: 1, h: 1, wide: true, title, sub: '', when: '', text: paragraphs(text), points: [] })
  if (on('notes')) {
    note('why', 'Why I do this', extras.why)
    note('how', 'How I work', extras.how)
    note('next', 'What comes next', extras.next)
  }
  const side = extras.sideProject
  if (on('side') && side.name)
    patches.push({ id: 'side', kind: 'side', w: 2, h: 1, title: side.name, sub: 'On the side', when: '', text: paragraphs(side.description), points: [], url: side.url })
  if (on('education')) add('school', 1, 1, education, course, 'More study')

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && links.length)
    patches.push({ id: 'contact', kind: 'contact', w: 2, h: 1, title: 'Get in touch', sub: '', when: '', text: [], points: [], links })

  // the border strip: one square for each word, in the cloth of its group
  let squares = []
  if (on('skills'))
    skills.forEach((g, group) => {
      const words = g.keywords.length ? g.keywords : [g.name]
      words.forEach((title) => squares.push({ kind: 'skill', w: 1, h: 1, title, group, sub: g.keywords.length ? g.name : '', words, when: '' }))
    })
  if (squares.length > SQUARES) {
    const rest = squares.slice(SQUARES - 1)
    squares = [
      ...squares.slice(0, SQUARES - 1),
      { kind: 'skill', w: 1, h: 1, group: rest[0].group, title: `${rest.length} more`, sub: '', words: rest.map((x) => x.title), when: '', more: true },
    ]
  }
  // where the résumé itself mentions the word, singular or plural
  const sources = patches.filter((p) => ['work', 'project', 'side'].includes(p.kind) && !p.scraps)
  const texts = sources.map((p) => [p.title, ...p.text, ...p.points, ...(p.words || [])].join('\n').toLowerCase())
  squares.forEach((q, i) => {
    q.id = `skill-${i + 1}`
    const stem = q.title.toLowerCase().replace(/s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${stem}s?($|[^\\p{L}\\p{N}])`, 'u')
    q.seen = q.more ? [] : sources.filter((_, n) => re.test(texts[n])).map((p) => ({ id: p.id, title: p.title, place: p.kind === 'work' ? p.sub : '' }))
  })

  const about = on('about') ? paragraphs(basics.summary) : []
  const home = on('about') ? [...paragraphs(extras.outside)] : []
  const likes = on('about') ? interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')) : []
  return {
    name: {
      id: 'name',
      kind: 'name',
      w: 2,
      h: 2,
      title: basics.name,
      label: basics.label,
      where: place(basics.location),
      line: firstSentence(basics.summary),
      text: about,
      home,
      likes,
      opens: about.length + home.length + likes.length > 0,
    },
    patches,
    squares,
    dir: direction(basics.name),
    seed: hash(basics.name),
  }
}
