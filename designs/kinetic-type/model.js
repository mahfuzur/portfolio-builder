// Turns a résumé into words, and each word into short facts and (where there is more to say) a long text.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { caps, letters } from './words'

export const WORDS = { work: 'WORKED', projects: 'MADE', skills: 'KNOWS', education: 'LEARNED', contact: 'WRITE' }
export const GROUNDS = ['vermilion', 'yellow', 'cobalt']
const LONG = 70 // words of a paragraph before "more"
const LINES = 5 // skills in one block before the group carries on in the next

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
const count = (text) => text.split(/\s+/).filter(Boolean).length

// The first sentence, and what follows it. A very short start ("Hi.") takes the next sentence with it.
function firstSentence(text) {
  for (const m of text.matchAll(/[.!?…](?=\s)|[。！？؟]/g)) {
    const end = m.index + 1
    if (end >= 20) return [text.slice(0, end), text.slice(end).trim()]
  }
  return [text, '']
}

function about({ basics, work, interests, extras }) {
  const parts = paragraphs(basics.summary)
  const [sentence, tail] = firstSentence(parts[0] || '')
  const job = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const lead = sentence || basics.label || job
  const rest = [tail, ...parts.slice(1)].filter(Boolean)
  const body = rest.length ? rest : paragraphs(extras.why)

  // the paragraph stops at 70 words
  const shown = []
  let left = LONG
  for (const p of body) {
    if (left <= 0) break
    const w = p.split(/\s+/)
    shown.push(w.length > left ? `${w.slice(0, left).join(' ')}…` : p)
    left -= w.length
  }
  const facts = [sentence && basics.label, place(basics.location)].filter(Boolean)
  const blocks = [
    lead && { kind: 'lead', title: lead },
    ...shown.map((text) => ({ kind: 'text', text })),
    facts.length > 0 && { kind: 'item', lines: facts },
  ].filter(Boolean)

  const outside = [...paragraphs(extras.outside)]
  const more = [
    extras.why && (rest.length || count(extras.why) > LONG) ? { title: 'Why I do this', text: paragraphs(extras.why) } : null,
    extras.how && { title: 'How I work', text: paragraphs(extras.how) },
    outside.length || interests.length
      ? { title: 'Outside work', text: outside, points: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')) }
      : null,
    extras.next && { title: 'What I want next', text: paragraphs(extras.next) },
  ].filter(Boolean)
  const cut = count(body.join(' ')) > LONG || count(lead) > 32
  const detail = more.length || cut ? [...(parts.length ? [{ text: parts, again: !cut }] : []), ...more] : null
  // `again` marks what the page without scripts would otherwise say twice
  if (cut && parts.length) for (const b of blocks) if (b.kind === 'text') b.again = true
  return { blocks, detail }
}

function worked({ work }) {
  const detail = work.some((w) => w.summary || w.highlights.length || w.url)
  return {
    each: 4, // the most jobs shown at a time
    blocks: work.map((w, i) => ({
      kind: 'item',
      title: w.position || w.name,
      lines: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean),
      from: i,
    })),
    detail: detail
      ? work.map((w) => ({
          title: w.position || w.name,
          sub: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean),
          text: paragraphs(w.summary),
          points: w.highlights,
          url: w.url,
        }))
      : null,
  }
}

function made({ projects, extras }) {
  const all = projects.map((p) => ({ ...p, side: false }))
  const s = extras.sideProject
  if (s?.name) all.push({ name: s.name, description: s.description, url: s.url, highlights: [], keywords: [], side: true })
  const when = (p) => (p.side ? 'Side project' : period(p.startDate, p.endDate))
  const detail = all.some((p) => p.highlights.length > 1 || p.keywords.length || p.startDate || p.endDate || p.description.length + (p.highlights[0] || '').length > 180)
  return {
    blocks: all.map((p, i) => ({
      kind: 'project',
      title: p.name,
      url: p.url,
      lines: [p.description, p.side ? 'Side project' : p.highlights[0]].filter(Boolean),
      from: i,
    })),
    detail: detail
      ? all.map((p) => ({
          title: p.name,
          sub: [when(p), p.keywords.join(', ')].filter(Boolean),
          text: paragraphs(p.description),
          points: p.highlights,
          url: p.url,
        }))
      : null,
  }
}

function knows({ skills }) {
  const blocks = []
  const loose = [] // skills that are only a name
  for (const g of skills) {
    if (!g.keywords.length) {
      loose.push(g.name)
      continue
    }
    for (let i = 0; i < g.keywords.length; i += LINES) {
      blocks.push({ kind: 'item', title: i ? '' : g.name, lines: g.keywords.slice(i, i + LINES), joined: i > 0 })
    }
  }
  for (let i = 0; i < loose.length; i += LINES) blocks.push({ kind: 'item', lines: loose.slice(i, i + LINES), joined: i > 0 })
  return { blocks, detail: null }
}

const learned = ({ education }) => ({
  blocks: education.map((e) => ({
    kind: 'item',
    title: e.institution,
    url: e.url,
    lines: [degree(e), period(e.startDate, e.endDate)].filter(Boolean),
  })),
  detail: null,
})

function write({ basics }) {
  const links = [
    basics.email && { title: basics.email, url: `mailto:${basics.email}`, address: true },
    basics.url && { title: plainUrl(basics.url), url: basics.url, address: true },
    ...basics.profiles.map((p) => ({ title: p.network || host(p.url), url: p.url, lines: p.username ? [p.username] : [] })),
  ].filter(Boolean)
  return { blocks: links.map((l) => ({ kind: 'link', lines: [], ...l })), detail: null }
}

const PARTS = { work: worked, projects: made, skills: knows, education: learned, contact: write }

export function model(resume, settings) {
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(WORDS)
  const name = resume.basics.name
  const first = name.split(/\s+/)[0]
  const sections = [
    // the name is always the first word; the list of words has room for the first part of it only
    { id: 'about', word: caps(name), heading: name, menu: caps(first), ...about(resume) },
    ...[...new Set(wanted)]
      .filter((id) => Object.hasOwn(PARTS, id))
      .map((id) => {
        const own = settings?.words?.[id]
        const word = typeof own === 'string' && own.trim() && letters(own.trim()).length <= 24 ? own.trim() : WORDS[id]
        return { id, word: caps(word), heading: word, menu: caps(word), ...PARTS[id](resume) }
      })
      .filter((x) => x.blocks.length),
  ].map((x) => ({ ...x, blocks: x.blocks.map((b, i) => ({ lines: [], title: '', ...b, key: i })) }))
  return { sections, ground: GROUNDS.includes(settings?.ground) ? settings.ground : GROUNDS[0] }
}
