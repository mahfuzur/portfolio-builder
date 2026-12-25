// The search itself: turns a résumé into a list of entries and answers a query from them.
// Plain functions, no network and no browser: the whole index is the résumé in the page.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const KINDS = ['work', 'projects', 'skills', 'education', 'questions', 'contact']
export const SECTION = { work: 'Work', projects: 'Projects', skills: 'Skills', education: 'Education', questions: 'Questions', contact: 'Contact', about: 'About' }

// words for a section that need not be written anywhere in the résumé
const ALSO = {
  work: 'work jobs employment experience career',
  projects: 'projects',
  skills: 'skills',
  education: 'education school studies degree',
  questions: 'questions',
  contact: 'contact email hire reach links',
  about: 'about profile bio',
}

// Dropped from a query when something else is left: "how do you work with schools" asks about schools and work.
const SMALL = new Set(
  'a an the of in on at for to and or with from by as is are was were be do does did has have had what how who why when where which you your yours i my me we our they their it its this that about tell show any can'.split(' ')
)

/* ---------- text ---------- */

const LETTER = /[\p{L}\p{N}]/u
// scripts written without spaces, or with small words joined on: matched anywhere, not only at the start of a word
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Arabic}\p{Script=Hebrew}]/u
const MARKS = /[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670]/g
const PLAIN = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', ł: 'l', ı: 'i', þ: 'th', '’': "'" }

const folded = new Map()
// Lower case without accents, and for every letter of the result its place in the original.
function fold(text) {
  let hit = folded.get(text)
  if (hit) return hit
  let f = ''
  const at = []
  let i = 0
  for (const ch of text) {
    let c = ch.toLowerCase().normalize('NFKD').replace(MARKS, '')
    c = PLAIN[c] ?? c
    for (let k = 0; k < c.length; k++) at.push(i)
    f += c
    i += ch.length
  }
  at.push(text.length)
  hit = { f, at }
  if (folded.size > 4000) folded.clear()
  folded.set(text, hit)
  return hit
}

const flat = (text) => fold(text).f.replace(/\s+/g, ' ').trim()

// "schools" also finds "school" and "schoolyard"
const stem = (w) => (/^[a-z]{4,}$/.test(w) && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)

// one key for "Waterfront" and "waterfronts"
const keyOf = (text) => flat(text).split(' ').map(stem).join(' ')

// Where a word is found in a text: whole words of the original, with exact ones marked.
function find(text, word) {
  if (!text) return []
  const { f, at } = fold(text)
  const w = stem(word)
  const joined = JOINED.test(w)
  const free = joined || !LETTER.test(w[0])
  const out = []
  for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + 1)) {
    const before = f[i - 1]
    if (!free && before && LETTER.test(before) && !JOINED.test(before)) continue
    let end = i + w.length
    if (!joined) while (end < f.length && LETTER.test(f[end]) && !JOINED.test(f[end])) end++
    const rest = f.slice(i + w.length, end)
    if (rest && /^\d$/.test(w)) continue // "Studio 2" does not ask for 2024
    out.push({ from: at[i], to: at[end], exact: !rest || rest === 's' })
    i = end - 1
  }
  return out
}

// The text in pieces, with the pieces that match marked.
export function mark(text, words) {
  if (!words?.length) return [{ t: text }]
  const hits = words.flatMap((w) => find(text, w)).sort((a, b) => a.from - b.from)
  const out = []
  let pos = 0
  for (const { from, to } of hits) {
    if (to <= pos) continue
    const start = Math.max(from, pos)
    if (start > pos) out.push({ t: text.slice(pos, start) })
    out.push({ t: text.slice(start, to), hit: true })
    pos = to
  }
  if (pos < text.length) out.push({ t: text.slice(pos) })
  return out
}

const sentences = (text) =>
  String(text || '')
    .replace(/([.!?؟…]["”’)]*)\s+/g, '$1\n')
    .replace(/([。！？])/g, '$1\n')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)

// width in Latin letters: a Han character takes two
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const width = (text) => Array.from(text).reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), 0)

/* ---------- the entries ---------- */

const MONTHS = 'January February March April May June July August September October November December'.split(' ')
export const when = (date) => {
  const [y, m] = String(date || '').split('-')
  return m ? `${MONTHS[Number(m) - 1] || ''} ${y}`.trim() : y
}
export const span = (a, b) => (a ? (a === b ? when(a) : `${when(a)} to ${b ? when(b) : 'now'}`) : when(b))

const recent = (x) => {
  const d = x.endDate || (x.startDate ? '9999' : '')
  return d && `${d.length === 4 ? `${d}-13` : d}|${x.startDate}`
}

