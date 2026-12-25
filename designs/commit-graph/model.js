// Turns a résumé into a history: a list of entries, newest first, and the branches they sit on.
import { host, paragraphs, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'education', 'side', 'outside', 'skills', 'contact']

// The design's own words. Any of them can be replaced with the "words" setting.
export const WORDS = {
  // messages
  next: 'Take the next step',
  firstJob: 'Start out as {role}',
  job: 'Start as {role}',
  promoted: 'Become {role}',
  jobNoRole: 'Start at {name}',
  start: 'Start {name}',
  finish: 'Finish {name}',
  open: 'Keep working on {name}',
  undatedProject: 'Work on {name}',
  study: 'Study {name}',
  studyAt: 'Study at {name}',
  studyDone: 'Finish {name}',
  studyOpen: 'Keep studying {name}',
  side: 'Keep a side project: {name}',
  outside: 'Keep a life outside work',
  origin: 'Begin here',
  // headings of an opened entry
  changed: 'What changed',
  why: 'Why',
  whatFor: 'What for',
  partOf: 'Part of',
  cameBack: 'What came back',
  ahead: 'What is next',
  reach: 'Where to write',
  inShort: 'In short',
  how: 'How',
  // sentences inside an entry
  role: '{role} at {name}',
  span: '{start} to {end}',
  since: 'since {start}',
  leaves: 'Leaves the main line in {start}',
  beside: 'and runs beside the work at {name}',
  returns: 'It comes back in {end}.',
  still: 'It is still open.',
  first: 'The main line starts here.',
  months: 'January February March April May June July August September October November December',
  now: 'now',
  undated: 'undated',
  // labels
  adds: 'adds',
  skills: 'Skills',
  lines: 'Lines',
  mainLine: 'Work',
  projects: 'Projects',
  studies: 'Study, life',
  follow: 'Follow',
  following: 'Following',
  ranBeside: 'Ran beside {name}',
  newer: 'Newer entry on this branch',
  older: 'Older entry on this branch',
  stop: 'Stop following',
  history: 'The history, newest first',
  hint: 'Open any dot to read it.',
  hintFollow: 'Follow a branch to see only what happened on it.',
  onMain: 'on the main line',
  onBranch: 'on the branch {name}',
}

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '')
const NOW = 1e5 // later than any year

// "2021" is read as the middle of 2021, so it sorts between a job that ended in February and one that began in August
function when(date) {
  if (!date) return null
  const [y, m, d] = date.split('-').map(Number)
  return y + (m ? (m - 1 + (d ? (d - 1) / 31 : 0)) / 12 : 0.5)
}

// "Principal architect" -> "principal architect", but "QA lead" and "UX" stay as they are
const lower = (text) => (/^\p{Lu}\p{Ll}/u.test(text) ? text[0].toLowerCase() + text.slice(1) : text)

export function cut(text, max = 60) {
  const all = Array.from(text)
  if (all.length <= max) return text
  const head = all.slice(0, max - 1).join('')
  const word = head.replace(/[\s,;:.–-]+\S*$/u, '')
  return (word.length > max / 2 ? word : head) + '…'
}

// The first sentence stands under the name; the whole text is in the first entry.
function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^[\s\S]{12,}?[.!?؟](?=\s|$)|^[\s\S]+?[。！？]/)
  return m ? m[0] : p
}

