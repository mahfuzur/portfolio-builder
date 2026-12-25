// Cuts a résumé down to one minute.
//
// A beat is one screen of large type: `head` (heavy) and `text` (light), or `words` that arrive one by one.
// Three rules hold for all of them:
//   - the words are the résumé's own, in the résumé's own order, or a plain count of its entries;
//   - a sentence is shown whole or not at all. One that is too long for a screen is split over two or three
//     beats that follow each other, never cut short;
//   - a beat holds twelve words at most.
import { host, paragraphs, period, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const LABELS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }

const MINUTE = 60000
const MOST = 12 // words on a screen
const JOBS = 5
const PROJECTS = 3
const SQUEEZE = 0.95 // the least of its comfortable reading time a beat may get
const STRETCH = 2.2 // and the most. A résumé that cannot fill the minute at this is given fewer seconds
const ROOMY = 40000 // with this much to say, no more is looked for

// ---- measuring text ----

// scripts written without spaces: Chinese, Japanese, Thai, Lao, Khmer, Burmese
const DENSE = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[\ud840-\ud87f][\udc00-\udfff]/g
const dense = (text) => (text.match(DENSE) || []).length

// how wide a text is, counted in average Latin letters
export const width = (text) => [...text].length + dense(text) * 0.85

// how many words it reads as. Two signs of a dense script, or eight letters of an endless word, count as one.
export function wordCount(text) {
  const n = text
    .split(/\s+/)
    .filter(Boolean)
    .reduce((sum, w) => sum + (dense(w) ? Math.ceil(dense(w) / 2) : Math.max(1, Math.ceil([...w].length / 24))), 0)
  return n
}

// comfortable time for one screen: a moment to find it, then sixteen letters (or five dense signs) a second
function readingTime(text) {
  const d = dense(text)
  return 900 + (([...text].length - d) / 16) * 1000 + (d / 5) * 1000
}

// ---- cutting text ----

// Sentences, leaving "Dr. Vale", "No. 4" and single initials whole.
export function sentences(text) {
  const out = []
  let from = 0
  const end = /[.!?…]+["”’)]*\s+|[。！？]+["”」』]*\s*/g
  for (let m; (m = end.exec(text)); ) {
    const before = text.slice(from, m.index)
    const next = text.slice(m.index + m[0].length)
    const last = before.split(/\s+/).pop()
    if (m[0][0] === '.' && (/^\p{Lu}\p{L}{0,2}$/u.test(last) || /^\p{Ll}/u.test(next))) continue
    out.push(text.slice(from, m.index + m[0].length).trim())
    from = m.index + m[0].length
  }
  const rest = text.slice(from).trim()
  if (rest) out.push(rest)
  return out
}

const JOINTS = /\s(?=(?:and|or|but|so|that|which|who|where|when|while|because|with|without|instead|into|for|from|by|to)\s)/g

// One sentence as screens of twelve words at most: at a comma if there is one in a good place, else before a
// joining word, else between two words.
export function pieces(text) {
  if (wordCount(text) <= MOST) return [text]
  let best = null
  const weigh = (at, cost) => {
    const a = text.slice(0, at).trim()
    const b = text.slice(at).trim()
    if (!a || !b) return
    const [l, r] = [wordCount(a), wordCount(b)]
    if (Math.min(l, r) < 2) return
    const score = Math.max(l, r) + cost
    if (!best || score < best.score) best = { score, a, b }
  }
  for (const m of text.matchAll(/[,;:–—،؛](?=\s)|[，、；：]/g)) weigh(m.index + 1, 0)
  for (const m of text.matchAll(JOINTS)) weigh(m.index, 3)
  if (!best || best.score > MOST + 3)
    for (const m of text.matchAll(/\s+/g)) weigh(m.index, text.slice(0, m.index).split(/\s+/).pop().length < 4 ? 7 : 5)
  if (!best && dense(text)) {
    const signs = [...text]
    weigh(signs.slice(0, Math.ceil(signs.length / 2)).join('').length, 9)
  }
  return best ? [...pieces(best.a), ...pieces(best.b)] : [text]
}

