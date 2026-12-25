// Turns a résumé into models made of balls and sticks. Pure: no window, nothing random.
//
// A ball is a skill that a job's own text, or a project done in that job, puts into words.
// A stick is a project that named both of its balls. Nothing is joined on a guess.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { cut, find, halves, isRtl, key, same, sentences } from './words'
import { arrange } from './shape'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const MOST = 14 // balls in one model
export const LABEL = 18 // characters on a ball before its name is shortened
const RING = 6 // a project joins its skills in a ring of at most this many

export const COLORS = {
  bench: '#f2f0ea',
  ink: '#20242b',
  first: '#e4572e',
  second: '#2e86ab',
  third: '#f3c13a',
  stick: '#8d939c',
}
const HEX = /^#[0-9a-f]{6}$/i

const from = (d) => (d ? (d + '-01-01').slice(0, 10) : '')
const upto = (d) => (!d ? '9999-12-31' : d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d)
const month = (d) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1
const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const texts = (v) => (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim())

// `today` is "2030-01-31"; without it a current job is counted up to the newest date in the résumé.
export function build(resume, settings, today) {
  const set = object(settings)
  const show = Array.isArray(set.sections) ? SECTIONS.filter((x) => set.sections.includes(x)) : SECTIONS
  const on = (x) => show.includes(x)
  const { basics, extras, interests } = resume
  const work = on('experience') ? resume.work : []
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(object(set.colors)[k]) ? set.colors[k] : v]))

  /* ---------------------------------------------------------------- skills */

  const skills = []
  const add = (name, group, extra) => {
    const old = skills.find((k) => same(k.name, name))
    if (old) return old
    const k = { id: `s${skills.length}`, name, label: cut(name, LABEL), group, extra: Boolean(extra), parts: halves(name), words: [name], uses: [] }
    skills.push(k)
    return k
  }
  const listed = on('skills') ? resume.skills : []
  for (const g of listed) for (const name of g.keywords.length ? g.keywords : [g.name]) add(name, g.keywords.length ? g.name : 'Skills')
  // other words this résumé uses for a skill, given by its owner
  for (const [name, list] of Object.entries(object(set.words))) {
    const k = skills.find((x) => same(x.name, name))
    if (k) k.other = texts(list)
  }

  const plans = (on('projects') ? resume.projects : []).map((p) => ({ ...p, side: false }))
  const own = extras.sideProject
  if (on('projects') && own.name) plans.push({ name: own.name, description: own.description, url: own.url, highlights: [], keywords: [], startDate: '', endDate: '', side: true })
  // a project keyword that is no skill in the résumé is still something the project called for
  const byTag = (t) => skills.find((k) => same(k.name, t)) || skills.find((k) => k.parts.length > 1 && k.parts.includes(key(t)))
  for (const p of plans) for (const t of p.keywords) if (!byTag(t)) add(t, 'Project keywords', true)

  /* The reason a skill belongs to a piece of text: the line, and where in it the words stand. */
  const reason = (k, lines, tags = []) => {
    const tag = tags.find((t) => byTag(t) === k)
    if (tag) return { text: tag, tag: true }
    for (const text of lines) {
      const at = find(text, k.name) || (k.other || []).map((w) => find(text, w, true)).find(Boolean)
      if (at) return { text, at }
    }
    return null
  }

  /* -------------------------------------------------------------- projects */

  const jobLines = (w) => [...sentences(w.summary), ...w.highlights]
  const planLines = (p) => [p.name, ...sentences(p.description), ...p.highlights]
  const belongs = object(set.belongs)
  // the owner's word, then a name written in either text, then the only job its dates fall in
  const home = (p) => {
    if (p.side) return { job: -1 }
    const told = Object.keys(belongs).find((n) => same(n, p.name))
    if (told !== undefined) return { job: work.findIndex((w) => typeof belongs[told] === 'string' && same(w.name, belongs[told])), how: 'told' }
    const named = work.findIndex((w) => jobLines(w).some((t) => find(t, p.name)) || planLines(p).some((t) => find(t, w.name)))
    if (named >= 0) return { job: named, how: 'named' }
    if (p.startDate) {
      const last = p.endDate || (work.some((w) => w.startDate && !w.endDate) ? '' : p.startDate)
      const during = work.map((w, i) => [w, i]).filter(([w]) => w.startDate && upto(p.startDate) >= from(w.startDate) && from(p.startDate) <= upto(w.endDate) && (last ? from(last) <= upto(w.endDate) : !w.endDate))
      if (during.length === 1) return { job: during[0][1], how: 'years' }
    }
    return { job: -1 }
  }
  const projects = plans.map((p, i) => {
    const { job, how = '' } = home(p)
    const reasons = {}
    for (const k of skills) {
      const r = reason(k, planLines(p), p.keywords)
      if (r) reasons[k.id] = { ...r, source: p.name, project: `p${i}` }
    }
    return { id: `p${i}`, name: p.name, text: p.description, points: p.highlights, url: p.url, when: period(p.startDate, p.endDate), side: p.side, job, how, reasons, needs: skills.filter((k) => reasons[k.id]), model: '' }
  })

  /* ----------------------------------------------------------------- sizes */

  const newest = [...work, ...resume.projects, ...resume.education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean).map(from).sort().pop()
  const end = today || newest || '2000-01-01'
  const spanOf = (list) => {
    const m = new Set()
    for (const w of list) if (w.startDate) for (let k = month(from(w.startDate)); k < month(w.endDate ? upto(w.endDate) : end) + 1; k++) m.add(k)
    return m.size
  }

  /* ---------------------------------------------------------------- models */

  const models = []
  const finish = (m) => {
    m.balls.forEach((b, i) => (b.id = `${m.id}-b${i}`))
    m.sticks.forEach((s, i) => (s.id = `${m.id}-t${i}`))
    models.push(m)
    return m
  }

  // Joins the balls of one model: a ring for each project, then plain sticks for whatever still lies apart.
  const join = (balls, held) => {
    const sticks = []
    const stick = (a, b) => sticks.find((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a))
    const tie = (a, b) => stick(a, b) || (sticks.push({ a: Math.min(a, b), b: Math.max(a, b), projects: [], plain: false }), sticks[sticks.length - 1])
    const degree = (i) => sticks.filter((s) => s.a === i || s.b === i).length
    for (const p of held) {
      const left = p.needs.map((k) => balls.findIndex((b) => b.skill === k.id)).filter((i) => i >= 0)
      if (left.length < 2) continue
      // follow sticks that are already there, so projects with the same pair share it
      const path = [left.shift()]
      while (left.length) {
        const next = left.findIndex((i) => stick(path[path.length - 1], i))
        path.push(left.splice(Math.max(0, next), 1)[0])
      }
      const ring = path.slice(0, RING)
      ring.slice(1).forEach((b, i) => tie(ring[i], b))
      if (ring.length > 2) tie(ring[ring.length - 1], ring[0])
      path.slice(RING).forEach((b, i) => tie(ring[(i * 2 + 1) % RING], b))
    }
    // a stick carries every project that needed both of its balls
    for (const s of sticks) s.projects = held.filter((p) => [s.a, s.b].every((i) => p.needs.some((k) => k.id === balls[i].skill))).map((p) => p.id)
    const reach = (i) => {
      const far = new Map([[i, 0]])
      for (const [n, d] of far) for (const s of sticks) for (const [x, y] of [[s.a, s.b], [s.b, s.a]]) if (x === n && !far.has(y)) far.set(y, d + 1)
      return far
    }
    const parts = []
    balls.forEach((_, i) => parts.some((c) => c.includes(i)) || parts.push([...reach(i).keys()]))
    parts.sort((a, b) => b.length - a.length)
    const main = parts.shift() || []
    for (const part of parts) {
      const far = reach(main[0])
      const cost = (i) => (degree(i) > 2 ? 100 : 0) + (far.get(i) || 0)
      const at = main.reduce((x, i) => (cost(i) < cost(x) ? i : x), main[0])
      const to = part.reduce((x, i) => (degree(i) < degree(x) ? i : x), part[0])
      sticks.push({ a: Math.min(at, to), b: Math.max(at, to), projects: [], plain: true })
      main.push(...part)
    }
    return sticks
  }

  const skillBall = (k, reasons) => ({ kind: 'skill', skill: k.id, name: k.name, label: k.label, reasons })
  // the most used first, then in the résumé's order; what does not fit is named in the panel
  const gather = (needed, held) => {
    const weight = (k) => held.filter((p) => p.needs.includes(k)).length
    const ranked = [...needed].sort((a, b) => weight(b) - weight(a))
    const kept = needed.filter((k) => ranked.indexOf(k) < MOST)
    return [kept, needed.filter((k) => !kept.includes(k))]
  }

  work.forEach((w, i) => {
    const held = projects.filter((p) => p.job === i)
    const lines = jobLines(w)
    const why = new Map()
    for (const k of skills) {
      const r = reason(k, lines)
      const all = [...(r ? [{ ...r, source: w.name }] : []), ...held.map((p) => p.reasons[k.id]).filter(Boolean)]
      if (all.length) why.set(k, all)
    }
    const [kept, more] = gather([...why.keys()], held)
    const balls = kept.map((k) => skillBall(k, why.get(k)))
    if (balls.length < 2) balls.unshift({ kind: 'role', name: w.position || w.name, label: cut(w.position || w.name, LABEL), reasons: [] })
    const id = `job-${i}`
    held.forEach((p) => (p.model = id))
    for (const k of why.keys()) k.uses.push(id)
    finish({ id, kind: 'job', name: w.name, role: w.position, when: period(w.startDate, w.endDate), current: Boolean(w.startDate && !w.endDate), url: w.url, text: w.summary, points: w.highlights, balls, sticks: join(balls, held), more: more.map((k) => k.id), projects: held.map((p) => p.id), work: w })
  })

  const outside = projects.filter((p) => p.job < 0)
  const shared = skills.filter((k) => outside.some((p) => p.needs.includes(k)))
  if (outside.some((p) => p.needs.length > 1)) {
    const [kept, more] = gather(shared, outside)
    const balls = kept.map((k) => skillBall(k, outside.map((p) => p.reasons[k.id]).filter(Boolean)))
    outside.forEach((p) => p.needs.length && (p.model = 'projects'))
    for (const k of shared) k.uses.push('projects')
    finish({ id: 'projects', kind: 'projects', name: work.length ? 'Other projects' : 'Projects', role: work.length ? 'Outside any one job' : '', when: '', text: '', points: [], balls, sticks: join(balls, outside), more: more.map((k) => k.id), projects: outside.filter((p) => p.model).map((p) => p.id) })
  }
  // no job and no project says anything about skills: they are joined as one list
  if (!models.length && skills.length > 1) {
    const [kept, more] = gather(skills, [])
    const balls = kept.map((k) => skillBall(k, []))
    for (const k of skills) k.uses.push('skills')
    finish({ id: 'skills', kind: 'skills', name: 'Skills', role: '', when: '', text: '', points: [], balls, sticks: join(balls, []), more: more.map((k) => k.id), projects: [] })
  }
  const study = on('education') ? resume.education : []
  if (study.length) {
    const course = (e) => [e.studyType, e.area].filter(Boolean).join(', ') || e.institution
    const courses = study.map((e, i) => ({ id: `e${i}`, name: course(e), school: course(e) === e.institution ? '' : e.institution, when: period(e.startDate, e.endDate), url: e.url }))
    const balls = courses.slice(0, MOST).map((c, i) => ({ kind: 'course', course: i, name: c.name, label: cut(study[i].area || c.name, LABEL), reasons: [] }))
    if (courses.length === 1 && courses[0].school) balls.push({ kind: 'course', course: 0, name: courses[0].school, label: cut(courses[0].school, LABEL), reasons: [] })
    const span = [...new Set(study.flatMap((e) => [e.startDate, e.endDate]).filter(Boolean).map((d) => d.slice(0, 4)))].sort()
    finish({ id: 'school', kind: 'school', name: 'Education', role: '', when: span.length > 1 ? `${span[0]}–${span[span.length - 1]}` : span[0] || '', text: '', points: [], balls, sticks: join(balls, []), more: [], projects: [], courses })
  }

  /* -------------------------------------------------------------- families */

  const groups = [...new Set(skills.filter((k) => !k.extra).map((k) => k.group))]
  const extras4 = skills.some((k) => k.extra)
  const lone = groups.length === 4 && !extras4
  const names = [...groups.slice(0, 3)]
  if (lone) names.push(groups[3])
  else if (groups.length > 3) names.push('Everything else')
  else if (extras4) names[3] = 'Project keywords'
  const TINTS = ['first', 'second', 'third', 'ink']
  for (const k of skills) {
    const g = groups.indexOf(k.group)
    k.family = k.extra ? 3 : lone ? g : Math.min(g, 3)
    k.tint = TINTS[k.family]
    k.months = spanOf(k.uses.map((id) => models.find((m) => m.id === id)?.work).filter(Boolean))
  }
  const families = TINTS.map((tint, i) => ({ id: i, tint, name: names[i], skills: skills.filter((k) => k.family === i).map((k) => k.id) })).filter((f) => f.name && f.skills.length)

  const longest = Math.max(1, ...skills.map((k) => k.months))
  const dated = skills.some((k) => k.months)
  for (const m of models) {
    for (const b of m.balls) {
      const k = b.skill && skills.find((x) => x.id === b.skill)
      b.tint = k ? k.tint : 'stick'
      b.r = !k ? (m.balls.length === 1 ? 0.85 : 0.6) : dated ? Math.round((0.46 + 0.32 * Math.sqrt(k.months / longest)) * 100) / 100 : 0.6
    }
    Object.assign(m, arrange(m.id + m.name, m.balls, m.sticks))
    delete m.work
  }

  /* ----------------------------------------------------------------- about */

  const text = paragraphs(basics.summary)
  const first = sentences(text[0] || '')[0] || ''
  const links = !on('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
  const about = on('about')
    ? {
        text,
        notes: [
          ['Why', extras.why],
          ['How', extras.how],
          ['Outside work', extras.outside || interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')).join(' · ')],
          ['Next', extras.next],
        ].filter((x) => x[1]),
      }
    : { text: [], notes: [] }

  const jobs = models.filter((m) => m.kind === 'job')
  const shelf = [...models.filter((m) => m.kind === 'school'), ...models.filter((m) => m.kind !== 'school')]
  const front = jobs[0] || models[0] || null
  const loose = { skills: skills.filter((k) => !k.uses.length).map((k) => k.id), projects: projects.filter((p) => !heldBy(models, p.id)).map((p) => p.id) }
  const dir = set.direction === 'rtl' || set.direction === 'ltr' ? set.direction : isRtl(`${basics.name} ${basics.summary}`) ? 'rtl' : 'ltr'
  const bare = projects.map(({ reasons, needs, ...p }) => ({ ...p, needs: needs.map((k) => k.id), reasons }))

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    line: first ? cut(first, 130) : cut(basics.label, 130),
    about,
    links,
    skills: Object.fromEntries(skills.map((k) => [k.id, k])),
    projects: Object.fromEntries(bare.map((p) => [p.id, p])),
    models,
    shelf: shelf.map((m) => m.id),
    front: front && front.id,
    families,
    grey: models.some((m) => m.balls.some((b) => b.tint === 'stick')),
    loose,
    dated,
    dir,
    colors,
    spin: set.spin !== false,
  }
}

// the model in which a project is a stick, if there is one
export const heldBy = (models, id) => models.find((m) => m.sticks.some((s) => s.projects.includes(id)))
