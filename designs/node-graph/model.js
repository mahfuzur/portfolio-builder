// Turns a résumé into nodes and links. Pure: no window, no random numbers.
import { host, period, place, plainUrl, slugify } from '../../lib/format.js'

export const SECTIONS = ['work', 'projects', 'education', 'skills', 'topics', 'side']
export const LABEL = 24 // characters a label may have before it is cut
const ROLE = 32
const SENTENCE = 110

export const KINDS = {
  person: { one: 'Person', many: 'Person' },
  work: { one: 'Employer', many: 'Work' },
  study: { one: 'Place of study', many: 'Study' },
  project: { one: 'Project', many: 'Projects' },
  side: { one: 'Side project', many: 'Side project' },
  skill: { one: 'Skill', many: 'Skills' },
  topic: { one: 'Topic', many: 'Topics' },
  more: { one: 'More skills', many: 'More' },
}

const chars = (t) => Array.from(t)

// whole words where there are any, never more than `max` characters
export function cut(text, max = LABEL) {
  const c = chars(text)
  if (c.length <= max) return text
  const head = c.slice(0, max - 1).join('')
  const word = head.replace(/\s+\S*$/, '')
  return (chars(word).length > max * 0.55 ? word : head).replace(/[\s,;:·&-]+$/, '') + '…'
}

function sentence(basics) {
  const first = (basics.summary.split(/\n/)[0].match(/^.*?(?:[.!?](?=\s|$)|[。！？])/) || [basics.summary.split(/\n/)[0]])[0].trim()
  if (first && chars(first).length <= SENTENCE) return first
  if (basics.label) return cut(basics.label, SENTENCE)
  return cut(first, SENTENCE)
}

/* ------------------------------------------------------------------ words */

const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}+#]+/gu) || []
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const key = (t) => words(t).map(stem).join(' ')
// "Grading and drainage" stands for itself and for each half
const halves = (t) => t.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).map(key).filter(Boolean)

