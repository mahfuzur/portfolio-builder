// Turns a résumé into sheets of glass: what hangs in the room, in what order, and what is written on each.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const ROWS = 6 // a sheet lists six things; more than that hang on another sheet behind it
const OPTIONAL = ['experience', 'projects', 'skills', 'education', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
// the first letter of the text decides which way the room is hung
const isRtl = (text) => RTL.test([...String(text || '')].find((c) => LETTER.test(c)) || '')

// The first sentence, and what is left of the text after it. Works for full stops of other scripts too.
function firstSentence(text) {
  const [head = '', ...rest] = paragraphs(text)
  const m = head.match(/^[\s\S]{12,}?(?:[.!?؟।](?=\s|$)|[。！？])/u)
  const line = m ? m[0] : head
  return { line: line.trim(), rest: [head.slice(line.length).trim(), ...rest].filter(Boolean) }
}

// Roughly how wide a text is, in letters. Letters of Chinese, Japanese and Korean count double.
const width = (text) => [...text].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1.8 : 1), 0)

const chunk = (list) => {
  const out = []
  for (let i = 0; i < list.length; i += ROWS) out.push(list.slice(i, i + ROWS))
  return out
}

export function buildRoom(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections : OPTIONAL
  const wanted = [...new Set(asked)].filter((k) => OPTIONAL.includes(k) && k !== 'contact')
  const contactShown = asked.includes('contact')

  const links = [
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter((l) => l && (l.href || l.text))
  const hasContact = contactShown && links.length > 0

  // the nearest sheet
  const { line, rest } = firstSentence(basics.summary)
  const newest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const sentence = line || basics.label || newest
  const outside =
    extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')
  const notes = [
    ['Why I do this', extras.why],
    ['How I work', extras.how],
    ['Away from work', outside],
    // the last sheet says what comes next; without that sheet it is said here
    ['What comes next', hasContact ? '' : extras.next],
  ]
    .filter(([, text]) => text)
    .map(([label, text]) => ({ label, text: paragraphs(text), long: text.length > 260 }))
  const about = {
    id: 'about',
    kind: 'about',
    title: 'About',
    facts: [line ? basics.label : '', place(basics.location)].filter(Boolean),
    sentence,
    rest,
    notes,
    // side by side when they are short, one under another when one is long
    columns: notes.some((n) => n.long) ? 1 : Math.min(3, notes.length),
  }

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
    words: [],
    url: w.url,
    more: Boolean(w.summary || w.highlights.length || w.url),
  }))
  const panes = [
    ...projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) })),
    ...(extras.sideProject.name ? [{ ...extras.sideProject, highlights: [], keywords: [], when: 'On the side' }] : []),
  ].map((p) => ({
    title: p.name,
    sub: '',
    when: p.when,
    text: paragraphs(p.description),
    points: p.highlights,
    words: p.keywords,
    url: p.url,
    more: Boolean(p.highlights.length || p.url || p.keywords.length || p.description.length > 90 || paragraphs(p.description).length > 1),
  }))
  const schools = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    return { title: degree || e.institution, sub: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
  })

  const split = (kind, list, first, later) =>
    chunk(list).map((items, i, all) => ({
      id: i ? `${kind}-${i + 1}` : kind,
      kind,
      later: i > 0,
      title: i ? later : first,
      count: all.length > 1 ? `${i * ROWS + 1}–${i * ROWS + items.length} of ${list.length}` : list.length > 1 ? String(list.length) : '',
      items: items.map((x, n) => ({ ...x, id: `${kind}-${i * ROWS + n + 1}-detail` })),
    }))

  const hung = {
    experience: () => split('experience', jobs, 'Experience', 'Earlier'),
    projects: () => split('projects', panes, 'Projects', 'More projects'),
    skills: () => (skills.length ? [{ id: 'skills', kind: 'skills', title: 'Skills', groups: skills }] : []),
    education: () => split('education', schools, 'Education', 'Earlier education'),
  }

  const sheets = [about, ...wanted.flatMap((k) => hung[k]())]
  if (hasContact) sheets.push({ id: 'contact', kind: 'contact', title: 'Contact', links, next: paragraphs(extras.next) })

  return {
    name: basics.name,
    nameWidth: Math.max(4, width(basics.name)),
    wordWidth: Math.max(4, ...basics.name.split(/[\s-]+/).map(width)),
    rtl: isRtl(basics.summary || basics.name),
    sheets,
  }
}
