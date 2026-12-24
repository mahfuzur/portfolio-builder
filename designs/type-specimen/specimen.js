// Turns a résumé into samples: what each line says, how it is set, and the note that explains it.
// A part with nothing in it gives no sample, and the sizes are worked out from what is left.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { fitName, stepDown, styleOf, WIDTHS } from './type'

export const SECTIONS = ['about', 'work', 'outside', 'sideProject', 'how', 'next', 'projects', 'skills', 'education', 'contact']

// what the sheet leaves for a line of type at each width, in CSS pixels (see the grid in specimen.module.css)
const ROOM = { d: 812, t: 628, p: 350 }
const NAME_ROOM = { d: { width: 1048, height: 300 }, t: { width: 628, height: 330 }, p: { width: 350, height: 300 } }

const TOP = 96 // points: the newest job
const FLOOR = 18 // points: the oldest one in the waterfall
const WATERFALL = 12 // jobs with a line of their own; earlier ones run on
const SPECIMENS = 6 // projects shown as paragraph specimens

const PROJECT_STYLES = [[300], [400, true], [600], [500], [300, true], [800]]

const both = (...parts) => parts.filter(Boolean).join(', ')
const three = (size) => ({ d: size, t: size, p: size })
const count = (n, one, many = `${one}s`) => `${words(n)} ${n === 1 ? one : many}`
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const words = (n) => NUMBERS[n] || String(n)
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)

