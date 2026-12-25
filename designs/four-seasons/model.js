// Shares a résumé out over the year: what each season says, and what it grows on the tree.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { paletteOf } from './colour'

const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/

export const CLUSTERS = 12 // clusters the crown has room for
export const FRUIT = 9 // fruit the tree holds; the basket takes the rest
export const DRIFTS = 8

// "I plant trees. Then I wait." -> ["I plant trees.", "Then I wait."]
function firstSentence(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^[\s\S]{12,}?(?:[.!?…]["'”’)]*(?=\s+\p{Lu}|\s*$)|[。！？])/u)
  const sentence = m ? m[0] : first
  const left = first.slice(sentence.length).trim()
  return [sentence.replace(/\s+/g, ' '), left ? [left, ...rest] : rest]
}

// about how wide a text is in Lora, in ems
const ems = (text) =>
  [...text].reduce((n, c) => n + (WIDE.test(c) ? 1.02 : c === ' ' ? 0.26 : /[MWmw@]/.test(c) ? 0.92 : /[A-Z]/.test(c) ? 0.7 : /[ijltfrI.,'-]/.test(c) ? 0.38 : 0.57), 0)

// The name's size: how many ems must fit across its column so that it takes no more than `lines` lines.
function fitting(name, lines) {
  const words = name.split(/\s+|(?<=-)/).filter(Boolean)
  const all = ems(name)
  const longest = Math.max(1.2, ...words.map((w) => (WIDE.test(w) ? Math.min(ems(w), 2.1) : ems(w))))
  for (let em = longest; ; em += 0.1) {
    let n = 1
    let at = 0
    for (const w of words) {
      const e = ems(w)
      if (at && at + e + 0.26 > em) {
        n++
        at = 0
      }
      n += WIDE.test(w) ? Math.ceil(e / em) - 1 : 0
      at += e + 0.26
    }
    if (n <= lines || em >= all) return Math.max(em * 1.04, 1.2).toFixed(2)
  }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS)
  const has = (k, list) => (on.has(k) ? list : [])
  const about = on.has('about')
  const [sentence, more] = about ? firstSentence(basics.summary) : ['', []]

  const jobs = has('experience', work).map((w) => ({
    title: w.position || w.name,
    org: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
  }))
  // one cluster of leaves for each job; past twelve, the first clusters take two (or more) jobs each
  const crown = []
  for (let i = 0, k = 0; k < Math.min(CLUSTERS, jobs.length); k++) {
    const share = Math.ceil((jobs.length - i) / (Math.min(CLUSTERS, jobs.length) - k))
    crown.push(Array.from({ length: share }, () => i++))
  }

  const made = has('projects', projects).map((p) => ({ title: p.name, url: p.url, when: period(p.startDate, p.endDate), text: paragraphs(p.description), points: p.highlights, tags: p.keywords }))
  const side = extras.sideProject
  if (on.has('projects') && side.name) made.push({ title: side.name, url: side.url, when: '', text: paragraphs(side.description), points: [], tags: [], side: true })

  const groups = has('skills', skills).filter((k) => k.name || k.keywords.length)
  const drifts = []
  groups.forEach((k, i) => {
    const d = (drifts[i % DRIFTS] ||= { groups: [], size: 0 })
    d.groups.push(i)
    d.size = Math.min(96, d.size + 26 + 9 * k.keywords.length)
  })

  const learned = has('education', education).map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(' ')
    return { title: e.institution || degree, sub: e.institution ? degree : '', url: e.url, when: period(e.startDate, e.endDate) }
  })

  const links = !on.has('contact')
    ? []
    : [
        basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const why = about ? paragraphs(extras.why) : []
  const how = about ? paragraphs(extras.how) : []
  const next = about ? paragraphs(extras.next) : []
  const outside = about ? paragraphs(extras.outside) : []
  const likes = about && !outside.length ? interests.map((i) => i.name).filter(Boolean) : []

  const parts = (list) => list.filter(Boolean).join(', ')
  const seasons = [
    { id: 'spring', name: 'Spring', parts: parts([more.length + why.length > 0 && 'About', learned.length > 0 && 'Education']) },
    { id: 'summer', name: 'Summer', parts: parts([jobs.length > 0 && 'Experience']) },
    { id: 'autumn', name: 'Autumn', parts: parts([made.length > 0 && 'Projects', groups.length > 0 && 'Skills', how.length > 0 && 'How I work']) },
    { id: 'winter', name: 'Winter', parts: parts([outside.length + likes.length > 0 && 'Away from work', next.length > 0 && 'What comes next', links.length > 0 && 'Contact']) },
  ]

  return {
    dir: RTL.test([...basics.name].find((c) => LETTER.test(c)) || '') ? 'rtl' : 'ltr',
    name: basics.name,
    fit: { '--fit3': fitting(basics.name, 3), '--fit2': fitting(basics.name, 2), '--fit1': fitting(basics.name, ems(basics.name) < 8.4 ? 1 : 2) },
    label: basics.label,
    where: place(basics.location),
    sentence,
    more,
    why,
    learned,
    jobs,
    crown,
    fruit: made.slice(0, FRUIT),
    basket: made.slice(FRUIT),
    groups,
    drifts,
    how,
    outside,
    likes,
    next,
    links,
    seasons,
    colors: paletteOf(settings?.colors),
  }
}
