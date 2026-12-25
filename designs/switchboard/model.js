// Turns a résumé into sockets and the lines between them. Pure: no window, nothing random.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['skills', 'work', 'projects', 'side', 'education', 'contact', 'more']

/* ------------------------------------------------------------------ words */

const spaceless = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const tokens = (text) =>
  [...text.matchAll(/[\p{L}\p{M}\p{N}+#]+/gu)].map((m) => ({
    raw: m[0],
    word: stem(m[0].normalize('NFKC').toLowerCase()),
    from: m.index,
    to: m.index + m[0].length,
  }))
const key = (text) => tokens(text).map((t) => t.word).join(' ')
const same = (a, b) => a === b || (key(a) !== '' && key(a) === key(b))
// "Grading and drainage" answers to itself and to each half
const halves = (name) => name.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).map(key).filter(Boolean)

// Where a name is written out in a text: [from, to], or null. Names of three letters or fewer ("Go", "R"),
// and the names of employers and projects, must match capital for capital.
function find(text, name, exact) {
  if (!text || !name) return null
  if (spaceless.test(name)) {
    const at = Array.from(name).length > 1 ? text.indexOf(name) : -1
    return at < 0 ? null : [at, at + name.length]
  }
  const want = tokens(name)
  if (!want.length) return null
  const short = want.length === 1 && Array.from(want[0].raw).length <= 3
  if (short && want[0].raw === want[0].raw.toLowerCase() && /[a-z]/.test(want[0].raw)) return null
  const strict = exact || short
  const have = tokens(text)
  for (let i = 0; i + want.length <= have.length; i++) {
    if (want.every((w, k) => (strict ? w.raw === have[i + k].raw : w.word === have[i + k].word))) return [have[i].from, have[i + want.length - 1].to]
  }
  return null
}

const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})

