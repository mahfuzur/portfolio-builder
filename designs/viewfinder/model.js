// Turns a résumé into subjects standing in the landscape, near to far, and each subject's exposures.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const ROLL = 24 // stops on the inner ring: one roll

// The six subjects in order of distance. The metres describe the drawing and nothing else.
export const SUBJECTS = [
  { key: 'bench', part: 'about', label: 'About', thing: 'Bench', metres: '2 m' },
  { key: 'bicycle', part: 'skills', label: 'Skills', thing: 'Bicycle', metres: '5 m' },
  { key: 'cottage', part: 'experience', label: 'Experience', thing: 'Cottage', metres: '15 m' },
  { key: 'bridge', part: 'projects', label: 'Projects', thing: 'Footbridge', metres: '40 m' },
  { key: 'windmill', part: 'education', label: 'Education', thing: 'Windmill', metres: '300 m' },
  { key: 'lighthouse', part: 'contact', label: 'Contact', thing: 'Lighthouse', metres: '∞' },
]
const PARTS = SUBJECTS.map((x) => x.part)

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu
const LETTER = /\p{L}/gu
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu
const count = (text, re) => (text.match(re) || []).length

// Words, for the reading time. Scripts written without spaces are counted as two letters to a word.
const words = (text) => count(text.replace(WIDE, ' '), /[\p{L}\p{N}][^\s]*/gu) + Math.ceil(count(text, WIDE) / 2)

export function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const end = p.match(/^[\s\S]*?(?:[.!?؟](?=\s|$)|[。！？])/)
  return end ? end[0] : p
}

const join = (list, by = ', ') => list.filter(Boolean).join(by)
const say = (text) => paragraphs(text).map((p) => ({ p }))
const list = (items) => (items.length ? [{ list: items }] : [])
const site = (url) => (url ? [{ text: plainUrl(url), href: url }] : [])

function framesOf(part, resume) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)

  if (part === 'about') {
    const job = work[0] ? join([work[0].position, work[0].name]) : ''
    const meta = join([basics.label, where], ' · ')
    const line = firstSentence(basics.summary) || (meta ? '' : job)
    const outside = extras.outside || interests.map((i) => i.name).join(', ')
    const under = (h, text) => (text ? [{ h }, ...say(text)] : [])
    return [
      {
        title: basics.name,
        meta,
        line,
        body: [
          ...(basics.summary ? say(basics.summary) : line ? [{ p: line }] : []),
          ...under('Why', extras.why),
          ...under('How I work', extras.how),
          ...under('Outside work', outside),
          ...under('Next', extras.next),
        ],
        links: [],
      },
    ]
  }
  if (part === 'skills')
    return skills.length
      ? [{ title: 'Skills', meta: '', line: skills.map((k) => k.name).join(', '), body: [{ groups: skills }], links: [] }]
      : []
  if (part === 'experience')
    return work.map((w) => ({
      title: w.position || w.name,
      meta: join([w.position && w.name, period(w.startDate, w.endDate)], ' · '),
      line: firstSentence(w.summary) || w.highlights[0] || '',
      body: [...say(w.summary), ...list(w.highlights)],
      links: site(w.url),
    }))
  if (part === 'projects') {
    const side = extras.sideProject
    return [
      ...projects.map((p) => ({
        title: p.name,
        meta: join([period(p.startDate, p.endDate), p.keywords.join(', ')], ' · '),
        line: firstSentence(p.description) || p.highlights[0] || '',
        body: [...say(p.description), ...list(p.highlights)],
        links: site(p.url),
      })),
      ...(side.name || side.description
        ? [{ title: side.name || 'Side project', meta: side.name ? 'Side project' : '', line: firstSentence(side.description), body: say(side.description), links: site(side.url) }]
        : []),
    ]
  }
  if (part === 'education')
    return education.map((e) => {
      const course = join([e.studyType, e.area], ' in ')
      return {
        title: course || e.institution,
        meta: join([course && e.institution, period(e.startDate, e.endDate)], ' · '),
        line: '',
        body: [],
        links: site(e.url),
      }
    })
  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  return links.length ? [{ title: 'Contact', meta: where, line: '', first: links[0], body: [], links }] : []
}

const textOf = (f) =>
  join(
    [f.title, f.meta, ...f.body.flatMap((b) => [b.h, b.p, ...(b.list || []), ...(b.groups || []).flatMap((g) => [g.name, ...g.keywords])]), ...f.links.map((l) => join([l.label, l.text], ' '))],
    ' '
  )

export function buildModel(resume, settings) {
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((x) => PARTS.includes(x)) : PARTS
  const { basics } = resume

  const subjects = []
  let n = 0
  SUBJECTS.forEach((subject, depth) => {
    let frames = framesOf(subject.part, resume)
    // the bench carries the name, so it always stands there; without its section it says no more than that
    if (subject.part === 'about' && !asked.includes('about')) frames = [{ ...frames[0], line: frames[0].meta ? '' : frames[0].line, body: [] }]
    else if (!asked.includes(subject.part)) return
    if (!frames.length) return
    subjects.push({
      ...subject,
      depth,
      frames: frames.map((f, i) => ({ ...f, id: `${subject.key}-${i}`, no: ++n, words: words(textOf(f)) })),
    })
  })

  const all = subjects.flatMap((x) => x.frames)
  const mean = all.reduce((a, f) => a + f.words, 0) / all.length
  for (const f of all) {
    f.seconds = Math.max(5, Math.round(f.words / (200 / 60) / 5) * 5) // 200 words a minute, to the nearest 5 seconds
    f.stops = Math.max(-2, Math.min(2, Math.round(Math.log2(f.words / mean) * 3) / 3)) // in thirds, as a meter reads
  }

  const text = [basics.name, basics.label, basics.summary, ...all.map((f) => f.title)].join(' ')
  return { name: basics.name, subjects, total: all.length, rtl: count(text, RTL) > count(text, LETTER) / 2 }
}