// Whole sentences from the start of a text, as many as fit in `most` screens. Short ones share a screen.
function opening(text, most) {
  const out = []
  for (const line of sentences(text)) {
    const last = out[out.length - 1]
    if (last && wordCount(`${last} ${line}`) <= MOST) {
      out[out.length - 1] = `${last} ${line}`
      continue
    }
    const cut = pieces(line)
    if (out.length + cut.length > most) break
    out.push(...cut)
  }
  return out
}

// A title and what belongs to it: on one screen if they fit, otherwise one after the other.
function pair(head, text, of = '') {
  if (!text) return pieces(head).map((h) => ({ head: h }))
  const cut = pieces(text)
  const first = wordCount(head) + wordCount(cut[0]) <= MOST
  return [
    ...(first ? [{ head, text: cut[0] }] : pieces(head).map((h) => ({ head: h }))),
    ...cut.slice(first ? 1 : 0).map((t) => ({ text: t, of })),
  ]
}

// ---- choosing ----

export const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
const startOf = (x) => x.startDate || x.endDate
// Only a job without an end is known to go on. A project or a school with one date gets that year alone.
export const span = (x) => (x.startDate && !x.endDate ? year(x.startDate) : period(x.startDate, x.endDate))

// the one sentence under the name
export function firstLine({ basics, work }) {
  const line = sentences(paragraphs(basics.summary)[0] || '')[0]
  if (line) return line
  if (basics.label) return basics.label
  return work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
}

