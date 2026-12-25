// Turns a résumé into a collection: sections, the objects kept in each, and what is written about them.
import { period, place, paragraphs, plainUrl } from '../../lib/format'
import { CURIO_NAMES } from './names'

export const SECTIONS = ['about', 'experience', 'projects', 'side', 'education', 'skills', 'contact']
const PLATES = { about: 'About', experience: 'Experience', projects: 'Projects', side: 'On the side', education: 'Education', skills: 'Skills', contact: 'Contact' }
export const ON_SHOW = 18 // what a section shows on its shelves; the rest wait in a drawer
export const VIALS = 7 // vials to a rack

const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// Hebrew, Arabic and their neighbours
export const isRtl = (text) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(text || '')

// The first sentence, when it is short enough for a card.
function firstLine(text) {
  const p = paragraphs(text)[0] || ''
  const one = (p.match(/^.+?[.!?。！？](?=\s|$)/u) || [p])[0]
  return one.length <= 130 ? one : ''
}

const note = (n) => {
  const full = { paras: [], points: [], words: [], links: [], ...n }
  return full.paras.length || full.points.length || full.words.length || full.links.length ? full : null
}
const linkOf = (url) => (url ? [{ href: url, text: plainUrl(url) }] : [])

export function collection(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? SECTIONS.filter((id) => settings.sections.includes(id)) : SECTIONS
  const plate = (id) => {
    const t = settings?.plates?.[id]
    return typeof t === 'string' && t.trim() ? t.trim() : PLATES[id]
  }
  const chosen = settings?.curios && typeof settings.curios === 'object' ? settings.curios : {}

  // The drawing is found from the title, so the same words always bring the same object. A drawing
  // already on a shelf is passed over for the next one, until all of them are out.
  const used = new Set(Object.entries(chosen).filter(([, v]) => CURIO_NAMES.includes(v)).map(([, v]) => v))
  const curio = (title) => {
    if (CURIO_NAMES.includes(chosen[title])) return chosen[title]
    if (used.size >= CURIO_NAMES.length) used.clear()
    let i = hash(title) % CURIO_NAMES.length
    while (used.has(CURIO_NAMES[i])) i = (i + 1) % CURIO_NAMES.length
    used.add(CURIO_NAMES[i])
    return CURIO_NAMES[i]
  }

  const where = place(basics.location)
  const line = basics.label || firstLine(basics.summary)
  const about = []
  about.push({
    id: 'card',
    kind: 'card',
    title: basics.name,
    line,
    where,
    note: note({ paras: paragraphs(basics.summary).filter((p) => p !== line) }),
  })
  const words = [
    ['why', 'Why I do this', extras.why],
    ['how', 'How I work', extras.how],
    ['outside', 'Outside work', extras.outside, interests.map((x) => x.name)],
    ['next', 'What comes next', extras.next],
  ]
  for (const [id, title, text, list = []] of words) {
    if (text || list.length) about.push({ id, kind: 'curio', title, lines: [], seed: title + text, note: note({ paras: paragraphs(text), words: list }) })
  }

  const made = {
    about,
    experience: work.map((w, i) => ({
      id: `work-${i + 1}`,
      kind: 'curio',
      title: w.name,
      lines: [w.position, period(w.startDate, w.endDate)],
      note: note({ paras: paragraphs(w.summary), points: w.highlights, links: linkOf(w.url) }),
    })),
    projects: projects.map((p, i) => ({
      id: `project-${i + 1}`,
      kind: 'curio',
      title: p.name,
      lines: [period(p.startDate, p.endDate)],
      note: note({ paras: paragraphs(p.description), points: p.highlights, words: p.keywords, links: linkOf(p.url) }),
    })),
    side: extras.sideProject.name
      ? [
          {
            id: 'side',
            kind: 'curio',
            title: extras.sideProject.name,
            lines: [],
            note: note({ paras: paragraphs(extras.sideProject.description), links: linkOf(extras.sideProject.url) }),
          },
        ]
      : [],
    education: education.map((e, i) => ({
      id: `study-${i + 1}`,
      kind: 'scroll',
      title: e.institution,
      lines: [[e.studyType, e.area].filter(Boolean).join(', '), period(e.startDate, e.endDate)],
      seed: hash(e.institution + e.area),
      note: note({ links: linkOf(e.url) }),
    })),
    skills: racks(skills),
  }
  for (const id of ['about', 'experience', 'projects', 'side']) for (const x of made[id]) if (x.kind === 'curio') x.curio = curio(x.seed || x.title)
  for (const list of Object.values(made)) for (const x of list) if (x.lines) x.lines = x.lines.filter(Boolean)

  // The calling card is always there, because the name is. With "about" switched off it stands alone.
  if (!wanted.includes('about')) {
    made.about = [{ ...about[0], note: null }]
  }
  const sections = ['about', ...wanted.filter((id) => id !== 'about' && id !== 'contact')]
    .map((id) => ({ id, title: plate(id), items: made[id].slice(0, ON_SHOW), rest: made[id].slice(ON_SHOW) }))
    .filter((x) => x.items.length)

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network, text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  return {
    name: basics.name,
    rtl: isRtl(basics.name),
    sections,
    contact: wanted.includes('contact') && links.length ? { id: 'contact', kind: 'tags', title: plate('contact'), links } : null,
  }
}

// One rack for each group of skills. Skills without keywords have no group of their own, so they
// share racks, one vial each. A group too long for its rack keeps the whole list on its note.
function racks(skills) {
  const loose = skills.filter((x) => !x.keywords.length).map((x) => x.name)
  const out = skills
    .filter((x) => x.keywords.length)
    .map((x) => ({ title: x.name, vials: x.keywords.slice(0, VIALS), note: note({ words: x.keywords }) }))
  for (let i = 0; i < loose.length; i += VIALS) out.push({ title: '', vials: loose.slice(i, i + VIALS), note: note({ words: loose.slice(i, i + VIALS) }) })
  return out.map((x, i) => ({ id: `skills-${i + 1}`, kind: 'rack', lines: [], hues: x.vials.map((v) => hash(v)), ...x }))
}
