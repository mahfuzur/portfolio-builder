// Turns a résumé into paper: a list of notes, each with a front and, when there is more to say, sheets stuck behind it.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'
import { foreign, linesOf, pickSize, take } from './writing'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']

const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim()
const sentences = (t) => clean(t).split(/(?<=[.!?])\s+|(?<=[。！？])/).filter(Boolean)
const ROOM = 0.58 // what is left under a heading
const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase()

// ---- the sheets behind: lines of small writing, nine to a sheet

const BACK_LINES = 9.2
function sheets(lines, perLine = 28, max = BACK_LINES) {
  const out = []
  let page = []
  let used = 0
  const turn = () => {
    if (page.length) out.push(page)
    page = []
    used = 0
  }
  for (const line of lines) {
    if (line.kind) {
      if (used + 2.2 > max) turn()
      page.push(line)
      used += line.kind === 'link' ? 2.2 : linesOf(line.t, perLine)
      continue
    }
    let rest = line.t
    let first = true
    while (rest) {
      const need = linesOf(rest, perLine) + 0.35
      if (used + need <= max) {
        page.push({ ...line, t: rest, dot: line.dot && first })
        used += need
        break
      }
      // whole sentences first; a sentence is cut only when it cannot fit on a sheet of its own
      const [a, b] = take(rest, (t) => used + linesOf(t, perLine) + 0.35 <= max, used === 0)
      if (a) page.push({ ...line, t: a, dot: line.dot && first })
      if (a) first = false
      rest = b
      turn()
    }
  }
  turn()
  return out
}

// ---- which job a project came from, and which skill a job or project used

function jobOf(project, work, from) {
  const told = from?.[project.name]
  if (told) {
    const i = work.findIndex((w) => same(w.name, told))
    if (i >= 0) return i
  }
  const name = clean(project.name).toLowerCase()
  const said = work.findIndex((w) => clean([w.summary, ...w.highlights].join(' ')).toLowerCase().includes(name))
  if (said >= 0) return said
  const y = year(project.startDate) || year(project.endDate)
  if (!y) return -1
  return work.findIndex((w) => w.startDate && year(w.startDate) <= y && (!w.endDate || year(w.endDate) >= y))
}

const stem = (w) => {
  const cut = w.replace(/(ings?|ers?|ed|es|s|e)$/, '')
  return cut.length >= 4 ? cut : w
}
const stems = (t) =>
  slugify(t)
    .split('-')
    .filter((w) => w.length >= 4 || /[^\u0000-\u024f]/.test(w))
    .map(stem)

// Reads the words of each job and project against the words of each skill, then gathers:
// the skill that explains most of what is left takes it, and so on. Weak matches are left out.
function skillsOf(items, skills, plain) {
  const score = skills.map((k) => {
    // words that fit everything this person does say nothing about one job
    const all = [...new Set(stems(k.label))]
    const words = all.some((w) => !plain.has(w)) ? all.filter((w) => !plain.has(w)) : all
    const own = items.map((n) => {
      const found = words.map((w) => Math.max(0, ...n.words.map(([text, weight]) => (n.stems.get(text).has(w) ? weight : 0))))
      return found.reduce((a, b) => a + b, 0) / (words.length || 1)
    })
    // a job used what its projects used
    return items.map((n, i) => (n.group === 'work' ? Math.max(own[i], ...items.map((p, j) => (p.job === n.id ? own[j] * 0.7 : 0))) : own[i]))
  })
  const best = new Map()
  const top = items.map((_, i) => Math.max(0, ...score.map((r) => r[i])))
  for (;;) {
    let pick = null
    skills.forEach((k, s) => {
      const take = items.filter((n, i) => !best.has(n.id) && score[s][i] >= 0.7 && score[s][i] >= top[i] * 0.55)
      const worth = take.reduce((n, x) => n + Math.min(3, score[s][items.indexOf(x)]), 0)
      if (take.length && (!pick || worth > pick.worth)) pick = { k, take, worth }
    })
    if (!pick) return best
    pick.take.forEach((n) => best.set(n.id, pick.k.id))
  }
}

