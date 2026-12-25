import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// Turns a résumé into one running text, cut into bands. A band is a slice of the sheet, as wide as the sheet and a
// whole number of lines high: the opening, one job, one project, the skills, and so on, in the order they are read.
//
// A run of text is { t, b (bold), c (small capitals), when (years: never broken), href }.
// A band is { key, label, head: [run], items: [[run]], last }: `label` is the section's name, which only the first band
// of a section has, and `last` is how many items always stay at the end.

export const SECTIONS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', besides: 'Besides', contact: 'Contact' }

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
// scripts whose letters close up when they are very small: Chinese, Japanese, Korean, Arabic, Hebrew, Indic, Thai and the like
const DENSE = /[\u0590-\u109f\u1100-\u11ff\u1780-\u17ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\ufb1d-\ufefc]/

// run-in statements need an end: a full stop goes after a text that has none
const stop = (t) => (/[\p{L}\p{N})\]"”’%]$/u.test(t) ? t + (/[\u3040-\u30ff\u4e00-\u9fff]$/.test(t) ? '。' : '.') : t)
const run = (t, more) => ({ t, ...more })
const dated = (when) => (when ? [run(when, { b: true, when: true }), run(' ')] : [])
const words = (list) => list.map((t) => [run(stop(t))])
const firstSentence = (t) => (t.match(/^.+?[.!?。！？؟](?=\s|$|[\u3040-\u9fff])/s) || [t])[0]

// years keep their order between words that run from the right
const textOf = (band) => [band.head, ...band.items].map((runs) => runs.map((r) => (r.when ? `\u2066${r.t}\u2069` : r.t)).join('')).filter(Boolean).join(' ')

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const parts = {}

  const about = [...paragraphs(basics.summary), ...paragraphs(extras.why), ...paragraphs(extras.how)]
  if (about.length) parts.about = [{ head: [], items: words(about) }]

  parts.experience = work.map((w) => {
    const when = period(w.startDate, w.endDate)
    return {
      head: [
        ...dated(when),
        w.position && run(`${w.position}, `),
        run(w.name, { href: w.url }),
        run('.'),
      ].filter(Boolean),
      items: words([...paragraphs(w.summary), ...w.highlights]),
    }
  })

  parts.projects = projects.map((p) => {
    const when = period(p.startDate, p.endDate)
    return {
      last: (p.keywords.length > 0) + Boolean(p.url),
      head: [run(p.name, { c: true }), ...dated(when).reverse(), run('.')],
      items: [
        ...words([...paragraphs(p.description), ...p.highlights]),
        p.keywords.length > 0 && [run(stop(p.keywords.join(' · ')))],
        p.url && [run(plainUrl(p.url), { href: p.url }), run('.')],
      ].filter(Boolean),
    }
  })

  if (skills.length)
    parts.skills = [
      {
        head: [],
        items: skills.map((k) => [run(k.name, { b: true }), run(k.keywords.length ? ` ${k.keywords.join(' · ')} ·` : ' ·')]),
      },
    ]

  parts.education = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
    const when = period(e.startDate, e.endDate)
    return {
      head: [...dated(when), degree && run(`${degree}, `), run(e.institution, { href: e.url }), run('.')].filter(Boolean),
      items: [],
    }
  })

  const outside = paragraphs(extras.outside)
  if (!outside.length && interests.length) outside.push(interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(' · '))
  const side = extras.sideProject
  const besides = [
    ...words(outside),
    side.name && [
      run(side.name, { c: true }),
      run(side.description ? `: ${stop(side.description)}` : '.'),
      ...(side.url ? [run(' '), run(plainUrl(side.url), { href: side.url }), run('.')] : []),
    ],
    extras.next && [run('Next: ', { b: true }), run(stop(paragraphs(extras.next).join(' ')))],
  ].filter(Boolean)
  if (besides.length) parts.besides = [{ head: [], items: besides }]

  const contact = [
    basics.email && { short: 'Email', long: basics.email, href: `mailto:${basics.email}` },
    basics.url && { short: 'Website', long: host(basics.url), full: plainUrl(basics.url), href: basics.url },
    ...basics.profiles
      .filter((p) => p.url)
      .map((p) => ({ short: p.network || host(p.url), long: p.network || host(p.url), full: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (contact.length) parts.contact = [{ head: [], items: contact.map((c) => [run(`${c.short} `, { b: true }), run(c.full || c.long, { href: c.href }), run(' ·')]) }]

  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(SECTIONS)
  const keys = [...new Set(wanted)].filter((k) => Object.hasOwn(SECTIONS, k) && parts[k]?.length)
  // the strip of ground above the figure says who this is; with a name and nothing else it is the whole text
  const trade = [basics.label, where].filter(Boolean).join(' · ')
  const bands = [{ key: '', label: '', head: [], items: [[run(`${[basics.name, trade].filter(Boolean).join(' · ')} ·`)]] }]
  bands.push(...keys.flatMap((key) => parts[key].map((band, i) => ({ ...band, key, label: i === 0 ? SECTIONS[key] : '' }))))
  bands.forEach((b, i) => {
    b.id = i
    b.text = textOf(b)
  })

  const job = work[0]
  const sentence = basics.summary
    ? firstSentence(paragraphs(basics.summary)[0])
    : basics.label || (job ? [job.position, job.name].filter(Boolean).join(', ') : '')

  const all = bands.map((b) => b.text).join(' ')
  const letters = `${basics.name} ${all}`
  return {
    name: basics.name,
    sentence,
    trade: trade === sentence ? '' : trade,
    bands,
    keys: keys.map((key) => ({ key, label: SECTIONS[key], band: bands.findIndex((b) => b.key === key) })),
    contact: keys.includes('contact') ? contact : [],
    dense: DENSE.test(letters),
    rtl: (letters.match(RTL) || []).length > (letters.match(/[A-Za-z\u00c0-\u024f]/g) || []).length,
  }
}

const graphemes = (t) =>
  typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].map((x) => x.segment) : [...t]

// "Linnea Okafor" -> ["L", "O"]: the first letter of the first name and of the last
export function initials(name) {
  const all = name.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean)
  const pick = all.length > 1 ? [all[0], all[all.length - 1]] : all
  return pick.map((w) => graphemes(w)[0].toLocaleUpperCase())
}
