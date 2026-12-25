// Turns a résumé into the rows of the table. Nothing here touches the browser.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const GROUPS = ['profile', 'experience', 'projects', 'skills', 'education', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const LETTER = /\p{L}/gu
const LATIN = /\p{Script=Latin}/gu
const count = (text, re) => (text.match(re) || []).length

// The first sentence of a text. A full stop inside a number ("1.2 km") does not end one.
function firstSentence(text) {
  const line = String(text || '').replace(/\s+/g, ' ').trim()
  const hit = line.match(/^.*?(?:[.!?؟]["'”’)\]]*(?=\s|$)|[。！？])/u)
  return hit ? hit[0] : line
}

// Roughly how much room a title takes: letters of the wide scripts count double.
const room = (text) => [...text].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0)
const TIGHT = 32 // longer than this, a title may be cut in its row, so the detail repeats it whole

const plain = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Does the text hold this phrase as whole words? A plural "s" on either side is forgiven.
function mentions(text, phrase) {
  const p = plain(phrase).trim()
  if (!p) return false
  if (/[\u2e80-\uffef]/.test(p)) return plain(text).includes(p)
  const stem = p.length > 4 && p.endsWith('s') && !p.endsWith('ss') ? p.slice(0, -1) : p
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(stem)}s?(?![\\p{L}\\p{N}])`, 'u').test(plain(text))
}

// "2016-09 to 2021-02", as the résumé gives them. Only worth a line when it says more than the years do.
const dates = (start, end) => {
  if (start.length < 5 && end.length < 5) return ''
  if (!start) return end
  return `${start} to ${end || 'now'}`
}

const BLANK = { mark: '', years: '', title: '', more: '', org: '', kind: '', line: '', href: '', detail: [] }

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const fold = Number.isInteger(settings?.fold) && settings.fold >= 3 ? settings.fold : 10
  const wanted = [...new Set(Array.isArray(settings?.sections) ? settings.sections : GROUPS)].filter((g) => GROUPS.includes(g))

  const groups = Object.fromEntries(GROUPS.map((g) => [g, []]))
  const add = (group, row) => {
    const detail = (row.detail || []).filter((d) => d.value.length)
    // what a narrow row may cut is given whole in the detail
    if (!row.href && !row.more) {
      if (row.org && room(row.org) > TIGHT - 6) detail.unshift({ label: 'at', type: 'text', value: [row.org] })
      if (room(row.title) > TIGHT) detail.unshift({ label: 'title', type: 'text', value: [row.title] })
    }
    groups[group].push({ ...BLANK, ...row, group, detail, id: `${group}-${groups[group].length}` })
  }

  // profile
  const where = place(basics.location)
  const label = [basics.label].filter(Boolean)
  if (basics.summary || extras.why || basics.label || where)
    add('profile', {
      title: 'About',
      more: [basics.label, where].filter(Boolean).join(', ') || ' ',
      kind: 'about',
      // the heading already says the first sentence, so this goes on from there
      line: firstSentence(basics.summary.replace(/\s+/g, ' ').slice(firstSentence(basics.summary).length)) || firstSentence(extras.why),
      detail: [
        { label: 'about', type: 'text', value: paragraphs(basics.summary) },
        { label: 'why', type: 'text', value: paragraphs(extras.why) },
        { label: 'work', type: 'text', value: label },
        { label: 'place', type: 'text', value: where ? [where] : [] },
      ],
    })
  if (extras.how) add('profile', { title: 'How I work', kind: 'about', line: firstSentence(extras.how), detail: [{ label: 'how', type: 'text', value: paragraphs(extras.how) }] })
  if (extras.outside || interests.length)
    add('profile', {
      title: 'Outside work',
      kind: 'about',
      line: firstSentence(extras.outside) || interests.map((i) => i.name).join(', '),
      detail: [
        { label: 'outside', type: 'text', value: paragraphs(extras.outside) },
        { label: 'likes', type: 'list', value: interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name)) },
      ],
    })
  if (extras.next) add('profile', { title: 'What comes next', kind: 'about', line: firstSentence(extras.next), detail: [{ label: 'next', type: 'text', value: paragraphs(extras.next) }] })

  // experience. A job with no end is current; without any dates only the first one can be.
  work.forEach((w, i) => {
    add('experience', {
      mark: !w.endDate && (w.startDate || i === 0) ? 'now' : 'past',
      years: period(w.startDate, w.endDate),
      title: w.position || w.name,
      org: w.position ? w.name : '',
      kind: 'job',
      line: firstSentence(w.summary) || w.highlights[0] || '',
      detail: [
        { label: 'work', type: 'text', value: paragraphs(w.summary) },
        { label: 'done', type: 'list', value: w.highlights },
        { label: 'dates', type: 'mono', value: dates(w.startDate, w.endDate) },
        { label: 'link', type: 'link', value: w.url },
      ],
      text: [w.position, w.summary, ...w.highlights].join('\n'),
      words: [],
    })
  })

  // projects, then the one on the side
  projects.forEach((p) => {
    add('projects', {
      mark: p.startDate && !p.endDate ? 'now' : 'past',
      years: period(p.startDate, p.endDate),
      title: p.name,
      org: p.url ? host(p.url) : '',
      kind: (p.keywords[0] || 'project').toLowerCase(),
      line: firstSentence(p.description) || p.highlights[0] || '',
      detail: [
        { label: 'summary', type: 'text', value: paragraphs(p.description) },
        { label: 'result', type: 'list', value: p.highlights },
        { label: 'kind', type: 'text', value: p.keywords.length ? [p.keywords.join(', ')] : [] },
        { label: 'link', type: 'link', value: p.url },
      ],
      text: [p.name, p.description, ...p.highlights, ...p.keywords].join('\n'),
      words: p.keywords,
    })
  })
  const side = extras.sideProject
  if (side.name)
    add('projects', {
      mark: 'side',
      title: side.name,
      org: side.url ? host(side.url) : '',
      kind: 'side',
      line: firstSentence(side.description),
      detail: [
        { label: 'summary', type: 'text', value: paragraphs(side.description) },
        { label: 'link', type: 'link', value: side.url },
      ],
      text: [side.name, side.description].join('\n'),
      words: [],
    })

  // skills, and the jobs and projects on the page whose own words name them
  const places = wanted.flatMap((g) => (g === 'experience' || g === 'projects' ? groups[g] : []))
  const seenIn = (skill) =>
    places
      .filter((r) => mentions(r.text, skill) || r.words.some((w) => w.length > 3 && mentions(skill, w)))
      .map((r) => ({ id: r.id, name: r.group === 'experience' && r.org ? r.org : r.title }))
  skills.forEach((k) => {
    const list = k.keywords.map((name) => ({ name, seen: seenIn(name) }))
    const own = seenIn(k.name)
    if (own.length) list.unshift({ name: k.name, seen: own })
    const names = [...new Set(list.flatMap((x) => x.seen).map((x) => x.name))]
    add('skills', {
      title: k.name,
      more: k.keywords.join(', ') || ' ',
      kind: 'skill',
      line: names.length ? `used in ${names.join(', ')}` : '',
      detail: [{ label: 'skills', type: 'seen', value: list }],
    })
  })

  // education
  education.forEach((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    const years = e.startDate && e.endDate ? year(e.endDate) - year(e.startDate) : 0
    add('education', {
      mark: e.startDate && !e.endDate ? 'studying' : 'study',
      years: period(e.startDate, e.endDate),
      title: degree || e.institution,
      org: degree ? e.institution : '',
      kind: 'study',
      line: years > 0 ? `${years} year${years > 1 ? 's' : ''}` : '',
      detail: [
        { label: 'subject', type: 'text', value: e.area ? [e.area] : [] },
        { label: 'award', type: 'text', value: e.studyType ? [e.studyType] : [] },
        { label: 'dates', type: 'mono', value: dates(e.startDate, e.endDate) },
        { label: 'link', type: 'link', value: e.url },
      ],
    })
  })

  // contact: these rows are links and have nothing to open
  if (basics.email) add('contact', { title: basics.email, org: 'Email', kind: 'link', href: `mailto:${basics.email}`, line: 'write an email' })
  if (basics.url) add('contact', { title: plainUrl(basics.url), org: 'Website', kind: 'link', href: basics.url, line: `visit ${host(basics.url)}` })
  basics.profiles.forEach((p) => add('contact', { title: p.username || plainUrl(p.url), org: p.network || host(p.url), kind: 'link', href: p.url, line: `visit ${plainUrl(p.url)}` }))

  // an empty group has no heading; a long one keeps its older rows under a fold
  const sections = wanted
    .filter((g) => groups[g].length)
    .map((name) => {
      const own = groups[name].filter((r) => r.mark !== 'side')
      const side = groups[name].filter((r) => r.mark === 'side')
      let rows = groups[name]
      if (own.length > fold) {
        // two fewer than the limit stay out, so a fold always hides at least three
        const late = own.slice(fold - 2).map((r) => ({ ...r, late: true }))
        const ends = [late[late.length - 1].years.slice(0, 4), late[0].years.split('–').pop()].filter(Boolean)
        rows = [...own.slice(0, fold - 2), { ...BLANK, id: `${name}-fold`, group: name, fold: late.length, line: ends.length === 2 ? ends.join('–') : '' }, ...late, ...side]
      }
      return { name, rows, size: groups[name].length }
    })

  const all = sections.flatMap((x) => x.rows)
  const words = [basics.name, basics.label, basics.summary].join(' ')
  return {
    name: basics.name,
    line: firstSentence(basics.summary) || basics.label,
    sections,
    marks: ['now', 'past', 'side', 'study'].filter((k) => all.some((r) => r.mark === k || (k === 'study' && r.mark === 'studying'))),
    has: { years: all.some((r) => r.years), org: all.some((r) => r.org), line: all.some((r) => r.line) },
    rtl: count(words, RTL) > count(words, LATIN),
    sans: count(words, LETTER) > 2 * count(words, LATIN),
  }
}