// Does a text name a skill? Every word of the skill has to be there, so nothing is claimed that the résumé does not say.
const stem = (w) => (w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w)
const tokens = (t) => t.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#]*/gu) || []
function names(text, skill) {
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(skill)) return text.includes(skill)
  const have = tokens(text)
  const low = new Set(have.map((w) => stem(w.toLowerCase())))
  const want = tokens(skill).filter((w) => !/^(and|or|with|the|of|in|for|to|a)$/i.test(w))
  // short names such as "Go" or "R" must match letter for letter
  return want.length > 0 && want.every((w) => (w.length <= 3 ? have.includes(w) : low.has(stem(w.toLowerCase()))))
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const words = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in WORDS && typeof v === 'string' && v.trim()) words[k] = v
  const say = (key, values = {}) => fill(words[key], values)
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const show = Object.fromEntries(SECTIONS.map((k) => [k, wanted.includes(k)]))
  const why = (name) => {
    const t = settings?.why && Object.hasOwn(settings.why, name) ? settings.why[name] : ''
    return typeof t === 'string' ? t : ''
  }

  const months = words.months.split(' ')
  const long = (date) => {
    if (!date) return ''
    const m = Number(date.split('-')[1])
    return m && months[m - 1] ? `${months[m - 1]} ${year(date)}` : year(date)
  }
  // dates down the side: the year first, so the years line up
  const short = (date) => {
    if (!date) return ''
    const m = Number(date.split('-')[1])
    return m && months[m - 1] ? `${year(date)} ${Array.from(months[m - 1]).slice(0, 3).join('')}` : year(date)
  }
  const years = (a, b) => {
    if (!a) return year(b)
    const end = b ? year(b) : words.now
    return year(a) === end ? end : `${year(a)}–${end}`
  }
  const span = (a, b) => {
    if (a && b) return long(a) === long(b) ? long(a) : say('span', { start: long(a), end: long(b) })
    return a ? say('since', { start: long(a) }) : long(b)
  }

  const rows = []
  const branches = []
  const add = (row) => rows.push({ parts: [], adds: [], links: [], ...row, parts: (row.parts || []).filter((p) => p && (p.text?.length || p.tags?.length || p.links?.length)) })
  const part = (title, text, more) => ({ title: words[title], text: [].concat(text).filter(Boolean), ...more })
  const link = (url) => (url ? [{ text: plainUrl(url), href: url }] : [])
  const branch = (b) => {
    branches.push(b)
    return b.id
  }

  // --- the main line: jobs -------------------------------------------------
  const jobs = show.work ? [...work].reverse().map((w, i) => ({ ...w, i, s: when(w.startDate), e: w.endDate ? when(w.endDate) : NOW })) : []
  // a job without a date keeps its place in the list
  jobs.forEach((j, i) => {
    if (j.s === null) {
      const newer = jobs.slice(i + 1).find((x) => x.s !== null)
      j.s = i ? jobs[i - 1].s + 0.001 : newer ? newer.s - 1 : j.e === NOW ? NOW / 2 : j.e - 1
    }
    if (j.e < j.s) j.e = j.s
  })
  let top = -Infinity
  jobs.sort((a, b) => a.s - b.s || a.i - b.i)
  jobs.forEach((j, i) => {
    const before = jobs[i - 1]
    if (before && before.e <= j.s + 0.001) j.s = Math.max(j.s, top + 0.0005)
    const role = lower(j.position)
    const key = !role ? 'jobNoRole' : !i ? 'firstJob' : before.name === j.name ? 'promoted' : 'job'
    const fact = [j.position ? say('role', { role: j.position, name: j.name }) : j.name, span(j.startDate, j.endDate)].filter(Boolean).join(', ') + '.'
    const reason = why(j.name)
    const source = [j.name, j.position, j.summary, ...j.highlights].join(' \n ')
    add({
      kind: 'job',
      t: j.s,
      old: j.startDate,
      date: short(j.startDate),
      message: say(key, { role, name: j.name }),
      employer: j.position ? j.name : '',
      source,
      name: j.name,
      parts: [part('changed', reason ? [fact, ...paragraphs(j.summary)] : fact), reason ? part('why', reason) : part('whatFor', paragraphs(j.summary)), { links: link(j.url) }],
    })
    top = j.s
    // what came of the job stands at the end of it, just below whatever came next
    j.highlights.forEach((h, n) => {
      const t = Math.max(j.e === NOW ? NOW - 0.1 + j.i * 0.001 : j.e - 0.02, j.s + 0.0001) + (j.highlights.length - n) * 1e-6
      top = Math.max(top, t)
      add({
        kind: 'point',
        t,
        old: j.endDate || (j.startDate ? '' : undefined),
        date: years(j.startDate, j.endDate),
        message: h,
        of: j.name,
        parts: [part('partOf', fact), part('whatFor', paragraphs(j.summary))],
      })
    })
  })
  const beside = (s, e) => [...new Set(jobs.filter((j) => j.startDate && Math.min(e, j.e) - Math.max(s, j.s) > 0.25).map((j) => j.name))]
  const list = (all) => (all.length > 2 ? `${all.slice(0, 2).join(', ')} +${all.length - 2}` : all.join(', '))

  // --- branches: projects and study ----------------------------------------
  let undated = 0
  const grow = (x, id, color, say_, tags) => {
    const s = when(x.startDate)
    let e = x.endDate ? when(x.endDate) : null
    const name = x.name
    const base = { branch: id, color, name, source: x.source }
    const reason = why(x.key)
    const cameBack = { ...part('cameBack', []), tags, links: link(x.url) }
    if (s === null) {
      // no beginning known: one dot on a short loop
      branch({ id, name, color, when: year(x.endDate), beside: [] })
      add({
        ...base,
        kind: 'loop',
        t: e ?? (color === 'study' ? -1 : NOW - 1 - undated++ * 0.001),
        old: x.endDate,
        date: short(x.endDate),
        message: say_.single,
        label: x.label,
        parts: [part('changed', x.text.length ? x.text : x.fact), { title: '', text: x.points, points: true }, reason && part('why', reason), cameBack],
      })
      return
    }
    const isOpen = e === null
    e = isOpen ? NOW - 0.5 - branches.length * 0.001 : Math.max(e, s + 0.05)
    const near = beside(s, isOpen ? NOW : e)
    branch({ id, name, color, when: years(x.startDate, x.endDate), beside: near })
    const fact = [
      [say('leaves', { start: long(x.startDate) }), near.length ? say('beside', { name: list(near) }) : ''].filter(Boolean).join(' ') + '.',
      isOpen ? words.still : say('returns', { end: long(x.endDate) }),
    ].join(' ')
    add({
      ...base,
      kind: isOpen ? 'open' : 'finish',
      t: e,
      old: x.endDate,
      date: isOpen ? words.now : short(x.endDate),
      message: isOpen ? say_.open : say_.finish,
      named: Boolean(x.label),
      follow: true,
      parts: [part('changed', x.text.length ? x.text : x.fact), cameBack],
    })
    x.points.forEach((h, n) => {
      add({
        ...base,
        kind: 'step',
        t: Math.max(e - 0.01, s + 0.0001) - n * 1e-6,
        old: x.endDate,
        date: years(x.startDate, x.endDate),
        message: h,
        follow: true,
        named: true,
        parts: [part('partOf', `${name}, ${span(x.startDate, x.endDate)}.`), part('whatFor', x.text)],
      })
    })
    add({ ...base, kind: 'start', first: true, t: s, old: x.startDate, date: short(x.startDate), message: say_.start, named: Boolean(x.label), follow: true, parts: [part('changed', fact), reason && part('why', reason)] })
  }

  if (show.projects)
    projects.forEach((p, i) =>
      grow(
        {
          ...p,
          key: p.name,
          text: paragraphs(p.description),
          points: p.highlights,
          fact: [p.name, span(p.startDate, p.endDate)].filter(Boolean).join(', ') + '.',
          source: [p.name, p.description, ...p.highlights, ...p.keywords].join(' \n '),
        },
        `p${i}`,
        'project',
        { start: say('start', p), finish: say('finish', p), open: say('open', p), single: say(p.endDate ? 'finish' : 'undatedProject', p) },
        p.keywords
      )
    )
  if (show.education)
    education.forEach((e, i) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      const subject = e.area || e.studyType
      const at = say('studyAt', { name: e.institution })
      const study = subject ? say('study', { name: subject }) : at
      const done = say('studyDone', { name: degree || e.institution })
      grow(
        {
          ...e,
          key: e.institution,
          name: e.institution,
          label: subject ? e.institution : '',
          text: [],
          points: [],
          fact: [degree, e.institution, span(e.startDate, e.endDate)].filter(Boolean).join(', ') + '.',
          source: [e.institution, e.studyType, e.area].join(' \n '),
        },
        `e${i}`,
        'study',
        { start: study, finish: done, open: subject ? say('studyOpen', { name: subject }) : at, single: e.endDate ? done : study },
        []
      )
    })

  // --- two things without dates that are simply still going ------------------
  const side = extras.sideProject
  if (show.side && side.name) {
    branch({ id: 'side', name: side.name, color: 'project', when: '', beside: [] })
    add({ kind: 'ring', branch: 'side', color: 'project', name: side.name, t: NOW - 0.6, date: '', message: say('side', side), parts: [part('changed', paragraphs(side.description), { links: link(side.url) })] })
  }
  const hobbies = interests.map((i) => i.name)
  if (show.outside && (extras.outside || hobbies.length)) {
    branch({ id: 'outside', name: words.outside, color: 'study', when: '', beside: [], away: true })
    add({ kind: 'ring', branch: 'outside', color: 'study', name: words.outside, t: NOW - 0.7, date: '', message: words.outside, parts: [part('changed', paragraphs(extras.outside)), { tags: hobbies }] })
  }

  // --- the two ends of the line ---------------------------------------------
  const contact = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const links = show.contact ? contact : []
  const ahead = show.about ? paragraphs(extras.next) : []
  if (links.length || ahead.length)
    add({ kind: 'next', t: Infinity, date: '', message: words.next, quick: links, parts: [part('ahead', ahead), { title: words.reach, links }] })
  const about = show.about ? [part('inShort', paragraphs(basics.summary)), part('why', paragraphs(extras.why)), part('how', paragraphs(extras.how))] : []
  add({ kind: 'origin', t: -Infinity, date: '', message: words.origin, parts: about.some((p) => p.text.length) ? about : [part('changed', words.first)] })

  rows.forEach((r, i) => (r.n = i))
  // Infinity - Infinity is not a number, so the two ends are compared by hand
  rows.sort((a, b) => (a.t === b.t ? a.n - b.n : b.t > a.t ? 1 : -1))

  // spacing tightens for entries more than ten years older than the newest date on the résumé
  const newest = Math.max(0, ...[...jobs, ...projects, ...education].flatMap((x) => [Number(year(x.startDate)), Number(year(x.endDate))]))
  rows.forEach((r, i) => {
    r.id = `cg-${i}`
    const y = Number(year(r.old))
    r.tight = Boolean(y) && newest - y > 10
  })
  if (rows.length > 1 && rows[rows.length - 2].tight) rows[rows.length - 1].tight = true

  // --- skills: each is put on the first entry that names it ------------------
  const legend = show.skills ? skills.map((g) => ({ name: g.keywords.length ? g.name : '', items: (g.keywords.length ? g.keywords : [g.name]).map((name) => ({ name, row: null })) })) : []
  const places = [...rows].reverse().filter((r) => r.source && (r.kind === 'job' || r.first || r.kind === 'loop'))
  for (const g of legend)
    for (const k of g.items) {
      const put = settings?.adds && Object.hasOwn(settings.adds, k.name) ? settings.adds[k.name] : ''
      const r = places.find((x) => x.name === put) || places.find((x) => names(x.source, k.name))
      if (!r) continue
      k.row = r.id
      if (!r.adds.includes(k.name)) r.adds.push(k.name)
    }

  return {
    words,
    say,
    name: basics.name,
    line: show.about ? firstSentence(basics.summary) || basics.label : basics.label,
    facts: [show.about && basics.summary ? basics.label : '', place(basics.location)].filter(Boolean),
    rows,
    branches,
    legend,
    jobs: jobs.length,
    list,
    wide: lanes(rows, branches, 3),
    narrow: lanes(rows, branches, 1),
  }
}