export function linksOf({ basics }) {
  return [
    basics.email && { key: 'email', label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { key: 'url', label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p, i) => ({ key: `p${i}`, label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
}

// The entries a person named in the settings come first, then the others as listed.
function ranked(list, first) {
  const all = list.map((item, i) => ({ item, i }))
  const at = ({ item }) => {
    const n = first.indexOf(item.name.toLowerCase())
    return n < 0 ? first.length : n
  }
  return all.sort((a, b) => at(a) - at(b) || a.i - b.i)
}

// Oldest first. Without a date on every one of them the list is only turned round.
function byAge(slots) {
  const turned = [...slots].reverse()
  return turned.every((x) => x.date) ? turned.sort((a, b) => a.date.localeCompare(b.date)) : turned
}

const timeOf = (frames) => frames.reduce((sum, f) => sum + (f.words ? 1400 + f.words.length * 750 : readingTime([f.head, f.text].filter(Boolean).join(' '))), 0)

function choose(resume, on, first) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const slots = [] // everything that has a place in the minute; `frames` are its beats
  const upgrades = [] // more about something already in it, best first
  const spares = [] // only when there is time to fill

  // About: who, then what they care about
  const about = []
  if (on('about')) {
    const label = pieces(basics.label)
    about.push({ section: 'about', key: 'who', frames: pair(basics.name, label.length <= 3 ? basics.label : '') })
    const [head, ...more] = sentences(paragraphs(basics.summary)[0] || '')
    const rest = [more.join(' '), ...paragraphs(basics.summary).slice(1)].filter(Boolean)
    const told = [
      ['why', paragraphs(extras.why)[0]],
      ...rest.map((t) => ['summary', t]),
      ['how', paragraphs(extras.how)[0]],
      ['outside', paragraphs(extras.outside)[0] || interests.map((x) => x.name).join(', ')],
      ['next', paragraphs(extras.next)[0]],
      ['summary', head],
    ]
      .filter(([, t]) => t)
      .map(([key, t]) => ({ section: 'about', key, frames: opening(t, 2).map((text) => ({ text })) }))
      .filter((x) => x.frames.length)
    if (told[0]) about.push(told[0])
    for (const x of told.slice(1)) spares.push(() => about.push(x))
  }

  // Experience: a beat for each of five jobs, and what changed there while there is room
  let jobs = []
  if (on('experience')) {
    jobs = ranked(work, first)
      .slice(0, JOBS)
      .map(({ item: w, i }) => {
        const role = w.position && pieces(w.position).length <= 3 ? w.position : ''
        return {
          section: 'experience',
          key: `work-${i}`,
          date: startOf(w),
          when: period(w.startDate, w.endDate),
          frames: role ? pair(role, w.name) : pair(w.name, ''),
          told: [...w.highlights, sentences(w.summary)[0]].filter(Boolean).map(pieces).filter((p) => p.length <= 2).map((p) => p.map((text) => ({ text, of: w.name }))),
        }
      })
    for (const j of jobs.slice(0, JOBS - jobs.length)) if (j.told[0]) upgrades.push(() => j.frames.push(...j.told.shift()))
    for (let n = 0; n < 4; n++) for (const j of jobs) spares.push(() => j.told[0] && j.frames.push(...j.told.shift()))
  }

  // Projects: what was made, in one beat each; the first ones in full while there is room
  let made = []
  if (on('projects')) {
    made = ranked(projects, first)
      .slice(0, PROJECTS)
      .map(({ item: p, i }) => {
        const slot = { section: 'projects', key: `projects-${i}`, date: p.endDate || p.startDate, when: span(p) }
        const whole = sentences(p.description)[0]
        const fits = [whole, ...p.highlights].filter(Boolean).find((t) => wordCount(`${p.name} ${t}`) <= MOST)
        const tags = []
        for (const k of p.keywords) if (wordCount([p.name, ...tags, k].join(' ')) <= MOST) tags.push(k)
        slot.frames = pair(p.name, fits || tags.join(', '), p.name)
        const full = whole && whole !== fits && pieces(whole).length <= 3 ? pair(p.name, whole, p.name) : null
        if (full) upgrades.push(() => (slot.frames = full))
        for (const t of p.highlights) if (t !== fits && pieces(t).length <= 2) spares.push(() => slot.frames.push(...pieces(t).map((text) => ({ text, of: p.name }))))
        return slot
      })
  }

  // Skills: five of them, taken from each group in turn
  const known = []
  if (on('skills')) {
    const groups = skills.map((g) => (g.keywords.length ? g.keywords : [g.name]))
    const all = []
    for (let n = 0; n < Math.max(0, ...groups.map((g) => g.length)); n++) for (const g of groups) if (g[n] && !all.includes(g[n])) all.push(g[n])
    const five = []
    for (const k of all) if (five.length < 5 && wordCount([...five, k].join(' ')) <= MOST) five.push(k)
    if (five.length) known.push({ section: 'skills', key: 'skills', frames: [{ words: five, of: five.length < all.length ? `${five.length} of ${all.length} skills` : '' }] })
  }

  // Education: the latest, in its place among the years
  const learned = []
  if (on('education') && education.length) {
    const { item: e, i } = ranked(education.map((x) => ({ ...x, name: x.institution })), first)[0]
    const title = degree(e)
    const frames = title && pieces(title).length <= 3 ? pair(title, e.institution) : pair(e.institution, '')
    if (education.length > 1) frames[0].of = `1 of ${education.length} places of study`
    learned.push({ section: 'education', key: `education-${i}`, date: startOf(e), when: span(e), frames })
  }

  const all = () => [...about, ...jobs, ...made, ...known, ...learned]
  const total = () => all().reduce((sum, x) => sum + timeOf(x.frames), 0)
  const limit = MINUTE / SQUEEZE
  // takes a step only if the minute can still hold everything
  const attempt = (step) => {
    const kept = all().map((x) => [x, [...x.frames], x.told && [...x.told]])
    const size = about.length
    step()
    if (total() <= limit) return
    about.length = size
    for (const [x, frames, told] of kept) Object.assign(x, { frames, told })
  }
  upgrades.forEach(attempt)
  for (const step of spares) if (total() < ROOMY) attempt(step)
  // still too much: the lowest ranked go, last things first
  const drop = [made, known, learned, about, jobs]
  while (total() > limit && all().length > 1) drop.find((l) => l.length > (l === about || l === jobs ? 1 : 0))?.pop() ?? about.pop()

  // say so when some were left out
  const count = (list, of, word) => (list.length && list.length < of ? [{ section: list[0].section, key: '', frames: [{ head: `${list.length} of ${of} ${word}`, text: 'The rest are in the full text.' }] }] : [])
  // schooling goes to where it falls in the years; without dates, before the first job
  const life = [...jobs, ...learned]
  slots.push(...about, ...count(jobs, work.length, 'jobs'), ...byAge(life), ...count(made, projects.length, 'projects'), ...byAge(made), ...known)
  return slots
}

// ---- the minute ----

export function makeMinute(resume, { sections = SECTIONS, first = [] } = {}) {
  const on = (k) => sections.includes(k)
  const beats = choose(resume, on, first).flatMap((slot) =>
    slot.frames.map((f) => ({ head: '', text: '', of: '', ...f, section: slot.section, key: slot.key, year: Number(year(slot.date)) || null, when: slot.when || '' }))
  )

  // Every beat gets its reading time, and all are stretched or squeezed alike to fill the minute exactly.
  const needs = beats.map((b) => timeOf([b]))
  const need = needs.reduce((a, b) => a + b, 0)
  // A shorter clock has an even number of seconds, so that the slower pace ends on a whole second too.
  const most = need * STRETCH
  const total = most >= MINUTE ? MINUTE : most >= 10000 ? Math.floor(most / 10000) * 10000 : Math.max(4000, Math.floor(most / 2000) * 2000)
  let at = 0
  beats.forEach((b, i) => {
    b.start = Math.round((at / need) * total)
    at += needs[i]
    b.end = Math.round((at / need) * total)
  })

  // The last beat lands as the clock reaches nought, and stays.
  const dated = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean).map((d) => Number(year(d)))
  const goingOn = resume.work.some((w) => w.startDate && !w.endDate)
  const shown = beats.some((b) => b.year)
  const from = shown ? Math.min(...beats.map((b) => b.year || Infinity)) : null
  const to = shown ? Math.max(...dated) : null
  const since = shown ? Math.min(...dated) : null // of the whole résumé, not only of what the minute has room for
  const links = on('contact') ? linksOf(resume) : []
  beats.push({
    section: links.length ? 'contact' : '',
    key: 'contact',
    head: resume.basics.name,
    // an endless address is shown by its site; the link itself is whole, and so is the full text
    text: links.length ? (links[0].key !== 'email' && links[0].text.length > 40 ? host(links[0].href) : links[0].text) : resume.basics.label,
    of: '',
    links,
    year: to,
    when: shown ? (goingOn ? `${since}–now` : since === to ? '' : `${since}–${to}`) : '',
    start: total,
    end: total,
    last: true,
  })

  // the year on the counter at each beat: undated beats keep the one before them
  let standing = from
  for (const b of beats) b.stands = standing = b.year || standing
  return { beats, total, hasYears: shown }
}

// ---- small words ----

const TENS = { 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 9: 'nine', 10: 'ten', 12: 'twelve', 15: 'fifteen', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety' }
export function spoken(seconds) {
  if (seconds === 60) return 'one minute'
  const n = Math.round(seconds)
  return `${TENS[n] || (TENS[n - (n % 10)] && n % 10 === 5 ? `${TENS[n - 5]}-five` : n)} seconds`
}
export const stamp = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

// Is this person's text written from right to left?
export function rightToLeft({ basics, work }) {
  const text = [basics.name, basics.label, basics.summary, ...work.map((w) => w.position)].join(' ')
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return rtl > (text.match(/\p{L}/gu) || []).length / 2
}
