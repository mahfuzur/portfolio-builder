// Turns a résumé into the files the editor holds.
//
// A file is { id, name, format, mime, count, blocks, lines }. `blocks` is what the preview draws. `lines` is the
// source: each line is { t: tokens, b: number of the block it belongs to, first: true on a block's first line }.
// A token is [kind, text]. The text of all tokens, joined, is the file as it is downloaded, and every format is valid.
import { host, paragraphs, period, place, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

// kinds: h heading, k field name, v value, c note, p punctuation, t plain text, e the editor's own English words
const H = (x) => ['h', x]
const K = (x) => ['k', x]
const V = (x) => ['v', x]
const C = (x) => ['c', x]
const P = (x) => ['p', x]
const T = (x) => ['t', x]
const E = (x) => ['e', x]

const oneLine = (text) => String(text || '').replace(/\s+/g, ' ').trim()
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

export const lineText = (line) => line.t.map((x) => x[1]).join('')
export const fileText = (file) => file.lines.map(lineText).join('\n') + '\n'

// the first sentence of a text, or the whole of it when it has no clear end
function firstSentence(text) {
  const p = oneLine(paragraphs(text)[0])
  const m = p.match(/^.{12,}?(?:[.!?](?=\s|$)|[。！？؟])/u)
  return m ? m[0] : p
}

// Collects lines, and remembers which block they belong to.
function writer() {
  const lines = []
  let b = -1
  let first = false
  return {
    lines,
    block() {
      b += 1
      first = true
    },
    add(...t) {
      lines.push({ t, b, first })
      first = false
    },
  }
}

/* ---- experience.yaml ---- */

// a value YAML would read as something other than this text has to be quoted
function scalar(text) {
  const risky =
    /^[\s\-?:,[\]{}#&*!|>'"%@`]/.test(text) || /:(\s|$)|\s#|\s$/.test(text) || /^(true|false|yes|no|on|off|null|~)$/i.test(text) || /^[\d.+-]\S*$/.test(text)
  return risky ? JSON.stringify(text) : text
}

function yamlFile(work) {
  const w = writer()
  w.block()
  w.add(C(`# ${plural(work.length, 'job')}${work.length > 1 ? ', newest first' : ''}`))
  for (const j of work) {
    w.block()
    let lead = '- '
    const field = (key, value, write = scalar) => {
      if (!value) return
      w.add(P(lead), K(key), P(': '), V(write(oneLine(value))))
      lead = '  '
    }
    field('role', j.position)
    field('place', j.name)
    if (j.startDate || j.endDate) field('dates', j.startDate ? `${j.startDate} to ${j.endDate || 'now'}` : j.endDate, String)
    field('link', j.url)
    const ps = paragraphs(j.summary).map(oneLine)
    if (ps.length === 1) field('summary', ps[0])
    else if (ps.length) {
      w.add(P('  '), K('summary'), P(': |'))
      ps.forEach((p, i) => {
        if (i) w.add(T(''))
        w.add(P('    '), V(p))
      })
    }
    if (j.highlights.length) {
      w.add(P('  '), K('did'), P(':'))
      for (const h of j.highlights) w.add(P('    - '), V(scalar(oneLine(h))))
    }
  }
  return { format: 'YAML', mime: 'application/yaml', lines: w.lines }
}

/* ---- projects.json ---- */

function jsonFile(projects) {
  const w = writer()
  projects.forEach((p, i) => {
    w.block()
    if (!i) w.add(P('['))
    w.add(P('  {'))
    const fields = [
      ['name', p.name],
      ['year', p.startDate || p.endDate ? period(p.startDate, p.endDate) : ''],
      ['summary', p.description],
      ['result', p.highlights],
      ['tags', p.keywords],
      ['link', p.url],
    ].filter(([, v]) => v.length)
    fields.forEach(([key, v], f) => {
      const comma = f < fields.length - 1 ? ',' : ''
      const k = [P('    '), K(JSON.stringify(key)), P(': ')]
      if (!Array.isArray(v)) return w.add(...k, V(JSON.stringify(v)), P(comma))
      // short words stay on one line; sentences get a line each
      if (key === 'tags') {
        const t = v.flatMap((x, n) => [P(n ? ', ' : ''), V(JSON.stringify(x))])
        return w.add(...k, P('['), ...t, P(`]${comma}`))
      }
      w.add(...k, P('['))
      v.forEach((x, n) => w.add(P('      '), V(JSON.stringify(x)), P(n < v.length - 1 ? ',' : '')))
      w.add(P(`    ]${comma}`))
    })
    w.add(P(i < projects.length - 1 ? '  },' : '  }'))
    if (i === projects.length - 1) w.add(P(']'))
  })
  return { format: 'JSON', mime: 'application/json', lines: w.lines }
}

/* ---- skills.csv ---- */

const cell = (text) => (/[",\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text)

function csvFile(skills) {
  const w = writer()
  const bare = skills.every((k) => !k.keywords.length)
  w.block()
  w.add(H('area'), ...(bare ? [] : [P(','), H('skill')]))
  for (const k of skills) {
    w.block()
    const area = K(cell(oneLine(k.name)))
    if (bare) w.add(area)
    else for (const x of k.keywords.length ? k.keywords : ['']) w.add(area, P(','), V(cell(oneLine(x))))
  }
  return { format: 'CSV', mime: 'text/csv', lines: w.lines }
}

/* ---- education.txt ---- */

function txtFile(education) {
  const w = writer()
  const when = education.map((e) => (e.startDate ? period(e.startDate, e.endDate) : year(e.endDate)))
  const wide = Math.max(...when.map((x) => x.length))
  education.forEach((e, i) => {
    w.block()
    const d = degree(e)
    const lead = wide ? [K(when[i]), P(' '.repeat(wide - when[i].length + 2))] : []
    w.add(...lead, ...(d ? [V(oneLine(d)), P(', '), T(oneLine(e.institution))] : [V(oneLine(e.institution))]))
  })
  return { format: 'Plain text', mime: 'text/plain', lines: w.lines, when, hang: wide + 2 }
}

/* ---- contact.card ---- */

function cardFile(rows) {
  const w = writer()
  const wide = Math.min(14, Math.max(...rows.map((r) => r.label.length)))
  for (const r of rows) {
    w.block()
    w.add(K(r.label), P(`:${' '.repeat(Math.max(0, wide - r.label.length) + 1)}`), V(r.text))
  }
  return { format: 'Contact card', mime: 'text/plain', lines: w.lines, hang: wide + 2 }
}

/* ---- the folder ---- */

export function makeFiles(resume, wanted) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const show = (k) => wanted.includes(k)
  const files = []

  /* about.md */
  const parts = []
  const prose = (title, text) => {
    const ps = paragraphs(text).map(oneLine)
    if (ps.length) parts.push({ title, ps, items: [] })
  }
  prose('', basics.summary)
  prose('Why I do this', extras.why)
  prose('How I work', extras.how)
  prose('Outside work', extras.outside)
  if (!extras.outside && interests.length) {
    const items = interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': '))
    parts.push({ title: 'Outside work', ps: [], items })
  }
  prose('What comes next', extras.next)
  const side = extras.sideProject
  if (side.name) parts.push({ title: 'On the side', ps: paragraphs(side.description).map(oneLine), items: [], link: side })
  if (show('about') && parts.length) {
    const w = writer()
    parts.forEach((p, i) => {
      w.block()
      if (!i) {
        w.add(H('# About'))
        w.add(T(''))
      }
      if (p.title) {
        w.add(H(`## ${p.title}`))
        w.add(T(''))
      }
      if (p.link) {
        w.add(...(p.link.url ? [P('['), K(oneLine(p.link.name)), P(']('), V(p.link.url), P(')')] : [T(oneLine(p.link.name))]))
        if (p.ps.length) w.add(T(''))
      }
      p.ps.forEach((x, n) => {
        if (n) w.add(T(''))
        w.add(T(x))
      })
      for (const x of p.items) w.add(P('- '), T(oneLine(x)))
      if (i < parts.length - 1) w.add(T(''))
    })
    files.push({ id: 'about', name: 'about.md', title: 'About', format: 'Markdown', mime: 'text/markdown', lines: w.lines, data: parts, says: 'the longer version', count: '' })
  }

  if (show('experience') && work.length) {
    const starts = work.map((j) => year(j.startDate)).filter(Boolean).sort()
    const ends = work.map((j) => (j.startDate && !j.endDate ? 'now' : year(j.endDate))).filter(Boolean).sort()
    const span = starts.length ? period(starts[0], ends.at(-1) === 'now' ? '' : ends.at(-1)) : ''
    files.push({
      id: 'experience',
      name: 'experience.yaml',
      title: 'Experience',
      ...yamlFile(work),
      data: work,
      says: [plural(work.length, 'job'), span].filter(Boolean).join(', '),
      count: work.length,
    })
  }
  if (show('projects') && projects.length)
    files.push({ id: 'projects', name: 'projects.json', title: 'Projects', ...jsonFile(projects), data: projects, says: plural(projects.length, 'project'), count: projects.length })
  if (show('skills') && skills.length) {
    const n = skills.reduce((sum, k) => sum + k.keywords.length, 0)
    const says = n ? `${plural(n, 'skill')} in ${plural(skills.length, 'area')}` : plural(skills.length, 'skill')
    files.push({ id: 'skills', name: 'skills.csv', title: 'Skills', ...csvFile(skills), data: skills, says, count: n || skills.length })
  }
  if (show('education') && education.length)
    files.push({ id: 'education', name: 'education.txt', title: 'Education', ...txtFile(education), data: education, says: plural(education.length, 'qualification'), count: education.length })

  /* contact.card */
  const links = [
    basics.email && { label: 'email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'website', text: basics.url, href: basics.url },
    ...basics.profiles.map((p) => ({ label: oneLine(p.network) || host(p.url), text: p.url, href: p.url })),
  ].filter(Boolean)
  if (show('contact') && links.length) {
    const rows = [{ label: 'name', text: oneLine(basics.name) }, basics.label && { label: 'work', text: oneLine(basics.label) }, where && { label: 'place', text: where }, ...links].filter(Boolean)
    files.push({ id: 'contact', name: 'contact.card', title: 'Contact', ...cardFile(rows), data: rows, says: plural(links.length, 'way', 'ways') + ' to reach me', count: links.length })
  }

  /* readme.md, which lists the rest */
  const job = work[0]
  const fallback = job ? [job.position, job.name].filter(Boolean).join(', ') : ''
  const sentence = firstSentence(basics.summary) || oneLine(basics.label) || fallback
  const facts = [oneLine(basics.label), where].filter((x) => x && x !== sentence)
  const w = writer()
  w.block()
  w.add(H(`# ${oneLine(basics.name)}`))
  if (sentence) {
    w.block()
    w.add(T(sentence))
  }
  if (facts.length) {
    w.block()
    w.add(T(''))
    w.add(...facts.flatMap((x, i) => (i ? [P(' / '), T(x)] : [P('**'), V(x), P('**')])))
  }
  if (files.length) {
    w.block()
    w.add(T(''))
    w.add(H('## In this folder'))
    w.add(T(''))
    for (const f of files) w.add(P('- ['), K(f.name), P(']('), V(f.name), P(')'), T(' '), E(f.says))
  }
  files.unshift({
    id: 'readme',
    name: 'readme.md',
    title: '',
    format: 'Markdown',
    mime: 'text/markdown',
    lines: w.lines,
    data: { name: oneLine(basics.name), sentence, facts, files: files.map(({ id, name, says }) => ({ id, name, says })) },
    says: 'start here',
    count: '',
  })
  return files
}

// Right-to-left when the first letter that has a direction is from such a script.
export function isRtl({ basics, work }) {
  const m = `${basics.name} ${basics.summary} ${work[0]?.name || ''}`.match(/\p{L}/u)
  return Boolean(m && /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(m[0]))
}
