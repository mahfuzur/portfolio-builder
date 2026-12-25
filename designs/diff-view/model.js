// Turns a résumé into blocks of change. A block is a list of rows; a row has a line
// for the "before" side, a line for the "after" side, or both.
//
// Nothing here makes up a past. A "before" line has one of three sources:
//   1. the person wrote it, as a highlight that starts with "Before:"
//   2. for a job, the role it followed, when the dates show that role had ended
//   3. the person's own words inside a sentence: "X turned into Y", "replacing X with Y"
// With none of these the before side is empty and every line is an addition.
import { host, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'notes', 'contact']

const SHORT = /^(?:\p{L}|e\.g|i\.e|st|dr|mr|mrs|ms|prof|no|vs|approx|ca|inc|ltd|co|jr|sr|dept)$/iu

// Sentences of a text, in any script that ends them with . ! ? or 。
export function sentences(text) {
  const out = []
  for (const part of String(text || '').split(/\n+/)) {
    let from = 0
    for (const m of part.matchAll(/[.!?…؟]+["'”’»)]*\s+|[。！？]+[」』”]?\s*/g)) {
      const word = part.slice(from, m.index).split(/[\s(]/).pop()
      const next = part[m.index + m[0].length]
      if (m[0][0] === '.' && (SHORT.test(word) || (next && /\p{Ll}/u.test(next)))) continue
      out.push(part.slice(from, m.index + m[0].length).trim())
      from = m.index + m[0].length
    }
    out.push(part.slice(from).trim())
  }
  return out.filter(Boolean)
}

// A text as lines, one sentence each. A long text keeps to six lines, with several sentences to a line.
function linesOf(text) {
  const all = sentences(text)
  const per = Math.ceil(all.length / 6)
  if (per < 2) return all
  return Array.from({ length: Math.ceil(all.length / per) }, (_, i) => all.slice(i * per, (i + 1) * per).join(' '))
}

/* ---- the words that changed inside a line: pieces of [text, changed] ---- */

const plain = (text) => [[text, false]]
const bare = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

// Marks the words of each line that the other line does not have, in order.
export function compareWords(a, b) {
  const x = a.split(/(\s+)/)
  const y = b.split(/(\s+)/)
  const wx = x.filter((_, i) => i % 2 === 0)
  const wy = y.filter((_, i) => i % 2 === 0)
  const len = Array.from({ length: wx.length + 1 }, () => new Array(wy.length + 1).fill(0))
  for (let i = wx.length - 1; i >= 0; i--)
    for (let j = wy.length - 1; j >= 0; j--)
      len[i][j] = bare(wx[i]) && bare(wx[i]) === bare(wy[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  // nothing in common: the whole line changed, and marking every word would say nothing
  if (!len[0][0]) return [plain(a), plain(b)]
  const keepX = new Set()
  const keepY = new Set()
  for (let i = 0, j = 0; i < wx.length && j < wy.length; ) {
    if (bare(wx[i]) && bare(wx[i]) === bare(wy[j])) {
      keepX.add(i++)
      keepY.add(j++)
    } else if (len[i + 1][j] >= len[i][j + 1]) i++
    else j++
  }
  const pieces = (tokens, keep) => {
    const out = []
    tokens.forEach((t, i) => {
      if (!t) return
      const space = i % 2 === 1
      // a space is marked only between two marked words
      const changed = space ? !keep.has((i - 1) / 2) && !keep.has((i + 1) / 2) : !keep.has(i / 2)
      const last = out[out.length - 1]
      if (last && last[1] === changed) last[0] += t
      else out.push([t, changed])
    })
    return out
  }
  return [pieces(x, keepX), pieces(y, keepY)]
}

// The line with one stretch of it marked.
function markPart(text, part) {
  const at = part ? text.lastIndexOf(part) : -1
  if (at < 0) return plain(text)
  return [[text.slice(0, at), false], [part, true], [text.slice(at + part.length), false]].filter(([t]) => t)
}

/* ---- "before" in the person's own words ---- */

const upper = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const words = (t) => t.trim().split(/\s+/).length
const CHANGED = /\b(cut|reduced?|raised?|grew|grown|increased?|lowered|brought|took|shortened|improved|dropped|expanded|scaled|halved|doubled|tripled)\b/i
// a number with whatever is written against it: 40, 1,200, £3m, 12%
const NUM = '[^\\s\\d.,;:()]?\\d[\\d.,]*\\d?[%\\p{L}]*'

// [what it was, what it became] when the sentence itself says so, else null.
export function quoted(text) {
  let m = text.match(/^(?:turned|converted|transformed)\s+([^.,;:()]+?)\s+into\s+([^.,;:()]+)/i)
  if (m && words(m[1]) <= 9) return [upper(m[1]), m[2]]
  m = text.match(/^([^.,;:()]+?)\s+(?:(?:was|were|is|are|been|being)\s+)?(?:turned|converted|transformed)\s+into\s+([^.,;:()]+)/i)
  // "A hobby that turned into a job" describes the hobby, not a before
  if (m && words(m[1]) <= 9 && !/\b(that|which|who|has|have|had|i|we|it|they|and|later|soon|then|quickly|slowly)$/i.test(m[1])) return [upper(m[1]), m[2]]
  m = text.match(/\breplac(?:ed|ing)\s+([^.,;:()]+?)\s+with\s+([^.,;:()]+)/i)
  if (m && words(m[1]) <= 8) return [upper(m[1]), m[2]]
  if (CHANGED.test(text)) {
    m = text.match(new RegExp(`\\bfrom\\s+(${NUM})((?:\\s+\\p{L}+){0,2}?)\\s+to\\s+(${NUM})((?:\\s+\\p{L}+)?)`, 'iu'))
    const isYear = (t) => /^(19|20)\d\d$/.test(t)
    if (m && !(isYear(m[1]) && isYear(m[3]))) {
      // "from 3 to 12 people": the unit is written once, after the second number
      const after = /^\s+(a|an|the|in|on|at|by|for|and|or|with|per|over|within|across|through|while|as|of|after|before|when|since)$/i.test(m[4]) ? '' : m[4]
      return [m[1] + (m[2] || after), m[3] + after]
    }
  }
  m = text.match(/\binstead of\s+([^.,;:()]+)/i)
  if (m && words(m[1]) <= 8) return [upper(m[1]), '']
  return null
}

const TAG = /^(before|after|result)\s*[:：]\s*(.+)$/is

// One résumé entry's texts as rows, plus the outcome it names.
function rowsOf(texts, quote) {
  const before = []
  const after = []
  const lines = []
  let result = ''
  for (const t of texts) {
    const m = t.match(TAG)
    if (!m) lines.push(t)
    else if (m[1].toLowerCase() === 'before') before.push(m[2])
    else if (m[1].toLowerCase() === 'after') after.push(m[2])
    else {
      result ||= m[2]
      lines.push(m[2])
    }
  }
  const rows = []
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    if (before[i] && after[i]) {
      const [del, add] = compareWords(before[i], after[i])
      rows.push({ del, add })
    } else rows.push(before[i] ? { del: plain(before[i]) } : { add: plain(after[i]) })
  }
  for (const t of lines) {
    const q = quote && !before.length ? quoted(t) : null
    rows.push(q ? { del: plain(q[0]), add: markPart(t, q[1]) } : { add: plain(t) })
  }
  return { rows, result }
}

/* ---- dates ---- */

// Was `end` over by the time of `start`? Compared at the coarser of the two: 2021 against 2021-03 is yes.
const over = (end, start) => {
  const n = Math.min(end.length, start.length)
  return n > 0 && end.slice(0, n) <= start.slice(0, n)
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
const role = (w) => [w.position, w.name].filter(Boolean).join(', ')
const study = (e) => [degree(e), e.institution, period(e.startDate, e.endDate)].filter(Boolean).join(', ')

/* ---- the blocks ---- */

const count = (rows) => ({ removed: rows.filter((r) => r.del).length, added: rows.filter((r) => r.add).length })
const block = (b) => ({ when: '', note: '', url: '', result: '', isResult: false, before: 'Before', ...b, ...count(b.rows) })
const last = (list) => list[list.length - 1] || ''

function jobBlock(w, i, { work, education }, quote) {
  let left = null
  const same = []
  if (w.startDate) {
    // the earlier jobs, newest first. Only the one just before can be the role this job took over from,
    // and only if it had ended: a job that went on alongside stays as it was.
    const earlier = work.slice(i + 1).filter((o) => o.startDate && over(o.startDate, w.startDate))
    const prev = earlier.reduce((a, o) => (!a || o.startDate > a.startDate ? o : a), null)
    if (prev?.endDate && over(prev.endDate, w.startDate)) left = prev
    for (const o of earlier) if (o !== left) same.push([role(o), period(o.startDate, o.endDate)].filter(Boolean).join(', '))
    for (const e of education) if (over(e.endDate || e.startDate, w.startDate)) same.push(study(e))
  }
  const [del, add] = left ? compareWords(role(left), role(w)) : [null, plain(role(w))]
  const { rows, result } = rowsOf([...linesOf(w.summary), ...w.highlights], quote)
  const first = w.highlights.find((t) => !TAG.test(t))
  return block({
    id: `job-${i}`,
    title: w.name,
    when: period(w.startDate, w.endDate),
    url: w.url,
    same,
    rows: [{ del, add }, ...rows],
    result: result || first || last(sentences(w.summary)) || w.position || w.name,
    isResult: Boolean(result || first),
    before: w.startDate ? `Before ${year(w.startDate)}` : 'Before',
  })
}

function projectBlock(p, i, quote, extra = {}) {
  const { rows, result } = rowsOf([...linesOf(p.description), ...(p.highlights || [])], quote)
  const first = (p.highlights || []).find((t) => !TAG.test(t))
  return block({
    id: `project-${i}`,
    title: p.name,
    when: p.startDate || p.endDate ? period(p.startDate, p.endDate) : '',
    note: (p.keywords || []).join(', '),
    url: p.url,
    // a project with only a name is still something that was not there before
    rows: rows.length ? rows : [{ add: plain(p.name) }],
    result: result || first || last(sentences(p.description)) || p.name,
    isResult: Boolean(result || first),
    before: p.startDate ? `Before ${year(p.startDate)}` : 'Before',
    ...extra,
  })
}

// Is the page mostly in a script that runs from right to left?
function rightToLeft({ basics, work }) {
  const text = [basics.name, basics.label, basics.summary, ...work.map(role)].join(' ')
  const rtl = (text.match(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) || []).length
  return rtl > (text.match(/\p{L}/gu) || []).length / 2
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const quote = settings?.quoteBefore !== false
  const asked = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const wanted = [...new Set(asked)].filter((k) => SECTIONS.includes(k))
  const inFull = Number.isInteger(settings?.inFull) && settings.inFull >= 0 ? settings.inFull : 8

  /* the first block: nothing, then a person */
  const where = place(basics.location)
  const now = work[0] && !work[0].endDate ? work[0] : null
  const intro = [[basics.label, where].filter(Boolean).join(', '), ...linesOf(basics.summary)].filter(Boolean)
  const about = block({
    id: 'about',
    title: basics.name,
    rows: [{ add: plain(basics.name), name: true }, ...(wanted.includes('about') ? intro : []).map((t) => ({ add: plain(t) }))],
    result: basics.label || (now && (now.position || now.name)) || '',
    before: '',
  })

  const groups = []
  const add = (key, title, blocks, single) => {
    if (wanted.includes(key) && blocks.length) groups.push({ key, title, blocks, single, order: wanted.indexOf(key) })
  }

  add('experience', 'Experience', work.map((w, i) => jobBlock(w, i, resume, quote)))

  const made = projects.map((p, i) => projectBlock(p, i, quote))
  if (extras.sideProject.name) made.push(projectBlock(extras.sideProject, 'side', quote, { note: 'Side project' }))
  add('projects', 'Projects', made)

  const area = (name, list) => [{ head: name }, ...list.map((t) => ({ add: plain(t) }))]
  const skillRows = skills.flatMap((k) => (k.keywords.length ? area(k.name, k.keywords) : [{ add: plain(k.name) }]))
  const nSkills = skillRows.filter((r) => r.add).length
  const nAreas = skillRows.filter((r) => r.head).length
  if (skillRows.length)
    add('skills', 'Skills', [
      block({ id: 'skills', title: 'Skills', rows: skillRows, result: `${nSkills} ${nSkills === 1 ? 'skill' : 'skills'}${nAreas > 1 ? ` in ${nAreas} areas` : ''}` }),
    ], true)

  if (education.length)
    add('education', 'Education', [
      block({ id: 'education', title: 'Education', rows: education.map((e) => ({ add: plain(study(e)), href: e.url })), result: degree(education[0]) || education[0].institution }),
    ], true)

  const outside = extras.outside ? linesOf(extras.outside) : interests.map((i) => i.name)
  const notes = [
    ['Why I do this', linesOf(extras.why)],
    ['How I work', linesOf(extras.how)],
    ['Outside work', outside],
    ['What I want next', linesOf(extras.next)],
  ].filter(([, list]) => list.length)
  if (notes.length)
    add('notes', 'Why and how', [
      block({ id: 'notes', title: 'Why and how', rows: notes.flatMap(([h, list]) => area(h, list)), result: last(sentences(extras.why)) || last(notes[0][1]) }),
    ], true)

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)
  if (links.length)
    add('contact', 'Contact', [
      block({
        id: 'contact',
        title: 'Contact',
        rows: [{ del: plain('Not yet in touch') }, ...links.map(([label, text, href]) => ({ add: plain(text), label, href }))],
        result: 'In touch',
      }),
    ], true)

  groups.sort((a, b) => a.order - b.order)

  // Which jobs and projects show in full. Projects keep up to three places, however many jobs there are.
  const jobs = groups.find((g) => g.key === 'experience')?.blocks || []
  const works = groups.find((g) => g.key === 'projects')?.blocks || []
  const forWorks = Math.min(works.length, Math.max(Math.min(3, inFull), inFull - jobs.length))
  jobs.forEach((b, i) => (b.folded = i >= inFull - forWorks))
  works.forEach((b, i) => (b.folded = i >= forWorks))

  const all = [about, ...groups.flatMap((g) => g.blocks)]
  return {
    about,
    groups,
    ids: all.map((b) => b.id),
    removed: all.reduce((n, b) => n + b.removed, 0),
    added: all.reduce((n, b) => n + b.added, 0),
    rtl: rightToLeft(resume),
  }
}