export function buildIndex(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => KINDS.includes(k)) : KINDS
  const on = (k) => wanted.includes(k)
  const entries = []
  const add = (kind, i, e) =>
    entries.push({ id: `${kind}-${i}`, kind, where: '', time: '', texts: [], points: [], tags: [], links: [], facts: [], auto: '', date: '', ...e, title: e.title || SECTION[kind] })

  const post = (w) => [w.position, w.name].filter(Boolean).join(' at ')
  if (on('work'))
    work.forEach((w, i) => {
      const before = work[i + 1]
      const after = work[i - 1]
      const dates = span(w.startDate, w.endDate)
      add('work', i, {
        title: w.position || w.name,
        where: w.position ? w.name : '',
        time: period(w.startDate, w.endDate),
        texts: paragraphs(w.summary),
        points: w.highlights,
        links: w.url ? [{ text: host(w.url), href: w.url }] : [],
        facts: [
          dates && ['When', dates],
          before && ['Before this', post(before), before.name],
          after && ['After this', post(after), after.name],
        ].filter(Boolean),
        auto: [dates, before && `Before this: ${post(before)}`, after && `After this: ${post(after)}`].filter(Boolean).join('. '),
        date: recent(w),
      })
    })
  if (on('projects')) {
    projects.forEach((p, i) =>
      add('projects', i, {
        title: p.name,
        time: period(p.startDate, p.endDate),
        texts: paragraphs(p.description),
        points: p.highlights,
        tags: p.keywords,
        links: p.url ? [{ text: host(p.url), href: p.url }] : [],
        facts: [p.startDate || p.endDate ? ['When', span(p.startDate, p.endDate)] : null].filter(Boolean),
        date: recent(p),
      })
    )
    const side = extras.sideProject
    if (side.name)
      add('projects', 'side', { title: side.name, where: 'Side project', texts: paragraphs(side.description), links: side.url ? [{ text: host(side.url), href: side.url }] : [] })
  }
  if (on('education'))
    education.forEach((e, i) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      const dates = span(e.startDate, e.endDate)
      // the first job that starts once this ends
      const next = e.endDate && on('work') && [...work].reverse().find((w) => w.startDate && w.startDate.slice(0, 4) >= e.endDate.slice(0, 4))
      add('education', i, {
        title: degree || e.institution,
        where: degree ? e.institution : '',
        time: period(e.startDate, e.endDate),
        links: e.url ? [{ text: host(e.url), href: e.url }] : [],
        facts: [dates && ['When', dates], next && ['After this', post(next), next.name]].filter(Boolean),
        auto: [[degree && e.institution, dates].filter(Boolean).join(', '), next && `After this: ${post(next)}`].filter(Boolean).join('. '),
        date: recent(e),
      })
    })

  // Newest first. Entries without a date keep their own order and are dealt in between, one after every two dated ones.
  const dated = entries.filter((e) => e.date).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  const undated = entries.filter((e) => !e.date)
  const order = []
  while (dated.length || undated.length) {
    order.push(...dated.splice(0, 2))
    order.push(...undated.splice(0, 1))
  }
  entries.length = 0
  entries.push(...order)

  if (on('skills')) {
    const proof = [...entries]
    skills.forEach((k, i) => {
      const asked = k.keywords.length ? k.keywords : [k.name]
      const used = proof.filter((e) => asked.some((t) => words(t).every((w) => fields(e).some(([text]) => find(text, w).length))))
      add('skills', i, {
        title: k.name,
        tags: k.keywords,
        auto: used.length ? `Comes up in ${used.slice(0, 3).map(nameOf).join(', ')}` : '',
        facts: used.length ? [['Comes up in', used.map(nameOf)]] : [],
      })
    })
  }
  const listed = entries.length

  const where = place(basics.location)
  if (basics.label || basics.summary || where)
    add('about', 0, { title: basics.name, where: basics.label, texts: paragraphs(basics.summary), facts: where ? [['Based in', where]] : [], auto: where })
  if (on('questions')) {
    const hobbies = interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name))
    const ask = [
      ['Why do you do this work?', extras.why, []],
      ['How do you work?', extras.how, []],
      ['What do you do outside work?', extras.outside, hobbies],
      ['What do you want to do next?', extras.next, []],
    ]
    ask.forEach(([title, text, tags], i) => {
      if (text || tags.length) add('questions', i, { title, texts: paragraphs(text), tags })
    })
  }
  const contact = [
    basics.email && { text: 'Email', full: basics.email, href: `mailto:${basics.email}` },
    basics.url && { text: 'Website', full: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ text: p.network || host(p.url), full: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && contact.length)
    add('contact', 0, { title: `Contact ${basics.name}`, points: contact.map((c) => `${c.text}: ${c.full}`), links: contact })

  entries.forEach((e, i) => {
    e.order = i
    e.passages = [...e.texts.flatMap(sentences), ...e.points, ...(e.tags.length ? [e.tags.join(', ')] : [])]
  })
  const index = { name: basics.name, nameWords: flat(basics.name).split(/[\s,-]+/).filter(Boolean), entries, listed, contact: on('contact') ? contact : [] }

  // What can be suggested: the owner's own list first, then skills and employers in turn, then project keywords.
  // Each is tried first, so a suggestion always leads somewhere.
  const tried = new Map()
  const tryOut = (text) => {
    const key = keyOf(text)
    if (!key || tried.has(key)) return
    const { mode, results } = answer(index, text)
    tried.set(key, mode === 'match' ? { text, key, hits: results.length } : null)
  }
  const mine = Array.isArray(settings?.suggestions) ? settings.suggestions.filter((t) => typeof t === 'string') : []
  mine.forEach(tryOut)
  const own = [...tried.values()].filter(Boolean)
  const pool = (list) => {
    const from = tried.size
    list.forEach(tryOut)
    return [...tried.values()].slice(from).filter(Boolean)
  }
  const most = (list) => list.sort((a, b) => b.hits - a.hits)
  // the skills are taken one group after the other, so no group fills the row
  const bySkill = on('skills') ? most(pool(skills.flatMap((k) => (k.keywords.length ? k.keywords : [k.name])))) : []
  const employers = on('work') ? pool(work.map((w) => w.name)) : []
  const tags = on('projects') ? most(pool(projects.flatMap((p) => p.keywords))) : []
  const rest = []
  while (bySkill.length || employers.length || tags.length) {
    rest.push(...bySkill.splice(0, 2), ...employers.splice(0, 1))
    if (!bySkill.length) rest.push(...tags.splice(0, 2))
  }
  index.suggestions = [...own, ...rest]
  // while something is typed, the names of projects and skill groups are offered too
  pool(entries.filter((e) => e.kind === 'projects' || e.kind === 'skills').map((e) => e.title))
  index.terms = [...tried.values()].filter(Boolean)
  // how many entries a term leads to
  index.hits = (text) => {
    tryOut(text)
    return tried.get(keyOf(text))?.hits || 0
  }
  return index
}