// The first sentence, and what follows it. Very short openings ("Hello.") are joined to the next sentence.
function firstSentence(text) {
  const t = text.replace(/\s+/g, ' ').trim()
  const end = /[.!?…]["'’”)]*(?=\s)|[。！？।؟]/g
  let m
  while ((m = end.exec(t))) {
    const at = m.index + m[0].length
    if (at >= 20 || (m[0] !== '.' && at >= 8)) return [t.slice(0, at), t.slice(at).trim()]
  }
  return [t, '']
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const when = (date) => (date.length > 4 ? `${MONTHS[Number(date.slice(5, 7)) - 1] || ''} ${date.slice(0, 4)}`.trim() : date)

// "About four years at Tidewater Parks Trust". Says only what the dates support.
function stay(job) {
  const at = `at ${job.name}`
  const { startDate: a, endDate: b } = job
  if (!a && !b) return capital(at)
  if (!b) return `Since ${when(a)} ${at}`
  if (!a) return `Until ${when(b)} ${at}`
  const exact = a.length > 4 && b.length > 4
  const months = (b.slice(0, 4) - a.slice(0, 4)) * 12 + (exact ? b.slice(5, 7) - a.slice(5, 7) + 1 : 0)
  if (months < 1) return `In ${a.slice(0, 4)} ${at}`
  if (exact && months < 18) return `${capital(count(months, 'month'))} ${at}`
  return `About ${count(Math.round(months / 12), 'year')} ${at}`
}

const spanOf = ({ startDate: a, endDate: b }) => {
  if (a && b) return a.slice(0, 4) === b.slice(0, 4) ? a.slice(0, 4) : `${a.slice(0, 4)} to ${b.slice(0, 4)}`
  return a ? `Since ${a.slice(0, 4)}` : b.slice(0, 4)
}

// Words of a skill that are printed elsewhere on the sheet, as cross-references.
const COMMON = new Set(['design', 'designs', 'project', 'projects', 'working', 'people', 'other', 'about', 'their', 'which', 'every', 'where', 'there', 'first', 'management', 'development'])
const stems = (text) =>
  (text.toLowerCase().match(/[\p{L}\p{M}]{5,}/gu) || []).filter((w) => !COMMON.has(w)).map((w) => [w.replace(/s$/, ''), w])

function crossReferences(keywords, places) {
  const found = []
  const used = new Set()
  for (const [stem, word] of keywords.flatMap(stems)) {
    if (used.has(stem)) continue
    const p = places.find((x) => x.stems.has(stem))
    if (p) {
      used.add(stem)
      found.push(`“${word}” in ${p.name}`)
    }
  }
  return found.slice(0, 3)
}

function waterfall(jobs) {
  const n = jobs.length
  let before = null
  let newest = null
  return jobs.map((job, i) => {
    const text = job.position || job.name
    const style = styleOf(text, 400)
    const size = {}
    for (const w of WIDTHS) {
      // equal ratio steps, so any number of jobs ends at the same floor. A phone is too narrow for the top
      // size, so there the steps start from the size the first line came out at.
      const top = w === 'p' && before ? newest[w] : TOP
      const step = n === 1 ? top : top * (FLOOR / top) ** (i / (n - 1))
      const fits = stepDown(text, style, { from: step, floor: FLOOR, width: ROOM[w], lines: w === 'p' ? 3 : 2 })
      size[w] = before ? Math.min(fits, before[w]) : fits
    }
    before = size
    newest = newest || size
    return {
      text,
      style,
      size,
      employer: job.position ? job.name : '',
      url: job.url,
      years: period(job.startDate, job.endDate),
      note: { head: stay(job), body: paragraphs(job.summary) },
    }
  })
}

export function setSheet(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const shows = (k) => asked.includes(k)
  const side = extras.sideProject
  const where = place(basics.location)
  const about = shows('about')
  const jobs = shows('work') ? work : []
  const made = shows('projects') ? projects : []
  const schools = shows('education') ? education : []

  // the name
  const nameStyle = styleOf(basics.name, 900)
  const leading = nameStyle.family.latin ? 0.9 : 1.3
  const name = {
    text: basics.name,
    words: basics.name.split(/\s+/),
    style: nameStyle,
    leading,
    fit: Object.fromEntries(WIDTHS.map((w) => [w, fitName(basics.name, nameStyle, { ...NAME_ROOM[w], leading })])),
    note: basics.label || where ? { head: basics.label || where, body: basics.label && where ? [where] : [] } : null,
  }
  if (!name.note && work[0]) name.note = { head: both(work[0].position, work[0].name), body: [] }

  // the sentence under it, and the paragraph it was taken from
  const [opening, ...others] = paragraphs(basics.summary)
  const [sentence, tail] = opening ? firstSentence(opening) : ['', '']
  const leadText = about ? sentence || basics.label : ''
  let lead = null
  if (leadText) {
    const style = styleOf(leadText, 300)
    lead = {
      text: leadText,
      style,
      size: {
        d: stepDown(leadText, style, { from: 48, floor: 22, width: NAME_ROOM.d.width, lines: 2 }),
        t: stepDown(leadText, style, { from: 48, floor: 20, width: ROOM.t, lines: 4 }),
        p: stepDown(leadText, style, { from: 30, floor: 16, width: ROOM.p, lines: 6 }),
      },
      note: extras.why ? { head: 'Why', body: paragraphs(extras.why) } : where ? { head: 'Written in', body: [where] } : null,
    }
  }
  const rest = about ? [tail, ...others].filter(Boolean) : []
  const years = [...jobs, ...made].map((x) => x.startDate.slice(0, 4)).filter(Boolean).sort()
  const tally = [jobs.length && count(jobs.length, 'post'), made.length && count(made.length, 'project'), schools.length && count(schools.length, 'school')].filter(Boolean)

  // middle sizes: a word, a name, a phrase
  const phrase = (text, weight, italic, from, floor, lines) => {
    const style = styleOf(text, weight, italic)
    return {
      text,
      style,
      size: Object.fromEntries(WIDTHS.map((w) => [w, stepDown(text, style, { from: from[w], floor, width: from[`${w}w`] || ROOM[w], lines: lines[w] })])),
    }
  }
  const [outsideFirst, outsideRest] = extras.outside ? firstSentence(paragraphs(extras.outside).join(' ')) : ['', '']
  const middle = []
  const half = shows('outside') && interests.length > 0 && shows('sideProject') && side.name
  if (shows('outside') && interests.length) {
    const [first, ...more] = interests
    middle.push({
      ...phrase(first.name, 100, true, { d: 72, t: 72, p: 72, dw: half ? 520 : 0 }, 24, { d: 1, t: 1, p: 2 }),
      also: more.map((x) => x.name),
      wide: true,
      note: {
        head: 'Outside work',
        body: extras.outside ? paragraphs(extras.outside) : first.keywords.length ? [first.keywords.join(', ')] : [],
      },
    })
  } else if (outsideFirst && shows('outside')) {
    middle.push({
      ...phrase(outsideFirst, 200, true, { d: 36, t: 36, p: 26 }, 18, { d: 2, t: 3, p: 5 }),
      full: true,
      note: { head: 'Outside work', body: outsideRest ? [outsideRest] : [] },
    })
  }
  if (shows('sideProject') && side.name) {
    middle.push({
      ...phrase(side.name, 800, false, { d: half ? 30 : 60, t: 36, p: 36, dw: half ? 264 : 0 }, 20, { d: 2, t: 2, p: 3 }),
      href: side.url,
      full: !half,
      note: { head: 'Side project', body: paragraphs(side.description) },
    })
  }
  if (shows('how') && extras.how) {
    const [first, after] = firstSentence(paragraphs(extras.how).join(' '))
    middle.push({
      ...phrase(first, 400, true, { d: 36, t: 36, p: 26 }, 18, { d: 2, t: 3, p: 5 }),
      full: true,
      note: { head: 'How I work', body: after ? [after] : [] },
    })
  }

  // text sizes
  const texts = []
  if (rest.length) {
    texts.push({
      kind: 'text',
      style: styleOf(rest.join(' '), 400),
      size: three(14),
      paragraphs: rest,
      note: tally.length ? { head: 'On this sheet', body: [`${capital(tally.join(', '))}.${years.length ? ` The earliest is from ${years[0]}.` : ''}`] } : null,
    })
  }
  if (shows('next') && extras.next) {
    const text = paragraphs(extras.next).join(' ')
    const size = text.length > 220 ? 12 : text.length > 110 ? 16 : 22
    texts.push({ kind: 'next', style: styleOf(text, 600), size: three(size), paragraphs: [text], note: { head: 'Next', body: ['What I would like to work on after this.'] } })
  }
  const small = jobs.filter((j) => j.highlights.length)
  if (small.length) {
    const points = small.reduce((n, j) => n + j.highlights.length, 0)
    const all = small.flatMap((j) => [j.name, ...j.highlights]).join(' ')
    texts.push({
      kind: 'small',
      long: all.length > 900,
      style: styleOf(all, 400),
      size: { d: 8, t: 9, p: 10 },
      runs: small.map((j) => ({ name: j.name, text: j.highlights.map((h) => (/[.!?。！？।؟]$/.test(h) ? h : `${h}.`)).join(' ') })),
      note: { head: 'The small print', body: [`${capital(count(points, 'particular'))} from ${small.length === 1 ? small[0].name : `${words(small.length)} of the posts above`}.`] },
    })
  }

  // projects
  const cell = (p, i) => {
    const [weight, italic] = PROJECT_STYLES[i % PROJECT_STYLES.length]
    const body = p.highlights
    const head = spanOf(p) || (body.length || p.keywords.length ? p.name : made.length > 1 ? `Project ${words(i + 1)} of ${words(made.length)}` : '')
    if (p.keywords.length) body.push(p.keywords.join(', '))
    return {
      name: p.name,
      text: p.description,
      href: p.url,
      years: period(p.startDate, p.endDate),
      style: i < SPECIMENS ? styleOf(`${p.name} ${p.description}`, weight, italic) : styleOf(`${p.name} ${p.description}`, 400),
      note: head ? { head, body } : null,
    }
  }
  // copies the highlights, so the résumé itself is never changed
  const cells = made.map((p, i) => cell({ ...p, highlights: [...p.highlights] }, i))

  // skills
  const places = [
    ...made.map((p) => ({ name: p.name, text: [p.name, p.description, ...p.keywords, ...p.highlights].join(' ') })),
    ...jobs.map((j) => ({ name: j.name, text: [j.name, j.position, j.summary, ...j.highlights].join(' ') })),
  ].map((p) => ({ name: p.name, stems: new Set(stems(p.text).map(([stem]) => stem)) }))
  const total = skills.reduce((n, k) => n + (k.keywords.length || 1), 0)
  const families = (shows('skills') ? skills : []).map((k) => {
    const set = k.keywords.length ? k.keywords : [k.name]
    const refs = crossReferences(set, places)
    return {
      name: k.name,
      set,
      style: styleOf(set.join(' '), 400),
      note: {
        head: skills.length > 1 ? `${capital(words(set.length))} of the ${words(total)} entries in this set` : `${capital(count(total, 'entry', 'entries'))} in this set`,
        body: refs.length ? [`Also printed on this sheet: ${refs.join('; ')}.`] : [],
      },
    }
  })

  const contact = shows('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  if (contact.length) {
    contact[0].style = styleOf(contact[0].text, 500)
    contact[0].size = Object.fromEntries(WIDTHS.map((w) => [w, stepDown(contact[0].text, contact[0].style, { from: { d: 40, t: 36, p: 26 }[w], floor: 14, width: ROOM[w] - 90, lines: 1 })]))
  }

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
  const runOn = jobs.slice(WATERFALL)
  return {
    rtl: Boolean(nameStyle.family.rtl),
    family: nameStyle.family.name,
    strip: [basics.label, where].filter(Boolean),
    name,
    lead,
    jobs: waterfall(jobs.slice(0, WATERFALL)),
    runOn: runOn.length
      ? {
          style: styleOf(runOn.map((j) => `${j.position} ${j.name}`).join(' '), 400),
          jobs: runOn.map((j) => ({ title: j.position || j.name, rest: both(j.position && j.name, period(j.startDate, j.endDate)), summary: j.summary })),
          note: { head: `${capital(count(runOn.length, 'earlier post'))}`, body: ['Run on, to keep the waterfall to twelve lines.'] },
        }
      : null,
    middle,
    texts,
    projects: cells.slice(0, SPECIMENS),
    moreProjects: cells.slice(SPECIMENS),
    skills: families,
    education: schools.map((e) => ({
      text: degree(e) || e.institution,
      school: degree(e) ? e.institution : '',
      url: e.url,
      style: styleOf(degree(e) || e.institution, 500),
      note: spanOf(e) ? { head: spanOf(e), body: e.startDate && e.endDate && e.startDate.slice(0, 4) !== e.endDate.slice(0, 4) ? [`About ${count(e.endDate.slice(0, 4) - e.startDate.slice(0, 4), 'year')}.`] : [] } : null,
    })),
    contact,
  }
}
