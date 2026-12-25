// Turns a résumé into the post on the table: one row per envelope, and the letter inside it.
import { host, paragraphs, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'story', 'contact']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff]/g
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHEET = 180 // words on one sheet
const DIVIDE = 12 // more letters than this are divided by year
const BUNDLE = 20 // with this many letters the oldest are tied up in a bundle
const KEEP = 5 // dated rows that always stay out of the bundle

// a steady number from a text, so an envelope looks the same on every visit
export function seedOf(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// "2021-03" -> { top: "Mar", bottom: "2021", long: "March 2021" }
function stampDate(date) {
  if (!date) return null
  const [y, m, d] = date.split('-')
  const month = m && MONTHS[Number(m) - 1]
  if (!month) return { top: '', bottom: y, long: y }
  return { top: `${d ? `${Number(d)} ` : ''}${month.slice(0, 3)}`, bottom: y, long: `${d ? `${Number(d)} ` : ''}${month} ${y}` }
}
const long = (date) => stampDate(date)?.long || ''
function span(start, end) {
  if (start && end) return start === end ? long(start) : `${long(start)} to ${long(end)}`
  if (start) return `Since ${long(start)}`
  return end ? `Until ${long(end)}` : ''
}
const fromTo = (start, end) => {
  if (start && end) return start === end ? ` in ${long(start)}` : ` from ${long(start)} to ${long(end)}`
  if (start) return ` since ${long(start)}`
  return end ? ` until ${long(end)}` : ''
}

// "I design parks. Most of ..." -> ["I design parks.", "Most of ..."]. "1.2 km" stays whole.
const sentences = (text) =>
  text
    .replace(/([.!?]["'”’)]*)\s+/g, '$1\u0000')
    .replace(/([。！？])/g, '$1\u0000')
    .split('\u0000')
    .map((x) => x.trim())
    .filter(Boolean)

const wordsIn = (text) => {
  const wide = (text.match(WIDE) || []).length
  return text.replace(WIDE, ' ').split(/\s+/).filter(Boolean).length + Math.ceil(wide / 2)
}

// A letter goes on over a new sheet after 180 words. A paragraph is only broken between sentences.
function sheets(body) {
  const out = [[]]
  let used = 0
  const put = (text, joined) => {
    const n = wordsIn(text)
    if (used && used + n > SHEET) {
      out.push([])
      used = 0
      joined = false
    }
    const sheet = out[out.length - 1]
    if (joined) sheet[sheet.length - 1] += ` ${text}`
    else sheet.push(text)
    used += n
  }
  for (const p of body) {
    if (used + wordsIn(p) <= SHEET) put(p, false)
    else sentences(p).forEach((x, i) => put(x, i > 0))
  }
  return out
}

// A line from a list becomes a sentence in a letter.
const said = (text) => (/[\p{L}\p{N})\]]$/u.test(text) && !/[\u2e80-\ua4cf\uac00-\ud7af]$/.test(text) ? `${text}.` : text)

// Undated things keep their place beside their neighbours in the résumé, but get no postmark.
function keyed(list) {
  if (!list.some((x) => x.date)) return list
  let last = list.find((x) => x.date).date
  return list.map((x) => ({ ...x, key: (last = x.date || last) }))
}

export function sortPost(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const where = place(basics.location)
  const home = where || 'Home'
  const side = extras.sideProject

  const make = (row) => {
    const rnd = random(seedOf(row.id + row.from + row.about))
    const { body = [], ...letter } = row.letter || {}
    const date = stampDate(row.date)
    return {
      ...row,
      post: date,
      letter: row.letter && { place: row.from, title: row.about, ...letter, sheets: sheets(body) },
      seed: seedOf(row.from + row.id),
      // how far each end of the envelope sticks out of the stack
      left: Math.round(rnd() * 12 - 6),
      right: Math.round(rnd() * 12 - 6),
      tone: Math.floor(rnd() * 3),
      lining: Math.floor(rnd() * 4),
      tilt: Math.round(rnd() * 26 - 16),
    }
  }

  // The open letter. Its first line is the first sentence the person wrote about themselves.
  const first = []
  if (on('about')) {
    const about = paragraphs(basics.summary)
    const [lead = '', ...rest] = about.length ? sentences(about[0]) : []
    const body = [...(rest.length ? [rest.join(' ')] : []), ...about.slice(1), ...paragraphs(extras.why)]
    const likes = interests.map((i) => i.name).join(', ')
    const ps = extras.outside || (likes && `Outside work: ${likes}.`)
    if (lead || body.length || ps) {
      const start = lead ? { lead, body } : body.length ? { lead: sentences(body[0])[0], body: [sentences(body[0]).slice(1).join(' '), ...body.slice(1)].filter(Boolean) } : { lead: 'Thank you for stopping at the table.', body: [] }
      first.push(make({ id: 'about', kind: 'about', from: home, about: 'An introduction', letter: { ...start, title: basics.label, ps } }))
    }
  }

  const jobs = !on('work')
    ? []
    : work.map((w, i) => {
        const [ps, ...others] = w.highlights.map(said)
        const body = [...paragraphs(w.summary), ...others]
        const plain = w.position
          ? w.startDate && !w.endDate
            ? `I have been here as ${w.position}${fromTo(w.startDate)}.`
            : w.endDate
              ? `I was here as ${w.position}${fromTo(w.startDate, w.endDate)}.`
              : `I write to you from ${w.name}, as ${w.position}.`
          : `I write to you from ${w.name}.`
        return {
          id: `work-${i}`,
          kind: 'job',
          from: w.name,
          about: w.position || 'My work here',
          date: w.startDate || w.endDate,
          letter: { url: w.url, title: w.position, when: span(w.startDate, w.endDate), body: body.length ? body : [plain], ps },
        }
      })

  const works = !on('projects')
    ? []
    : projects.map((p, i) => {
        const [ps, ...others] = p.highlights.map(said)
        const body = [...paragraphs(p.description), ...others]
        return {
          id: `project-${i}`,
          kind: 'air',
          from: p.name,
          about: p.keywords.join(', ') || p.description || 'Something I made',
          date: p.startDate || p.endDate,
          letter: { url: p.url, title: '', when: span(p.startDate, p.endDate), body: body.length ? body : [`This one is about ${p.name}.`], ps, enclosed: p.keywords, seen: p.url },
        }
      })

  const schools = !on('education')
    ? []
    : education.map((e, i) => {
        const course = [e.studyType, e.area].filter(Boolean).join(' in ')
        const time = e.startDate && e.endDate ? `My time ran${fromTo(e.startDate, e.endDate)}.` : e.startDate ? `I came in ${long(e.startDate)}.` : e.endDate ? `The year was ${year(e.endDate)}.` : ''
        return {
          id: `school-${i}`,
          kind: 'school',
          from: e.institution,
          about: course || 'My studies here',
          date: e.startDate || e.endDate,
          letter: { url: e.url, title: course, when: span(e.startDate, e.endDate), body: [[course ? `The course was ${course}, here at ${e.institution}.` : `I studied here at ${e.institution}.`, time].filter(Boolean).join(' ')] },
        }
      })

  const all = [...keyed(jobs), ...keyed(works), ...keyed(schools)].map(make)
  const dated = all.filter((x) => x.key).sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0))

  const undated = all.filter((x) => !x.key)
  if (on('story')) {
    if (side.name)
      undated.push(make({ id: 'side', kind: 'air', from: side.name, about: 'Something on the side', letter: { url: side.url, title: 'On the side', body: side.description ? paragraphs(side.description) : [`This one is about ${side.name}.`], seen: side.url } }))
    if (extras.how) undated.push(make({ id: 'how', kind: 'note', from: home, about: 'How I work', letter: { body: paragraphs(extras.how) } }))
    if (extras.next) undated.push(make({ id: 'next', kind: 'note', from: home, about: 'What I would like next', letter: { body: paragraphs(extras.next) } }))
  }
  if (on('skills') && skills.length) undated.push(make({ id: 'circular', kind: 'circular', from: 'Printed circular', about: 'What I can do', skills }))

  const lines = [
    basics.email && { label: 'Email', text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url, named: Boolean(p.network) })),
  ].filter(Boolean)
  const reply = on('contact') && lines.length ? make({ id: 'reply', kind: 'reply', from: 'You', about: 'A reply', lines, where }) : null

  // Sorting: by year past twelve letters, and with twenty or more the oldest go into a bundle.
  const total = [...first, ...dated, ...undated].filter((x) => x.letter).length
  const out = total >= BUNDLE ? Math.max(KEEP, dated.length - (total - BUNDLE + 1)) : dated.length
  const byYear = (rows) => {
    if (total <= DIVIDE) return rows.length ? [{ id: `post-${rows[0].id}`, rows }] : []
    const groups = []
    for (const r of rows) {
      const label = year(r.key)
      const g = groups[groups.length - 1]
      if (g?.label === label) g.rows.push(r)
      else groups.push({ id: `y-${label}`, label, rows: [r] })
    }
    return groups
  }
  const old = dated.slice(out)
  const groups = [
    ...(first.length ? [{ id: 'first', rows: first }] : []),
    ...byYear(dated.slice(0, out)),
    ...(old.length ? [{ id: 'bundle', bundle: { count: old.length, years: [...new Set([year(old[old.length - 1].key), year(old[0].key)])].join(' to ') } }] : []),
    ...byYear(old).map((g) => ({ ...g, old: true })),
    ...(undated.length ? [{ id: 'undated', label: total > DIVIDE && dated.length ? 'No date' : '', rows: undated }] : []),
    ...(reply ? [{ id: 'reply', rows: [reply] }] : []),
  ]
  const rows = groups.flatMap((g) => g.rows || [])
  return {
    groups,
    openFirst: rows.find((r) => r.letter)?.id || '',
    count: rows.length,
    letters: total,
    writeBack: Boolean(reply),
    last: reply ? '' : rows[rows.length - 1]?.id,
    head: { name: basics.name, line: [basics.label, where].filter(Boolean) },
    rtl: RTL.test(basics.name),
  }
}