const nameOf = (e) => (e.kind === 'work' ? e.where || e.title : e.title)

/* ---------- the query ---------- */

// Suggestions for what is in the field: those with a word that starts the way the last word does, or the usual ones.
export function suggest(index, query, mode) {
  const key = keyOf(query)
  const others = index.suggestions.filter((x) => x.key !== key)
  if (mode === 'all') return others
  const last = words(query).pop()
  const like = last ? index.terms.filter((x) => x.key !== key && find(x.text, last).length) : []
  return [...like, ...others.filter((x) => !like.some((y) => y.key === x.key))]
}

// "ltr" or "rtl", from the first letter that has a direction
export const direction = (text) => {
  const ch = String(text || '').match(/\p{L}/u)?.[0]
  return ch && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(ch) ? 'rtl' : 'ltr'
}

export const initials = (name) => {
  const parts = name.split(/\s+/).filter((w) => LETTER.test(w[0]))
  const pick = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts.length ? parts : [name]
  // Arabic letters would join up; the invisible character keeps them apart
  return pick.map((w) => Array.from(w)[0].toUpperCase()).join(direction(name) === 'rtl' ? '\u200c' : '')
}

function words(query) {
  const all = flat(query)
    .split(/[\s,;:!?"“”„«»()[\]、，。？！؟،]+/)
    .map((w) => w.replace(/^['‘]+|[.'‘]+$/g, ''))
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
  const strong = all.filter((w) => !SMALL.has(w))
  return [...new Set(strong.length ? strong : all)]
}

// every text of an entry that can match, with how much a match there counts
function fields(e, w = '') {
  // an address is not something the person says: a word is looked for in it only when it is an address too
  if (e.kind === 'contact') return e.links.flatMap((l) => (/[@./]/.test(w) ? [[l.text, 5], [l.full, 5]] : [[l.text, 5]]))
  return [[e.title, 8], [e.where, 5], [e.time, 3], ...e.passages?.map((p, i) => [p, e.tags.length && i === e.passages.length - 1 ? 5 : 2]) || [[e.texts.join(' '), 2], [e.points.join(' '), 2], [e.tags.join(', '), 5]], ...(e.kind === 'about' && e.facts.length ? [[e.facts[0][1], 3]] : [])]
}

const has = (e, w) => fields(e, w).some(([t]) => find(t, w).length) || find(ALSO[e.kind], w).length > 0

// { mode: 'all' | 'match' | 'none', words, results: [{ entry, missing, mentions }] }
export function answer(index, query) {
  const { entries, listed, nameWords } = index
  // The page is about one person, so their name says nothing about which entry is meant.
  const asked = ` ${flat(query)} `.replace(` ${flat(index.name)} `, ' ')
  const ws = words(asked).filter((w) => !(nameWords.some((n) => n.startsWith(w)) && !entries.some((e) => e.kind !== 'contact' && e.kind !== 'about' && has(e, w))))
  if (!ws.length) {
    // punctuation alone, or the name: everything, newest first
    return { mode: 'all', words: [], results: entries.slice(0, listed).map((entry) => ({ entry, missing: [], mentions: 0 })) }
  }
  const phrase = ws.length > 1 ? asked.trim() : ''
  const results = []
  for (const entry of entries) {
    let score = 0
    let mentions = 0
    const missing = []
    const list = fields(entry)
    for (const w of ws) {
      let got = 0
      for (const [text, worth] of entry.kind === 'contact' ? fields(entry, w) : list) {
        const hits = find(text, w)
        mentions += hits.length
        for (const h of hits.slice(0, 3)) got += h.exact ? worth * 1.5 : worth
      }
      const section = find(ALSO[entry.kind], w).some((h) => h.exact)
      if (section) got += 40
      if (got) score += got
      else missing.push(w)
    }
    const found = ws.length - missing.length
    if (!found || found * 2 < ws.length) continue
    if (phrase && list.some(([t]) => t && flat(t).includes(phrase))) score += 20
    results.push({ entry, missing, mentions, found, score })
  }
  // "Studio 15" is not answered by Studio 14: once something has the number, entries without it are left out
  if (results.some((r) => !r.missing.length)) {
    const kept = results.filter((r) => !r.missing.some((w) => /\d/.test(w)))
    results.splice(0, results.length, ...kept)
  }
  results.sort((a, b) => b.found - a.found || b.score - a.score || a.entry.order - b.entry.order)
  return { mode: results.length ? 'match' : 'none', words: ws, results }
}

/* ---------- the two lines ---------- */

const FITS = 78 // letters that are sure to fit in two lines on a phone, with room for the word itself
const LEAD = 26 // letters kept in front of a match that comes later than that

const join = (parts) => parts.reduce((a, b) => (!a ? b : /[.!?…。！？؟:]["”’)]*$/.test(a) ? `${a} ${b}` : `${a}. ${b}`), '')

// Cuts an entry's two lines from the part that mentions the words. The page trims them to two lines.
export function snippet(entry, ws) {
  const { passages } = entry
  const plain = () => {
    // a project's lines end in its result: what it is, then the first thing that came of it
    const list = entry.kind === 'projects' && entry.texts.length && entry.points.length ? [sentences(entry.texts[0])[0], ...entry.points] : passages
    const own = join(list.slice(0, 5))
    // the page's own words are English: they are not added to a text that runs the other way
    return entry.auto && (!own || (width(own) < 90 && direction(own) === 'ltr')) ? join([own, entry.auto].filter(Boolean)) : own
  }
  if (!ws.length) return plain()
  const scored = passages
    .map((text, i) => {
      const hits = ws.map((w) => find(text, w))
      return { i, text, which: ws.filter((_, k) => hits[k].length), first: Math.min(...hits.flat().map((h) => h.from)), n: hits.flat().length }
    })
    .filter((p) => p.which.length)
  if (!scored.length) return plain()
  scored.sort((a, b) => b.which.length - a.which.length || b.n - a.n || a.i - b.i)
  const best = scored[0]
  const seen = new Set(best.which)
  const others = scored.slice(1).filter((p) => p.which.some((w) => !seen.has(w)) && p.which.forEach((w) => seen.add(w)) === undefined)
  const cut = (p, short) => {
    let { text } = p
    let from = 0
    if (width(text.slice(0, p.first)) > (short ? 30 : FITS - 12)) {
      from = Math.max(0, p.first - LEAD)
      const space = text.indexOf(' ', from)
      from = space >= 0 && space < p.first ? space + 1 : p.first
    }
    text = text.slice(from)
    if (short && width(text) > 72) {
      const room = text.slice(0, 72)
      const last = room.lastIndexOf(' ')
      text = `${last > 30 ? room.slice(0, last) : room}…`
    }
    return `${from ? '… ' : ''}${text}`
  }
  // the best sentence, one more for any word it lacks, then whatever follows it in the entry
  const parts = [cut(best, others.length > 0), ...others.slice(0, 2).map((p) => cut(p, true))]
  if (!others.length) {
    const last = passages.length - (entry.tags.length && entry.kind !== 'skills' ? 1 : 0) // keywords are not a sentence
    for (let k = best.i + 1; k < last && width(parts.join(' ')) < 200; k++) parts.push(passages[k])
    for (let k = 0; k < Math.min(best.i, last) && width(parts.join(' ')) < 120; k++) parts.push(passages[k])
  }
  return join(parts)
}
