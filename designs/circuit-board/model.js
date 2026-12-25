// Turns a résumé into parts and the wires between them. Pure: no window, no random numbers.
import { host, period, place, plainUrl } from '../../lib/format.js'

export const SECTIONS = ['work', 'projects', 'side', 'skills', 'education', 'contact']
export const BANK = 12 // skills in one bank

export const KINDS = {
  me: 'About',
  job: 'Work',
  project: 'Project',
  side: 'Side project',
  skill: 'Skill',
  study: 'Education',
  link: 'Contact',
}

const chars = (t) => Array.from(t)
// a letter of a wide script takes the room of two
const WIDE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\uff00-\uffef]/u
export const widthOf = (t) => chars(t).reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), 0)

export function cut(text, max) {
  if (widthOf(text) <= max) return text
  let head = ''
  for (const c of chars(text)) {
    if (widthOf(head + c) > max - 1) break
    head += c
  }
  const word = head.replace(/\s+\S*$/, '')
  return (word.length > head.length * 0.6 ? word : head).replace(/[\s,;:·&-]+$/, '') + '…'
}

// Greedy lines of at most `max` letters. Breaks after spaces and hyphens, and inside a word only when it must.
export function wrap(text, max) {
  const bits = text.split(/(?<=[\s-])/).flatMap((w) => {
    const out = []
    let rest = w
    while (widthOf(rest.trimEnd()) > max) {
      let head = ''
      for (const c of chars(rest)) {
        if (widthOf(head + c) > max) break
        head += c
      }
      out.push(head)
      rest = rest.slice(head.length)
    }
    return [...out, rest]
  })
  const lines = []
  let line = ''
  for (const b of bits) {
    if (line && widthOf((line + b).trimEnd()) > max) {
      lines.push(line.trimEnd())
      line = ''
    }
    line += b
  }
  if (line.trim()) lines.push(line.trimEnd())
  return lines
}

// The name: sixteen letters to a line, three lines. A longer name gets longer, smaller lines, never a cut.
export function nameLines(name) {
  let max = 16
  let lines = wrap(name, max)
  while (lines.length > 3) lines = wrap(name, ++max)
  return { lines, scale: 16 / max }
}

const initials = (name) => {
  const w = name.split(/[\s]+/).filter((x) => /[\p{L}\p{N}]/u.test(x))
  const first = (x) => (x.match(/[\p{L}\p{N}]\p{M}*/u) || [''])[0].toLocaleUpperCase()
  return w.length > 1 ? first(w[0]) + first(w[w.length - 1]) : first(w[0] || name)
}

const sentence = (b) => {
  const line = b.summary.split(/\n/)[0]
  const first = (line.match(/^.*?(?:[.!?؟](?=\s|$)|[。！？])/) || [line])[0].trim()
  return cut(first, 130)
}

/* ------------------------------------------------------------------ is this skill named here? */

const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}+#]+/gu) || []
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const key = (t) => words(t).map(stem).join(' ')
const parts = (t) => t.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).map(key).filter(Boolean)