// Gives every branch a lane beside the main line. Lane 0 is the main line, 1 to `room` are for branches,
// and whatever does not fit shares lane room + 1. Returns, for each row, the pieces of line that cross it.
function lanes(rows, branches, room) {
  const spans = branches
    .map((b) => {
      const at = rows.flatMap((r, i) => (r.branch === b.id ? [i] : []))
      return { ...b, from: Math.min(...at), to: Math.max(...at) }
    })
    .sort((a, b) => b.to - a.to)
  const taken = []
  for (const s of spans) {
    const free = Array.from({ length: room }, (_, i) => i + 1).find((l) => !taken.some((t) => t.lane === l && t.from <= s.to && t.to >= s.from))
    s.lane = free || room + 1
    s.over = !free
    if (free) taken.push(s)
  }
  // branches that share the last lane at the same time are counted together
  const groups = []
  for (const s of spans.filter((x) => x.over)) {
    const g = groups.find((x) => x.from <= s.to && x.to >= s.from)
    if (g) {
      g.from = Math.min(g.from, s.from)
      g.n++
    } else groups.push({ from: s.from, to: s.to, n: 1 })
  }
  return rows.map((r, i) => ({
    lines: spans
      .filter((s) => s.from <= i && s.to >= i)
      .map((s) => ({
        id: s.id,
        color: s.color,
        lane: s.lane,
        over: s.over,
        // how this branch crosses the row
        shape: r.branch !== s.id ? 'pass' : r.kind === 'step' ? 'pass' : r.kind === 'start' ? 'fork' : r.kind === 'finish' ? 'merge' : r.kind === 'open' ? 'end' : r.kind === 'ring' ? 'ring' : 'loop',
        mine: r.branch === s.id,
      })),
    count: groups.find((g) => g.to === i)?.n || 0,
  }))
}