// Is this phrase written out in the text? Very short names ("Go", "R") must match their capitals as well.
function mentions(text, phrase) {
  if (!text || !phrase) return false
  if (/^[\x21-\x7e]{1,3}$/.test(phrase)) {
    const safe = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return phrase !== phrase.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  const k = key(phrase)
  if (!k) return false
  // scripts written without spaces are looked for as they stand
  if (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(phrase)) return chars(phrase).length > 1 && text.includes(phrase)
  return ` ${key(text)} `.includes(` ${k} `)
}

const from = (d) => (d ? (d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d) : '')
const upto = (d) => (d ? (d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d) : '9999')

/* ------------------------------------------------------------------ graph */

const names = (v) => (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim())

export function build(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const nodes = []
  const links = []
  const ids = new Map()
  const id = (kind, name) => {
    const base = `${kind}-${slugify(name) || 'item'}`
    const n = (ids.get(base) || 0) + 1
    ids.set(base, n)
    return n > 1 ? `${base}-${n}` : base
  }
  const add = (node) => (nodes.push(node), node)
  const link = (a, b, extra = {}) => {
    if (a === b || links.some((l) => (l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id))) return
    links.push({ id: `${a.id}~${b.id}`, a: a.id, b: b.id, date: '', ...extra })
  }

  const contact = [
    basics.email && { kind: 'mail', name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'web', name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: 'letter', name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const me = add({
    id: 'person',
    kind: 'person',
    name: basics.name,
    label: basics.name,
    sentence: sentence(basics),
    role: basics.label,
    where: place(basics.location),
    summary: basics.summary,
    why: extras.why,
    how: extras.how,
    outside: extras.outside,
    interests: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')),
    next: extras.next,
  })

  const jobs = !show.includes('work')
    ? []
    : work.map((w) => ({
        id: id('work', w.name),
        kind: 'work',
        name: w.name,
        label: cut(w.name),
        role: w.position,
        sub: cut(w.position, ROLE),
        when: period(w.startDate, w.endDate),
        summary: w.summary,
        points: w.highlights,
        url: w.url,
        start: from(w.startDate),
        end: upto(w.endDate),
        text: [w.position, w.summary, ...w.highlights].join('. '),
      }))
  const plans = !show.includes('projects')
    ? []
    : projects.map((p) => ({
        id: id('project', p.name),
        kind: 'project',
        name: p.name,
        label: cut(p.name),
        when: period(p.startDate, p.endDate),
        summary: p.description,
        points: p.highlights,
        url: p.url,
        start: from(p.startDate),
        end: p.startDate && !p.endDate ? '9999' : upto(p.endDate || p.startDate),
        tags: p.keywords,
        text: [p.name, p.description, ...p.highlights].join('. '),
      }))
  const schools = !show.includes('education')
    ? []
    : education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
        return {
          id: id('study', e.institution),
          kind: 'study',
          name: e.institution,
          label: cut(e.institution),
          role: degree,
          sub: cut(e.area || e.studyType, ROLE),
          when: period(e.startDate, e.endDate),
          url: e.url,
          text: degree,
        }
      })

  // Where a project hangs: the setting, then a name written in either text, then the one job its dates fall in, then the person.
  const belongs = settings?.belongs && typeof settings.belongs === 'object' ? settings.belongs : {}
  const same = (a, b) => key(a) === key(b)
  const home = (p) => {
    const set = names(belongs[p.name])
    if (set.length) {
      const hit = [...jobs, ...schools].find((j) => set.some((n) => same(n, j.name)))
      return hit ? { to: hit } : { to: me }
    }
    const named = jobs.find((j) => mentions(j.text, p.name) || mentions(p.text, j.name))
    if (named) return { to: named }
    if (p.start) {
      const during = jobs.filter((j) => j.start && j.start <= p.start && j.end >= p.end)
      if (during.length === 1) return { to: during[0], note: 'same years' }
    }
    return { to: me }
  }
  const homes = plans.map(home)

  // story order: each job, then what hangs from it
  const put = (p, i) => {
    add(p)
    link(homes[i].to, p, { date: p.when, note: homes[i].note })
  }
  jobs.forEach((j) => {
    add(j)
    link(me, j, { date: j.when })
    plans.forEach((p, i) => homes[i].to === j && put(p, i))
  })
  plans.forEach((p, i) => homes[i].to === me && put(p, i))
  let side = null
  if (show.includes('side') && extras.sideProject.name) {
    const x = extras.sideProject
    side = add({ id: 'side', kind: 'side', name: x.name, label: cut(x.name), summary: x.description, url: x.url, points: [], text: x.description })
    link(me, side)
  }
  schools.forEach((e) => {
    add(e)
    link(me, e, { date: e.when })
    plans.forEach((p, i) => homes[i].to === e && put(p, i))
  })

  // Dots. A group with no keywords is itself a skill.
  const dots = []
  if (show.includes('skills'))
    for (const g of skills)
      for (const name of g.keywords.length ? g.keywords : [g.name])
        if (!dots.some((d) => same(d.name, name))) dots.push({ kind: 'skill', name, area: g.keywords.length ? g.name : '', users: new Set() })
  for (const p of plans)
    for (const tag of p.tags) {
      const hit = dots.find((d) => same(d.name, tag)) || dots.find((d) => d.kind === 'skill' && halves(d.name).length > 1 && halves(d.name).includes(key(tag)))
      if (hit) hit.users.add(p)
      else if (show.includes('topics')) dots.push({ kind: 'topic', name: tag, area: '', users: new Set([p]) })
    }
  const ties = settings?.ties && typeof settings.ties === 'object' ? settings.ties : {}
  const things = [...jobs, ...plans, ...(side ? [side] : []), ...schools]
  for (const d of dots) {
    for (const t of things) if (t.kind !== 'study' && mentions(t.text, d.name)) d.users.add(t)
    for (const [k, v] of Object.entries(ties)) if (same(k, d.name)) for (const n of names(v)) things.filter((t) => same(t.name, n)).forEach((t) => d.users.add(t))
  }
  for (const d of dots) {
    const node = add({ id: id(d.kind, d.name), kind: d.kind, name: d.name, label: cut(d.name), area: d.area })
    const users = things.filter((t) => d.users.has(t))
    if (users.length) users.forEach((t) => link(t, node))
    else link(me, node)
  }

  const graph = { me: me.id, nodes, links, contact }
  graph.near = neighbours(graph)
  return graph
}

function neighbours({ nodes, links }) {
  const near = Object.fromEntries(nodes.map((n) => [n.id, []]))
  for (const l of links) {
    near[l.a].push({ id: l.b, note: l.note })
    near[l.b].push({ id: l.a, note: l.note })
  }
  // in story order, whichever way round the link was made
  const at = Object.fromEntries(nodes.map((n, i) => [n.id, i]))
  for (const list of Object.values(near)) list.sort((a, b) => at[a.id] - at[b.id])
  return near
}

// The graph as it is drawn. Past `max` nodes the least connected dots of each area wait behind one "more" node.
export function visible(graph, max, openId) {
  const dots = graph.nodes.filter((n) => n.kind === 'skill' || n.kind === 'topic')
  const fixed = graph.nodes.length - dots.length
  if (graph.nodes.length <= max || dots.length < 2) return graph
  const area = (d) => (d.kind === 'topic' ? 'Topics' : d.area || 'Skills')
  const room = Math.max(4, max - fixed - new Set(dots.map(area)).size)
  const score = (d) => graph.near[d.id].filter((n) => n.id !== graph.me).length
  const keep = new Set([...dots].sort((a, b) => score(b) - score(a)).slice(0, room).map((d) => d.id))
  const groups = new Map()
  for (const d of dots) if (!keep.has(d.id)) groups.set(area(d), [...(groups.get(area(d)) || []), d])
  const nodes = graph.nodes.filter((n) => !dots.includes(n) || keep.has(n.id))
  const links = graph.links.filter((l) => nodes.some((n) => n.id === l.a) && nodes.some((n) => n.id === l.b))
  for (const [name, list] of groups) {
    if (list.length === 1) {
      nodes.push(list[0])
      links.push(...graph.links.filter((l) => l.b === list[0].id))
      continue
    }
    const id = `more-${slugify(name)}`
    const open = openId === id
    nodes.push({ id, kind: 'more', name, label: open ? `Fold ${cut(name, 18)}` : `${list.length} more`, sub: open ? '' : cut(name), count: list.length, open })
    links.push({ id: `${graph.me}~${id}`, a: graph.me, b: id, date: '' })
    if (open)
      for (const d of list) {
        nodes.push({ ...d, from: id })
        links.push({ id: `${id}~${d.id}`, a: id, b: d.id, date: '' })
        links.push(...graph.links.filter((l) => l.b === d.id && l.a !== graph.me))
      }
  }
  const out = { ...graph, nodes, links }
  out.near = neighbours(out)
  return out
}

// what all of these nodes are linked to
export function shared(graph, ids) {
  const [first, ...rest] = ids.map((x) => new Set((graph.near[x] || []).map((n) => n.id)))
  return first ? [...first].filter((x) => rest.every((r) => r.has(x)) && !ids.includes(x)) : []
}