// Written out in running text. Only the whole name counts here: half of "Research and development" is in every other sentence.
export function named(text, skill) {
  if (!text) return false
  if (/^[\x21-\x7e]{1,3}$/.test(skill)) {
    const safe = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return skill !== skill.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  if (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(skill)) return chars(skill).length > 1 && text.includes(skill)
  const k = key(skill)
  return Boolean(k) && ` ${key(text)} `.includes(` ${k} `)
}
// A keyword is a label somebody chose, so "Drainage" may stand for "Grading and drainage".
const tagged = (tags, skill) => {
  const k = key(skill)
  const own = [k, ...parts(skill)]
  return Boolean(k) && tags.some((t) => key(t) === k || own.includes(key(t)))
}

const from = (d) => (d ? (d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d) : '')
const upto = (d) => (d ? (d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d) : '9999')

const RTL = /[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/u

/* ------------------------------------------------------------------ the board's parts list */

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  const same = (a, b) => a.trim().toLowerCase() === String(b).trim().toLowerCase()
  const setting = (table, name) => {
    const hit = Object.keys(object(table)).find((k) => same(k, name))
    return hit === undefined ? undefined : table[hit]
  }

  const contact = !show.includes('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ]
        .filter(Boolean)
        .map((c, i) => ({ id: `link-${i}`, kind: 'link', ...c }))

  const me = {
    id: 'me',
    kind: 'me',
    name: basics.name,
    initials: initials(basics.name),
    role: basics.label,
    where: place(basics.location),
    line: sentence(basics) || extras.why.split(/\n/)[0] || '',
    summary: basics.summary,
    why: extras.why,
    how: extras.how,
    outside: extras.outside,
    next: extras.next,
    interests: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')),
  }

  const jobs = !show.includes('work')
    ? []
    : work.map((w, i) => ({
        id: `job-${i}`,
        kind: 'job',
        name: w.name,
        role: w.position,
        when: period(w.startDate, w.endDate),
        summary: w.summary,
        points: w.highlights,
        url: w.url,
        start: from(w.startDate),
        end: upto(w.endDate),
        text: [w.position, w.summary, ...w.highlights].join('. '),
      }))

  const boxes = !show.includes('projects')
    ? []
    : projects.map((p, i) => ({
        id: `project-${i}`,
        kind: 'project',
        name: p.name,
        when: period(p.startDate, p.endDate),
        summary: p.description,
        points: p.highlights,
        tags: p.keywords,
        url: p.url,
        start: from(p.startDate),
        end: p.startDate && !p.endDate ? '9999' : upto(p.endDate || p.startDate),
        text: [p.name, p.description, ...p.highlights].join('. '),
      }))

  const side =
    show.includes('side') && extras.sideProject.name
      ? [{ id: 'side', kind: 'side', name: extras.sideProject.name, when: '', summary: extras.sideProject.description, points: [], tags: [], url: extras.sideProject.url, text: `${extras.sideProject.name}. ${extras.sideProject.description}` }]
      : []

  const studies = !show.includes('education')
    ? []
    : education.map((e, i) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
        return { id: `study-${i}`, kind: 'study', name: e.institution, role: degree, when: period(e.startDate, e.endDate), url: e.url }
      })

  /* ---------- wires ---------- */
  const wires = []
  const wire = (a, b, kind, why = '') => {
    if (!wires.some((w) => w.a === a && w.b === b)) wires.push({ id: `${a}~${b}`, a, b, kind, why })
  }
  // "Employer" means every post held there; "Employer, position" means one of them
  const find = (list, name) => list.filter((x) => same(x.name, name) || (x.role && same(`${x.name}, ${x.role}`, name)))

  // which job did a project belong to?
  const home = {}
  for (const p of boxes) {
    const set = setting(settings?.belongs, p.name)
    if (set !== undefined) {
      const j = typeof set === 'string' && find(jobs, set)[0]
      if (j) wire(p.id, j.id, 'belongs')
      if (j) home[p.id] = j.id
      continue
    }
    const told = jobs.filter((j) => named(j.text, p.name) || (chars(j.name).length > 3 && named(p.text, j.name)))
    if (told.length) {
      home[p.id] = told[0].id
      wire(p.id, told[0].id, 'belongs')
      continue
    }
    const during = p.start ? jobs.filter((j) => j.start && j.start <= p.start && p.end <= j.end) : []
    if (during.length === 1) {
      home[p.id] = during[0].id
      wire(p.id, during[0].id, 'belongs', 'same years')
    }
  }

  // which jobs used a skill, and in which of their projects?
  const used = {}
  const placed = [...boxes, ...side]
  const banks = []
  const loose = []
  if (show.includes('skills')) {
    const singles = skills.filter((g) => !g.keywords.length).map((g) => g.name)
    const groups = skills.filter((g) => g.keywords.length).map((g) => ({ title: g.name, names: g.keywords }))
    if (singles.length) groups.push({ title: groups.length ? 'More skills' : 'Skills', names: singles })
    groups.forEach((g, gi) => {
      const own = g.names.map((name, k) => {
        const s = { id: `skill-${gi}-${k}`, kind: 'skill', name, group: g.title }
        const set = setting(settings?.wires, name)
        let atJobs
        let inBoxes
        if (Array.isArray(set)) {
          const list = set.filter((x) => typeof x === 'string')
          atJobs = list.flatMap((n) => find(jobs, n))
          inBoxes = list.flatMap((n) => find(placed, n))
        } else {
          atJobs = jobs.filter((j) => named(j.text, name))
          inBoxes = placed.filter((p) => tagged(p.tags, name) || named(p.text, name))
        }
        for (const p of inBoxes) if (home[p.id]) atJobs.push(jobs.find((j) => j.id === home[p.id]))
        used[s.id] = [...new Set(inBoxes.map((p) => p.id))]
        for (const j of jobs) if (atJobs.includes(j)) wire(s.id, j.id, 'used')
        // a project of no particular job is wired to the skill itself
        for (const p of inBoxes) if (!home[p.id]) wire(s.id, p.id, 'used')
        return s
      })
      banks.push({ title: g.title, items: own })
    })
    // Spares: only worth telling apart when something is wired at all.
    if (wires.some((w) => w.kind === 'used')) {
      for (const b of banks) {
        const tied = b.items.filter((x) => wires.some((w) => w.a === x.id))
        loose.push(...b.items.filter((x) => !tied.includes(x)))
        b.items = tied
      }
      for (const s of loose) s.spare = true
    }
  }
  const split = (b) => Array.from({ length: Math.ceil(b.items.length / BANK) }, (_, i) => ({ ...b, items: b.items.slice(i * BANK, (i + 1) * BANK) }))
  const allBanks = [...banks, { title: 'Spares', spare: true, items: loose }].flatMap(split)

  for (const j of jobs) wire('me', j.id, 'bus')
  for (const e of studies) wire('me', e.id, 'supply')
  for (const c of contact) wire('me', c.id, 'contact')

  const list = [me, ...jobs, ...boxes, ...side, ...allBanks.flatMap((b) => b.items), ...studies, ...contact]
  const byId = Object.fromEntries(list.map((p) => [p.id, p]))

  // what each part is connected to, grouped the way its card tells it
  const HEAD = { job: 'Jobs', project: 'Projects', side: 'Side project', skill: 'Skills', study: 'Education', link: 'Contact', me: 'The person' }
  const ORDER = ['skill', 'job', 'project', 'side', 'study', 'link', 'me']
  const joined = {}
  for (const p of list) {
    const ends = wires.filter((w) => w.a === p.id || w.b === p.id).map((w) => ({ id: w.a === p.id ? w.b : w.a, wire: w.id, why: w.why }))
    joined[p.id] = ORDER.map((k) => ({ kind: k, title: HEAD[k], items: ends.filter((e) => byId[e.id].kind === k) })).filter((g) => g.items.length)
  }

  const wanted = settings?.direction
  const rtl = wanted === 'rtl' || (wanted !== 'ltr' && RTL.test(basics.name))

  return { me, jobs, boxes, side, studies, contact, banks: allBanks, wires, home, used, list, byId, joined, rtl }
}

export const connectedTo = (model, id) =>
  model.joined[id]
    .flatMap((g) => g.items)
    .map((x) => model.byId[x.id].name)
    .join(', ')
