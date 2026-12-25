// Turns a résumé into rows of a departures board: a time, a destination, a platform and a remark each.
import { host, paragraphs, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['work', 'projects', 'skills', 'education', 'contact']

// ---- text

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u
const LTR = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Han}]/u
export const isRtl = (text) => {
  for (const ch of String(text || '')) {
    if (RTL.test(ch)) return true
    if (LTR.test(ch)) return false
  }
  return false
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const longDate = (d) => (d.length > 4 ? `${MONTHS[Number(d.slice(5, 7)) - 1] || ''} ${year(d)}`.trim() : d)

// the first sentence, for the strip under the name
function firstSentence(text) {
  const first = (paragraphs(text)[0] || '').replace(/\s+/g, ' ')
  const cut = first.match(/^.{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  return cut ? cut[0] : first
}

// ---- which skill does a text name?

const plain = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const wordsOf = (t) => String(t).match(/[\p{L}\p{N}\p{M}]+/gu) || []
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Lao}]/u

// "drawings", "drawing" and "draw" count as one word
function stem(word) {
  let w = plain(word)
  if (w.length > 3 && /[^s]s$/.test(w)) w = w.slice(0, -1)
  const short = w.replace(/(ing|ed|er)$/, '')
  return short.length >= 4 ? short.replace(/([bdgklmnprt])\1$/, '$1') : w
}
const keyOf = (t) => (/[+#.]/.test(t) ? plain(t) : wordsOf(t).map(stem).join(' ') || plain(t))

// "Grading and drainage" is also named by either half
function termsOf(label) {
  const bits = label.split(/\s+(?:and|&)\s+|\s*[,/]\s*/i).filter(Boolean)
  return bits.length > 1 ? [label, ...bits] : [label]
}

// All words of the term, side by side. Three letters or fewer ("CAD", "Go") must match capitals too;
// a term with signs in it ("C++", "Node.js") must match sign for sign.
function names(lines, term) {
  if (UNSPACED.test(term)) return lines.some((l) => l.includes(term))
  if (/[+#.]/.test(term)) {
    const safe = plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u')
    return lines.some((l) => re.test(plain(l)))
  }
  const own = wordsOf(term)
  if (!own.length) return false
  const exact = own.length === 1 && own[0].length <= 3
  const want = exact ? own : own.map(stem)
  return lines.some((l) => {
    const have = exact ? wordsOf(l) : wordsOf(l).map(stem)
    return have.some((_, i) => want.every((w, j) => have[i + j] === w))
  })
}

// ---- time

const months = (d, end) => Number(d.slice(0, 4)) * 12 + (d.length > 4 ? Number(d.slice(5, 7)) - (end ? 0 : 1) : end ? 12 : 0)

// The job a project was done in: the one whose text names the project, else the one it shares most time with.
function parentOf(p, jobs) {
  const said = p.name.length > 3 && jobs.find((j) => j.lines.some((l) => plain(l).includes(plain(p.name))))
  if (said) return said
  if (!p.startDate && !p.endDate) return null
  const a = months(p.startDate || p.endDate)
  const b = months(p.endDate || p.startDate, true)
  let best = null
  let most = 0
  for (const j of jobs) {
    if (!j.start) continue
    const shared = Math.min(b, j.end ? months(j.end, true) : Infinity) - Math.max(a, months(j.start))
    if (shared > most) {
      most = shared
      best = j
    }
  }
  return best
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const shown = (list, k) => (on(k) ? list : [])

  // ---- jobs. The first job in date order leaves from platform 1.
  const jobs = shown(work, 'work').map((w, i) => ({
    id: `job-${i}`,
    kind: 'job',
    time: year(w.startDate),
    start: w.startDate,
    end: w.endDate,
    dest: w.position || w.name,
    heading: w.name,
    under: w.position,
    remark: w.endDate ? `Until ${year(w.endDate)}` : w.startDate ? 'To the present' : '',
    brief: w.endDate ? '' : w.startDate ? 'Now' : '',
    current: !w.endDate && Boolean(w.startDate),
    text: w.summary,
    points: w.highlights,
    url: w.url,
    branches: [],
    lines: [w.position, w.summary, ...w.highlights].filter(Boolean),
  }))
  const byDate = jobs.map((j, i) => ({ j, i }))
  if (jobs.every((j) => j.start)) byDate.sort((a, b) => a.j.start.localeCompare(b.j.start) || b.i - a.i)
  else byDate.reverse()
  byDate.forEach(({ j }, n) => (j.platform = String(n + 1)))

  // ---- projects, on the platform of the job they branch from
  const branches = shown(projects, 'projects').map((p, i) => {
    const row = {
      id: `project-${i}`,
      kind: 'project',
      time: year(p.startDate || p.endDate),
      start: p.startDate || p.endDate,
      end: p.endDate,
      dest: p.name,
      heading: p.name,
      under: '',
      remark: p.endDate ? `Project – ${year(p.endDate)}` : 'Project',
      text: p.description,
      points: p.highlights,
      tags: p.keywords,
      url: p.url,
      lines: [p.name, p.description, ...p.highlights, ...p.keywords].filter(Boolean),
    }
    const parent = parentOf(p, jobs)
    row.platform = parent ? parent.platform : ''
    if (parent) {
      row.parent = parent
      parent.branches.push(row)
    }
    return row
  })
  const side = extras.sideProject
  if (side.name && on('projects'))
    branches.push({
      id: 'side',
      kind: 'project',
      time: '',
      start: '',
      dest: side.name,
      heading: side.name,
      under: 'Side project',
      platform: '',
      remark: 'Side project',
      text: side.description,
      points: [],
      url: side.url,
      lines: [side.name, side.description].filter(Boolean),
    })

  const studies = shown(education, 'education').map((e, i) => ({
    id: `study-${i}`,
    kind: 'study',
    time: year(e.startDate || e.endDate),
    start: e.startDate || e.endDate,
    end: e.endDate,
    dest: e.institution,
    heading: e.institution,
    under: [e.studyType, e.area].filter(Boolean).join(', '),
    platform: '',
    remark: e.endDate ? `Study – ${year(e.endDate)}` : 'Study',
    text: '',
    points: [],
    url: e.url,
    lines: [],
  }))

  // ---- newest first. Undated jobs stay on top, undated projects come before the first studies, undated studies last.
  const rank = { job: 0, project: 1, study: 2 }
  const dated = [...jobs, ...branches, ...studies]
    .filter((r) => r.start)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.start.localeCompare(a.r.start) || rank[a.r.kind] - rank[b.r.kind] || a.i - b.i)
    .map((x) => x.r)
  const undated = (list) => list.filter((r) => !r.start)
  let tail = dated.length
  while (tail > 0 && dated[tail - 1].kind === 'study') tail--
  const all = [...undated(jobs), ...dated.slice(0, tail), ...undated(branches), ...dated.slice(tail), ...undated(studies)]

  // ---- skills. A résumé does not say where a skill was used, so the texts are read for it.
  const doing = all.filter((r) => r.kind !== 'study')
  const uses = settings?.uses && typeof settings.uses === 'object' ? settings.uses : {}
  const byHand = new Map(Object.entries(uses).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [keyOf(k), v.map(String)]))
  const known = new Map()
  const learn = (label, terms, group, kind) => {
    const key = keyOf(label)
    if (!key) return null
    const s = known.get(key) || { key, label, group, kind, terms: new Set() }
    terms.forEach((t) => s.terms.add(t))
    known.set(key, s)
    return s
  }
  const families = shown(skills, 'skills')
  const singles = []
  for (const f of families) {
    for (const k of f.keywords) singles.push(learn(k, termsOf(k), f.name, 'skill'))
    if (!f.keywords.length) singles.push(learn(f.name, termsOf(f.name), '', 'skill'))
  }
  for (const f of families) if (f.keywords.length) learn(f.name, [f.name, ...f.keywords.flatMap(termsOf)], '', 'family')
  // a project's own keywords filter the board too, unless they are half of a skill that is there already
  const halves = new Set([...known.values()].filter((s) => s.kind === 'skill').flatMap((s) => [...s.terms].map(keyOf)))
  for (const p of branches) for (const t of p.tags || []) if (!halves.has(keyOf(t))) learn(t, [t], '', 'tag')
  for (const s of known.values()) {
    const hand = byHand.get(s.key) || []
    s.rows = doing.filter((r) => hand.includes(r.heading) || [...s.terms].some((t) => names(r.lines, t)))
  }
  const weight = { family: 0, skill: 0, tag: 1 }
  const calls = [...known.values()]
    .filter((s) => s.rows.length)
    .sort((a, b) => b.rows.length - a.rows.length || weight[a.kind] - weight[b.kind])
  for (const r of doing) r.skills = calls.filter((s) => s.rows.includes(r))

  const skillRows = [...new Set(singles.filter(Boolean))].map((s, i) => {
    const first = s.rows.filter((r) => r.start).sort((a, b) => a.start.localeCompare(b.start))[0]
    return {
      id: `skill-${i}`,
      kind: 'skill',
      skill: s,
      time: first ? first.time : '',
      start: first ? first.start : '',
      dest: s.label,
      heading: s.label,
      under: s.group,
      platform: first ? first.platform : '',
      remark: s.rows.length ? `${s.rows.length} ${s.rows.length === 1 ? 'departure' : 'departures'}` : 'Skill',
      points: [],
      first,
    }
  })
  skillRows.sort((a, b) => b.start.localeCompare(a.start))

  // ---- enquiries
  const links = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  const enquiries = links.length
    ? { id: 'enquiries', kind: 'contact', time: '', platform: '', dest: 'Enquiries', remark: 'Contact', heading: 'Enquiries', under: '', points: [], links }
    : null

  // ---- the sign, and the panel at rest
  const now = work.find((w) => !w.endDate) || work[0]
  const sentence = firstSentence(basics.summary)
  const job = now ? [now.position, now.name].filter(Boolean).join(', ') : ''
  const strip = sentence && sentence.length <= 170 ? sentence : basics.label || job || (sentence ? sentence.slice(0, 160).replace(/\s+\S*$/, '') + '…' : '')
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const about = {
    text: paragraphs(basics.summary),
    label: basics.label,
    where: place(basics.location),
    notices: [
      { title: 'Why I do this', text: extras.why },
      { title: 'How I work', text: extras.how },
      { title: 'Away from work', text: outside },
      { title: 'What comes next', text: extras.next },
    ].filter((n) => n.text),
  }

  const sectionButtons = [
    { id: 'all', label: 'All', long: 'All departures', rows: all, noun: 'departure' },
    { id: 'work', label: 'Experience', rows: all.filter((r) => r.kind === 'job'), noun: 'departure' },
    { id: 'projects', label: 'Projects', rows: all.filter((r) => r.kind === 'project'), noun: 'departure' },
    { id: 'skills', label: 'Skills', rows: skillRows, noun: 'skill' },
    { id: 'education', label: 'Education', rows: all.filter((r) => r.kind === 'study'), noun: 'departure' },
  ]
    .filter((f) => f.rows.length)
    // a button that would only repeat "All departures" is left out
    .filter((f) => f.id === 'all' || f.id === 'skills' || f.rows.length < all.length)
  const skillButtons = calls.map((s) => ({ id: `skill:${s.key}`, label: s.label, rows: s.rows, noun: 'departure', of: doing.length }))

  return {
    name: basics.name,
    rtl: isRtl(basics.name) || isRtl(basics.label) || isRtl(basics.summary),
    strip,
    about: about.text.length || about.notices.length ? about : null,
    sections: sectionButtons,
    skills: skillButtons,
    filters: new Map([...sectionButtons, ...skillButtons].map((f) => [f.id, f])),
    rows: new Map([...all, ...skillRows, ...(enquiries ? [enquiries] : [])].map((r) => [r.id, r])),
    all,
    skillRows,
    enquiries,
  }
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
export const spoken = (n, noun) => `${COUNT[n] || n} ${noun}${n === 1 ? '' : 's'} shown`
