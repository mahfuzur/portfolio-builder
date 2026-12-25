// Turns a résumé into the words of the book: the lines of the title page, and the plates that have something to hold.
import { paragraphs, period, place } from '../../lib/format'
import { hasLetters, width } from './widths'

const ALL = ['reader', 'work', 'projects', 'skills', 'education', 'sundry', 'contact']
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI']
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const DIE = 45869 // put before each title so that these six titles give six borders that differ in every part
export const MEDALLIONS = 8 // works beyond these are listed as entries

export const inWords = (n) => WORDS[n] || String(n)
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const strong = (t) => (t.match(/\p{L}/u) || [''])[0]
export const isRtl = (t) => RTL.test(strong(t))

// One or two letters for a medallion. Scripts whose letters join are left whole: their first letter alone.
export function initials(name) {
  const parts = name.split(/\s+/).map((w) => (w.match(/\p{L}|\p{N}/u) || [''])[0]).filter(Boolean)
  if (!parts.length) return ''
  if (parts.length === 1 || !/\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Greek}/u.test(parts[0])) return parts[0].toLocaleUpperCase()
  return (parts[0] + parts[parts.length - 1]).toLocaleUpperCase()
}

// The first sentence, when it is short enough to stand under a name.
function oneSentence(text) {
  const p = paragraphs(text)[0]
  if (!p) return ''
  const m = p.match(/^.*?[.!?。！？]["”’]?(?=\s|$)/u)
  const s = (m ? m[0] : p).replace(/\s+/g, ' ')
  // very short pieces are more likely "St." or "Dr." than a sentence
  return s.length > 170 || s.length < 12 ? '' : s
}

// Splits a name over two lines so that the longer line is as short as it can be.
function twoLines(name, face) {
  const words = name.split(/\s+/)
  let best = [name]
  let least = width(name, face)
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...lines.map((l) => width(l, face)))
    if (w < least) {
      least = w
      best = lines
    }
  }
  return { lines: best, em: least }
}

// The name goes in the fat face on one line while it stays the largest thing on the page. Longer names move to the
// condensed face and may take two lines. Names in other scripts are set in the serif for that script.
function setName(name) {
  if (!hasLetters(name)) {
    const one = width(name, 'other')
    return one > 8 ? { face: 'other', ...twoLines(name, 'other') } : { face: 'other', lines: [name], em: one }
  }
  const fat = width(name, 'fat')
  if (fat <= 8.6) return { face: 'fat', lines: [name], em: fat }
  const slim = width(name, 'slim')
  return slim <= 7.4 ? { face: 'slim', lines: [name], em: slim } : { face: 'slim', ...twoLines(name, 'slim') }
}

const longestWord = (t, face) => Math.max(...t.split(/\s+/).map((w) => width(w, face)))

// A line for a playbill: its face, and how wide it would be at a size of 1.
export function billLine(text, face) {
  const f = hasLetters(text) ? face : 'other'
  const shown = f === 'fat' || f === 'other' ? text : text.toUpperCase()
  return { text, face: f, em: width(shown, f), word: longestWord(shown, f) }
}

const earliest = (list) => list.map((j) => j.startDate || j.endDate).filter(Boolean).sort()[0]?.slice(0, 4)

function workLead(work) {
  const n = work.length
  const since = earliest(work)
  if (n === 1) return since && !work[0].endDate ? `A single employment, begun in ${since} and still held.` : 'A single employment, entered here with the hand pointing to it.'
  return `Here are ${inWords(n)} employments, the latest set down first${since ? ` and the earliest begun in ${since}` : ''}.`
}
function projectLead(n) {
  if (n === 1) return 'A single work, shown in a medallion of its own.'
  if (n <= MEDALLIONS) return `${cap(inWords(n))} works, each shown in a medallion of its own.`
  return `${cap(inWords(n))} works: the first ${inWords(MEDALLIONS)} in medallions, the rest entered below them.`
}
function skillLead(skills) {
  const heads = skills.length
  const n = skills.reduce((sum, g) => sum + g.keywords.length, 0)
  if (!n) return heads === 1 ? 'A single accomplishment.' : `${cap(inWords(heads))} accomplishments, one to a line.`
  return `Under ${inWords(heads)} head${heads === 1 ? '' : 's'}, ${inWords(n)} accomplishment${n === 1 ? '' : 's'}.`
}
function schoolLead(list) {
  return list.length === 1 ? 'One course of instruction, as follows.' : `Of instruction, ${inWords(list.length)} courses, the latest set down first.`
}

export function makeBook(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => ALL.includes(k)) : ALL
  const on = (k) => wanted.includes(k)
  const side = extras.sideProject
  const twist = typeof settings?.ornament === 'string' ? settings.ornament : ''

  const reader = [...paragraphs(basics.summary), ...paragraphs(extras.why)]
  const sundry = [
    { key: 'how', title: 'Of Method', text: paragraphs(extras.how) },
    { key: 'outside', title: 'Of Leisure', text: paragraphs(extras.outside), list: interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)) },
    { key: 'next', title: 'Of What Is Next', text: paragraphs(extras.next) },
    { key: 'side', title: 'A Private Undertaking', text: paragraphs(side.description), name: side.name, url: side.url },
  ].filter((s) => s.text.length || s.list?.length || s.name)

  const plates = [
    { key: 'reader', title: 'To the Reader', has: reader.length, reader },
    { key: 'work', title: 'Of Employments', has: work.length, lead: workLead(work), work },
    { key: 'projects', title: 'Works and Undertakings', has: projects.length, lead: projectLead(projects.length), projects },
    { key: 'skills', title: 'Accomplishments', has: skills.length, lead: skillLead(skills), skills },
    { key: 'education', title: 'Instruction', has: education.length, lead: schoolLead(education), education },
    { key: 'sundry', title: 'Sundry Particulars', has: sundry.length, sundry },
  ]
    .filter((p) => p.has && on(p.key))
    .map((p, i) => ({ ...p, number: NUMERALS[i], seed: `${DIE} ${p.title} ${twist}`.trim() }))

  const have = (k) => plates.some((p) => p.key === k)
  // what the title page says the book is
  let words = [have('projects') && 'Works', have('work') && 'Employments'].filter(Boolean)
  if (!words.length) words = [have('skills') ? 'Accomplishments' : have('education') ? 'Instruction' : 'Particulars']

  const label = basics.label
  const ornate = label && hasLetters(label) && width(label.toUpperCase(), 'ewert') <= 19
  const links = []
  if (on('contact')) {
    if (basics.url) links.push({ name: 'Website', url: basics.url })
    for (const p of basics.profiles) links.push({ name: p.network, url: p.url, username: p.username })
  }
  return {
    rtl: isRtl(basics.name),
    name: setName(basics.name),
    initials: initials(basics.name),
    image: basics.image,
    words,
    label: label && (ornate ? { ...billLine(label, 'ewert') } : { text: label, face: 'small' }),
    sentence: oneSentence(basics.summary) || oneSentence(extras.why),
    place: place(basics.location),
    plates,
    email: on('contact') ? basics.email : '',
    links,
    seed: `${basics.name} ${twist}`.trim(),
  }
}

export const years = period