// ---- the notes

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const notes = []
  const ids = new Set()
  const idFor = (kind, text) => {
    const base = `${kind}-${slugify(text).slice(0, 40) || 'x'}`
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return id
  }
  const add = (n) => {
    const note = { size: 'm', backs: [], words: [], ...n }
    notes.push(note)
    return note
  }

  // the cream note: a name and one sentence. The rest of the summary is behind it.
  {
    const text = paragraphs(basics.summary).map(clean)
    const first = sentences(text[0])[0] || ''
    const where = place(basics.location)
    const label = clean(basics.label)
    // the name takes what it needs; the sentence, then the job title, make do with the rest
    const size = nameSize(basics.name)
    let room = 0.655 - nameLines(basics.name, size) * size * 0.96 - (where ? 0.06 : 0)
    const roleLines = Math.min(2, linesOf(label, 39))
    room -= roleLines * 0.06
    const role = take(label, (t) => linesOf(t, 39) <= roleLines, true)[0]
    const longLabel = role !== label
    const lines = Math.max(1, Math.floor(room / 0.0745))
    const [line, more] = take(first, (t) => linesOf(t, 31) <= lines, true)
    const rest = [more, clean((text[0] || '').slice(first.length)), ...text.slice(1)].filter(Boolean)
    add({
      id: idFor('me', basics.name),
      group: 'about',
      paper: 'cream',
      size: 'cream',
      label: basics.name,
      front: { name: basics.name, nameSize: size, star: nameLines(basics.name, size) < 3, text: line, role, where },
      backs: sheets([...(longLabel ? [{ t: label }] : []), ...rest.map((t) => ({ t }))], 40, 8),
    })
  }

  // a yellow note with a short heading, its text running on behind when it is long
  const thought = (key, head, text, also = '') => {
    const t = paragraphs(text).map(clean).join(' ')
    if (!t && !also) return
    const body = t || also
    const size = pickSize([[body, 1]], ROOM)
    const [front, rest] = size.fits ? [body, ''] : take(body, (x) => pickSize([[x, 1]], ROOM).fits, true)
    add({
      id: idFor('about', key),
      group: 'about',
      paper: 'yellow',
      label: head,
      front: { head, text: front, f: pickSize([[front, 1]], ROOM).f },
      backs: sheets([rest && { t: rest }, t && also && { t: also }].filter(Boolean)),
    })
  }
  if (on('about')) {
    thought('why', 'Why', extras.why)
    thought('how', 'How I work', extras.how)
    thought('away', 'Away from work', extras.outside, interests.map((i) => [i.name, i.keywords.length && `(${i.keywords.join(', ')})`].filter(Boolean).join(' ')).join(', '))
    thought('next', 'What next', extras.next)
  }

  // title, a line under it, a small foot: jobs, projects, schools
  const card = ({ title, text = '', foot = '', lines, ...n }) => {
    title = clean(title)
    text = clean(text)
    const room = foot ? 0.6 : 0.76
    const full = title
    if (!pickSize([[title, 1.08], [text, 0.94]], room).fits) {
      const min = text ? [take(text, (t) => linesOf(t, 19) <= 2, true)[0], 0.94] : ['', 1]
      title = take(title, (t) => pickSize([[t, 1.08], min], room).fits, true)[0]
      text = min[0]
    }
    const cut = [!same(full, title) && { t: full }, text && n.sub && !same(text, n.sub) && { t: clean(n.sub) }].filter(Boolean)
    return add({
      ...n,
      front: { title, text, foot, underline: n.underline, corner: n.corner, f: pickSize([[title, 1.08], [text, 0.94]], room).f },
      backs: sheets([...cut, ...lines]),
    })
  }

  const jobs = !on('work')
    ? []
    : work.map((w) =>
        card({
          id: idFor('job', `${w.name} ${w.position}`),
          group: 'work',
          paper: 'pink',
          label: [w.position, w.name].filter(Boolean).join(', '),
          title: w.position || w.name,
          text: w.position ? w.name : '',
          sub: w.position ? w.name : '',
          foot: period(w.startDate, w.endDate),
          year: year(w.startDate) || year(w.endDate),
          words: [[w.position, 2], [w.summary, 1.5], [w.highlights.join(' '), 1]],
          lines: [
            ...paragraphs(w.summary).map((t) => ({ t: clean(t) })),
            ...w.highlights.map((t) => ({ t: clean(t), dot: true })),
            w.url && { kind: 'link', t: plainUrl(w.url), href: w.url },
          ].filter(Boolean),
        })
      )

  // the line on the front: the project's own words, short enough to read at a glance.
  // The whole description if it fits, else its first clause, else a highlight, else as much as there is room for.
  const oneLine = (name, says) => {
    const fits = (t) => t && pickSize([[clean(name), 1.08], [t, 0.94]], 0.76).fits
    const clause = (says[0] || '').split(/[,;:](?=\s)|\s[–—-]\s/)[0]
    return [says[0], sentences(says[0])[0], clause.length > 18 ? clause : '', ...says.slice(1)].find(fits) || (says[0] ? take(says[0], fits, true)[0] : '')
  }
  if (on('projects')) {
    for (const p of projects) {
      const says = [...paragraphs(p.description).map(clean), ...p.highlights.map(clean)]
      const line = oneLine(p.name, says)
      const j = on('work') ? jobOf(p, work, settings?.from) : -1
      const when = period(p.startDate, p.endDate)
      const rest = says.filter((t) => t !== line)
      const deeper = rest.length || p.keywords.length || p.url
      card({
        id: idFor('project', p.name),
        group: 'projects',
        paper: 'blue',
        label: p.name,
        title: p.name,
        text: line,
        job: jobs[j]?.id,
        year: year(p.startDate) || year(p.endDate),
        words: [[p.keywords.join(' '), 3], [p.name, 2], [says.join(' '), 1]],
        lines: !deeper && !when ? [] : [
          ...rest.map((t) => ({ t, dot: p.highlights.some((h) => clean(h) === t) })),
          p.keywords.length && { t: p.keywords.join(', '), kind: 'tags' },
          when && { t: when, kind: 'tags' },
          p.url && { kind: 'link', t: plainUrl(p.url), href: p.url },
        ].filter(Boolean),
      })
    }
    const side = extras.sideProject
    if (side.name)
      card({
        id: idFor('side', side.name),
        group: 'projects',
        paper: 'blue',
        aside: true,
        label: side.name,
        title: side.name,
        text: oneLine(side.name, [clean(side.description)].filter(Boolean)),
        lines: [
          side.description && oneLine(side.name, [clean(side.description)]) !== clean(side.description) && { t: clean(side.description) },
          side.url && { kind: 'link', t: plainUrl(side.url), href: side.url },
        ].filter(Boolean),
      })
  }

  const kinds = []
  if (on('skills'))
    skills.forEach((k) => {
      const kind = { name: k.name, ids: [] }
      for (const word of k.keywords.length ? k.keywords : [k.name]) {
        const n = add({
          id: idFor('skill', `${k.name} ${word}`),
          group: 'skills',
          paper: 'green',
          size: 's',
          label: word,
          kind: k.keywords.length ? k.name : '',
          front: { word: clean(word) },
        })
        kind.ids.push(n.id)
      }
      // skills given without keywords stand together under one strip
      const last = kinds[kinds.length - 1]
      if (!k.keywords.length && last?.plain) last.ids.push(...kind.ids)
      else kinds.push(k.keywords.length ? kind : { name: 'Skills', plain: true, ids: kind.ids })
    })

  if (on('education'))
    for (const e of education) {
      const degree = [e.studyType, e.area].filter(Boolean).join(' ')
      card({
        id: idFor('school', `${e.institution} ${degree}`),
        group: 'education',
        paper: 'yellow',
        label: [degree, e.institution].filter(Boolean).join(', '),
        title: degree || e.institution,
        text: degree ? e.institution : '',
        sub: degree ? e.institution : '',
        underline: true,
        corner: year(e.endDate) || year(e.startDate),
        year: year(e.endDate) || year(e.startDate),
        lines: [
          e.startDate && e.endDate && e.url && { t: period(e.startDate, e.endDate), kind: 'tags' },
          e.url && { kind: 'link', t: plainUrl(e.url), href: e.url },
        ].filter(Boolean),
      })
    }

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact'))
    for (let i = 0; i < links.length; i += 6)
      add({
        id: idFor('contact', String(i / 6 + 1)),
        group: 'contact',
        paper: 'sheet',
        size: 'tabs',
        label: 'Contact',
        front: { tabs: links.slice(i, i + 6), more: i > 0 },
      })

  const read = notes
    .filter((n) => n.group === 'work' || (n.group === 'projects' && !n.aside))
    .map((n) => ({ ...n, stems: new Map(n.words.map(([text]) => [text, new Set(stems(text))])) }))
  const uses = skillsOf(read, notes.filter((n) => n.group === 'skills'), new Set(stems([basics.label, ...skills.map((k) => k.name)].join(' '))))
  const dated = new Set(notes.map((n) => n.year).filter(Boolean)).size
  const sorts = ['time', 'kind', 'skill'].filter((k) => k === 'kind' || (k === 'time' && dated > 1) || (k === 'skill' && uses.size))
  return {
    name: basics.name,
    slug: slugify(basics.name),
    notes,
    byId: Object.fromEntries(notes.map((n) => [n.id, n])),
    kinds,
    uses,
    links,
    sorts,
    rtl: /^[^A-Za-z\u00c0-\u024f]*[\u0590-\u08ff\ufb1d-\ufefc]/.test(basics.name),
  }
}

// a long name goes down through three sizes, then wraps at the smallest
const nameWidth = (name, f) => [...name].reduce((n, c) => n + (foreign(c) ? (/[\u2e80-\uffdc]/.test(c) ? 0.86 : 0.56) : 0.43), 0) * f
const nameSize = (name) => [0.15, 0.126, 0.1].find((f) => nameWidth(name, f) <= 0.88) || 0.1
// it may break at a space or after a hyphen
function nameLines(name, f) {
  let lines = 1
  let x = 0
  for (const part of name.split(/(?<=[\s-])/)) {
    const w = nameWidth(part.trimEnd(), f)
    if (x && x + w > 0.86) {
      lines++
      x = 0
    }
    lines += Math.floor(w / 0.87)
    x += nameWidth(part, f)
  }
  return lines
}