/* ---------------------------------------------------------------- the board */

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const on = (x) => show.includes(x)
  const items = {}
  const add = (id, item) => (items[id] = { id, ...item, partners: [] })

  /* ---- sockets */

  const groups = []
  const known = []
  let n = 0
  if (on('skills'))
    for (const g of skills) {
      const own = []
      for (const name of g.keywords.length ? g.keywords : [g.name]) {
        if (known.some((k) => same(k.name, name))) continue
        const k = add(`s${n++}`, { kind: 'skill', name, group: g.keywords.length ? g.name : '', parts: halves(name) })
        known.push(k)
        own.push(k)
      }
      if (!own.length) continue
      // groups that are only a name share one row
      const last = groups[groups.length - 1]
      if (!g.keywords.length && last && !last.name) last.items.push(...own)
      else groups.push({ name: g.keywords.length ? g.name : '', items: own })
    }

  const jobs = (on('work') ? work : []).map((w, i) =>
    add(`w${i}`, {
      kind: 'job',
      name: w.name,
      small: period(w.startDate, w.endDate),
      role: w.position,
      text: paragraphs(w.summary),
      points: w.highlights,
      url: w.url,
      // where to look for a skill, the most particular words first
      lines: [...w.highlights, ...paragraphs(w.summary), w.position].filter(Boolean),
      tags: [],
    })
  )
  const made = (on('projects') ? projects : []).map((p, i) =>
    add(`p${i}`, {
      kind: 'project',
      name: p.name,
      small: period(p.startDate, p.endDate),
      role: '',
      text: paragraphs(p.description),
      points: p.highlights,
      url: p.url,
      lines: [...paragraphs(p.description), ...p.highlights, p.name].filter(Boolean),
      tags: p.keywords,
    })
  )
  const aside = extras.sideProject
  if (on('side') && aside.name)
    made.push(
      add('side', {
        kind: 'project',
        side: true,
        name: aside.name,
        small: 'Side project',
        role: '',
        text: paragraphs(aside.description),
        points: [],
        url: aside.url,
        lines: [...paragraphs(aside.description), aside.name],
        tags: [],
      })
    )
  const studies = (on('education') ? education : []).map((e, i) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(e.studyType && e.area && /^\p{sc=Latn}/u.test(e.area) ? ' in ' : ', ')
    return add(`e${i}`, {
      kind: 'study',
      name: degree || e.institution,
      small: period(e.startDate, e.endDate),
      role: degree ? e.institution : '',
      text: [],
      points: [],
      url: e.url,
      tags: [],
    })
  })
  const outside = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ]
        .filter(Boolean)
        .map((c, i) => add(`c${i}`, { kind: 'line', ...c }))
    : []

  /* ---- lines: only where the résumé's own words, or the owner, say so */

  const links = {}
  const pair = (a, b) => [a, b].sort().join('|')
  const join = (a, b, how) => {
    if (links[pair(a.id, b.id)]) return
    links[pair(a.id, b.id)] = how
    a.partners.push(b.id)
    b.partners.push(a.id)
  }

  // the owner's word comes first: a quotation to show, true, or false for "there is no line here"
  const cut = new Set()
  const all = [...known, ...jobs, ...made]
  for (const [one, list] of Object.entries(object(settings?.links)))
    for (const [two, words] of Object.entries(object(list)))
      for (const a of all.filter((x) => same(x.name, one)))
        for (const b of all.filter((x) => x !== a && same(x.name, two))) {
          if (words === false) cut.add(pair(a.id, b.id))
          else if (words === true || (typeof words === 'string' && words.trim())) {
            // the work holds the words; a skill is only a name
            const w = b.lines ? b : a
            if (!w.lines) continue
            let line = w.lines[0]
            let mark = null
            if (words !== true)
              for (const l of w.lines) {
                const at = l.toLowerCase().indexOf(words.trim().toLowerCase())
                if (at < 0) continue
                line = l
                mark = [at, at + words.trim().length]
                break
              }
            join(a, b, { line, mark, tag: '' })
          }
        }

  const look = (a, b, lines, name, exact) => {
    if (cut.has(pair(a.id, b.id))) return
    for (const line of lines) {
      const mark = find(line, name, exact)
      if (mark) return join(a, b, { line, mark, tag: '' })
    }
  }
  for (const k of known)
    for (const w of [...jobs, ...made]) {
      look(k, w, w.lines, k.name)
      const tag = w.tags.find((t) => same(t, k.name) || (k.parts.length > 1 && k.parts.includes(key(t))))
      if (tag && !cut.has(pair(k.id, w.id))) join(k, w, { line: w.lines[0], mark: null, tag })
    }
  for (const j of jobs)
    for (const p of made) {
      look(j, p, j.lines, p.name, true)
      look(j, p, p.lines, j.name, true)
    }
  // the order things stand in on the board
  const order = Object.keys(items)
  for (const x of all) x.partners.sort((a, b) => order.indexOf(a) - order.indexOf(b))

  /* ---- the two halves */

  const banks = {
    skills: groups.length && { id: 'skills', title: 'Skills', groups },
    work: jobs.length && { id: 'work', title: 'Experience', groups: [{ name: '', items: jobs }] },
    projects: made.length && { id: 'projects', title: on('projects') && projects.length ? 'Projects' : 'Side project', groups: [{ name: '', items: made }] },
    study: studies.length && { id: 'study', title: 'Education', groups: [{ name: '', items: studies }] },
  }
  let left = [banks.skills, banks.study].filter(Boolean)
  let right = [banks.work, banks.projects].filter(Boolean)
  // a half with nothing on it borrows the other's second bank; a single bank has the whole board
  if (!left.length && right.length > 1) left = [right.shift()]
  else if (!right.length && left.length > 1) right = [left.pop()]
  else if (!left.length) [left, right] = [right, []]
  for (const b of left) for (const g of b.groups) for (const x of g.items) x.half = 'left'
  for (const b of right) for (const g of b.groups) for (const x of g.items) x.half = 'right'

  /* ---- the person */

  const paras = paragraphs(basics.summary)
  const first = paras[0] || ''
  const stop = first.match(/^.*?(?:[.!?](?=\s)|[。！？])/su)
  const lead = stop ? stop[0].trim() : first
  const rest = [stop ? first.slice(stop[0].length).trim() : '', ...paras.slice(1)].filter(Boolean)
  const back = on('more')
    ? [
        ['Why I do this', extras.why],
        ['How I work', extras.how],
        ['Away from work', extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')],
        ['What I want next', extras.next],
      ].filter(([, t]) => t)
    : []

  const sample = `${basics.name} ${basics.label} ${basics.summary}`
  const count = (re) => (sample.match(re) || []).length
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && count(/[\p{sc=Arab}\p{sc=Hebr}\p{sc=Syrc}\p{sc=Thaa}]/gu) > count(/\p{sc=Latn}/gu))

  const m = {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    lead,
    rest,
    back,
    items,
    links,
    left,
    right,
    outside,
    jobs,
    made,
    studies,
    groups,
    known,
    rtl,
    pairable: known.some((k) => k.partners.length) || jobs.some((j) => j.partners.length),
  }
  m.opening = opening(m, settings?.opening)
  return m
}

export const linkOf = (m, a, b) => (a && b ? m.links[[a, b].sort().join('|')] : undefined)

// What is plugged in when the page opens: one call, one plug, or nothing.
function opening(m, wish) {
  if (wish === 'none') return []
  const board = [...m.known, ...m.jobs, ...m.made]
  if (Array.isArray(wish)) {
    const [a, b] = wish.map((name) => typeof name === 'string' && board.find((x) => same(x.name, name)))
    if (a && linkOf(m, a.id, b?.id)) return [a.id, b.id]
    if (a) return [a.id]
  }
  const across = board.find((x) => x.half === 'left' && x.partners.some((p) => m.items[p].half === 'right'))
  if (wish !== 'plug' && across) return [across.id, across.partners.find((p) => m.items[p].half === 'right')]
  const one = across || m.jobs[0] || m.made[0] || m.known[0] || m.studies[0]
  return one ? [one.id] : []
}
