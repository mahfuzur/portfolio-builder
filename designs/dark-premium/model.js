// Turns a résumé into scenes and cases. Pure functions: no browser APIs, no clock, no chance,
// so the page built on the server and the one drawn in the browser are always the same.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['experience', 'projects', 'skills', 'education', 'contact']
const KIND = { job: 'Experience', project: 'Project' }

/* ---------- small text helpers ---------- */

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
export const isRtl = (t) => (t.match(RTL) || []).length * 2 > (t.match(LETTER) || []).length
// the serif only has Latin letters; anything else is set in the sans
export const isLatin = (t) => !/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u22ff]/.test(t)

const SENTENCE = /[^.!?。！？؟]+(?:[.!?。！？؟]+(?=\s|$|[^\s\w])|[.!?](?=\S)|$)/g
export function firstSentence(text) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim()
  const parts = flat.match(/^.+?[.!?؟](?=\s+\S)|^.+?[。！？]/)
  return (parts ? parts[0] : flat).trim()
}
export const sentences = (text) => (String(text || '').match(SENTENCE) || []).map((t) => t.trim()).filter(Boolean)

// first letter or digit of a title, whole accents included
export const initial = (t) => (t.match(/[\p{L}\p{N}]\p{M}*/u) || ['•'])[0].toLocaleUpperCase('en')

/* ---------- dates as numbers ---------- */

const num = (d) => (d ? Number(d.slice(0, 4)) + (d.length > 4 ? (Number(d.slice(5, 7)) - 1) / 12 : 0) : null)
const exact = (d) => d.length > 4
function span(x) {
  const a = num(x.startDate)
  if (a === null) return null
  if (!x.endDate) return { a, b: null, exact: exact(x.startDate) }
  let b = num(x.endDate)
  if (!exact(x.endDate) && b <= a) b = Math.floor(a) + 1
  return { a, b: Math.max(b, a + 1 / 12), exact: exact(x.startDate) && exact(x.endDate) }
}

/* ---------- what a line of text says that can be drawn ---------- */

const DOWN = 'cut|cuts|cutting|reduced|reduces|reducing|lowered|fell|dropped|shrank|shrunk'
const UP = 'raised|grew|grown|growing|increased|increases|increasing|rose|gained'
const ALL_AT_ONCE = { halved: -0.5, doubled: 1, tripled: 2 }
// the verb, a few words of the same clause, then "by" and the amount
const MOVE = new RegExp(
  `\\b(?:(${DOWN})|(${UP}))\\b((?:\\s+(?!by\\b)[\\p{L}\\p{N}'’-]+){0,6})\\s+by\\s+(?:(?:about|almost|nearly|over|roughly)\\s+)?` +
    `((\\d+(?:\\.\\d+)?)\\s?(?:%|per ?cent\\b)|(?:(a|one|two|three)[ -])?(half|third|quarter|fifth|tenth)s?\\b)(?!\\s+of\\b)`,
  'iu'
)
const RESULT = /\b(won|awarded|prize|cut|reduced|lowered|halved|saved|raised|grew|increased|doubled|tripled)\b|\d\s?%/i
const PART = { half: 1 / 2, third: 1 / 3, quarter: 1 / 4, fifth: 1 / 5, tenth: 1 / 10 }
const WORDS = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 }

// "Cut summer watering by a third" -> { by: -1/3, said: "a third" }.
// Anything less plain than that is left alone: a wrong curve would be an invented result.
function change(line) {
  const whole = line.match(/\b(halved|doubled|tripled)\b/gi) || []
  const m = line.match(MOVE)
  if (whole.length === 1 && !m) return { by: ALL_AT_ONCE[whole[0].toLowerCase()], said: whole[0].toLowerCase(), line }
  if (!m || whole.length) return null
  const [, down, , between, said, percent, times, part] = m
  if (new RegExp(`\\b(?:and|while|but|then|as|when|${DOWN}|${UP})\\b`, 'i').test(between)) return null
  const by = percent ? Number(percent) / 100 : PART[part.toLowerCase()] * ({ two: 2, three: 3 }[(times || '').toLowerCase()] || 1)
  if (!by || by > 3 || (down && by >= 1)) return null
  return { by: down ? -by : by, said, line }
}

// "Nine asphalt schoolyards" -> 9. Years, versions, measures and part-numbers are not counts.
function count(line) {
  const re = /(?<![\p{L}\p{N}.,-])(\d{1,3}|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)\s+(?=\p{L}{3,})(\p{L}+)/giu
  for (const m of line.matchAll(re)) {
    const n = WORDS[m[1].toLowerCase()] || Number(m[1])
    const before = line.slice(0, m.index).trim().split(/\s+/).pop() || ''
    if (n < 3 || n > 120) continue
    if (/^(number|no\.?|phase|version|stage|part|chapter|studio|level|page|grade|by|under|over|about|than|minus)$/i.test(before)) continue
    if (/^(year|month|week|day|hour|minute|second|km|cm|mm|metre|meter|mile|kilo|degree|percent|per|times|and|of|in|to|or|at|by|for|january|february|march|april|may|june|july|august|september|october|november|december)/i.test(m[2])) continue
    return { n, line }
  }
  return null
}

/* ---------- drawings: only what the case itself holds ---------- */

// Every kind of line diagram this case has the data for, best first.
function drawings(c) {
  const lines = [c.text, ...c.points].filter(Boolean)
  const out = []
  const ch = lines.flatMap(sentences).map(change).find(Boolean)
  if (ch) out.push({ type: 'change', ...ch, caption: ch.line })
  const n = lines.flatMap(sentences).map(count).find(Boolean)
  if (n) out.push({ type: 'count', n: n.n, caption: n.line })
  if (c.keywords.length > 1) out.push({ type: 'fields', of: c.keywords.slice(0, 4), caption: 'Where its fields meet' })
  if (c.points.length)
    out.push({
      type: 'stages',
      n: Math.min(c.points.length, 5),
      from: (c.startDate || '').slice(0, 4),
      to: c.endDate ? c.endDate.slice(0, 4) : c.startDate ? 'now' : '',
      caption: `1. ${c.points[0]}`,
    })
  out.push({ type: 'letter', letter: initial(c.title), caption: '' })
  return out
}

function timeline(c, jobs) {
  const { a, b } = c.span
  const months = b === null ? 0 : Math.round((b - a) * 12)
  const unit = b === null || months <= 72 ? 1 : months <= 200 ? 3 : 12
  let caption = b === null ? `Since ${Math.floor(a)}, and still open` : 'In the line of years'
  if (b !== null && c.span.exact) caption = `One line for each ${{ 1: 'month', 3: 'quarter', 12: 'year' }[unit]}`
  return {
    type: 'arc',
    a,
    b,
    unit: unit / 12,
    others: jobs.filter((j) => j !== c && j.span).map((j) => j.span),
    caption,
  }
}

/* ---------- skills: which cases mention one ---------- */

const PLAIN = new Set(['and', 'the', 'with', 'for', 'design', 'skills', 'work', 'working', 'management', 'development'])
const stem = (w) => {
  const x = w.replace(/(?:ing|ed|es|s)$/, '')
  return x.length >= 3 ? x : w
}
const words = (t) => t.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || []

function mention(skill, c) {
  const whole = skill.toLowerCase()
  if (c.keywords.some((k) => k.toLowerCase() === whole)) return firstSentence(c.text) || c.keywords.join(', ')
  // "Grading and drainage" is two things; either one counts. Within one thing every word has to be there.
  const parts = whole
    .split(/\s*(?:\band\b|&|\/|,)\s*/)
    .map((p) => words(p).filter((w) => w.length > 2 && !PLAIN.has(w)).map(stem))
    .filter((p) => p.length)
  const hit = (t) => {
    const have = new Set(words(t).map(stem))
    return parts.some((p) => p.every((w) => have.has(w)))
  }
  const line = [...sentences(c.text), ...c.points].find(hit)
  if (line) return line
  if (c.keywords.some(hit)) return firstSentence(c.text) || c.keywords.join(', ')
  return ''
}

/* ---------- the whole page ---------- */

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const sections = [...new Set(wanted)]
  const contacts = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}`, main: true },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const hasContact = sections.includes('contact') && contacts.length > 0

  /* cases */
  const jobs = !sections.includes('experience')
    ? []
    : work.map((w, i) => ({
        id: `job-${i + 1}`,
        kind: 'job',
        title: w.name,
        line: w.position,
        text: w.summary,
        points: w.highlights,
        keywords: [],
        url: w.url,
        startDate: w.startDate,
        endDate: w.endDate,
        when: period(w.startDate, w.endDate),
        span: span(w),
      }))
  const works = !sections.includes('projects')
    ? []
    : projects.map((p, i) => ({
        id: `project-${i + 1}`,
        kind: 'project',
        title: p.name,
        line: firstSentence(p.description),
        text: p.description,
        points: p.highlights,
        keywords: p.keywords,
        url: p.url,
        startDate: p.startDate,
        endDate: p.endDate,
        when: period(p.startDate, p.endDate),
        span: span(p),
      }))
  const all = [...jobs, ...works]

  // drawings: a dated job is always the timeline; projects take turns so two neighbours differ
  for (const j of jobs) j.drawing = j.span ? timeline(j, jobs) : drawings(j)[0]
  let last = ''
  for (const p of works) {
    const can = drawings(p)
    p.drawing = can.find((d) => d.type !== last && d.type !== 'letter') || can[0]
    last = p.drawing.type
  }

  // a drawing taken from the line under the title does not say that line twice
  for (const c of all) {
    const d = c.drawing
    if (d.caption && d.caption === c.line) d.caption = d.type === 'count' ? `One ring for each of the ${d.n}` : d.type === 'change' ? (d.by < 0 ? 'The fall, to scale' : 'The rise, to scale') : ''
  }

  // what a case opens to. A block with nothing in it is not made.
  for (const c of all) {
    const blocks = []
    if (c.kind === 'job') {
      if (c.text) blocks.push({ label: 'Duties', lead: c.text })
      if (c.points.length) blocks.push({ label: 'Outcomes', points: c.points })
      const during = c.span ? works.filter((p) => p.span && Math.min(p.span.b ?? 9999, c.span.b ?? 9999) - Math.max(p.span.a, c.span.a) > 0.2) : []
      if (during.length) blocks.push({ label: 'Projects in these years', cases: during.slice(0, 5).map((p) => ({ id: p.id, title: p.title, when: p.when })) })
      if (c.url) blocks.push({ label: 'On record', links: [{ text: plainUrl(c.url), href: c.url }] })
    } else {
      const results = c.points.filter((p) => RESULT.test(p))
      const steps = c.points.filter((p) => !RESULT.test(p))
      const facts = [c.when && ['Years', c.when], c.keywords.length > 0 && ['Fields', c.keywords.join(', ')]].filter(Boolean)
      const links = c.url ? [{ text: plainUrl(c.url), href: c.url }] : []
      if (c.text) blocks.push({ label: 'The task', lead: c.text })
      if (steps.length) blocks.push({ label: 'The approach', points: steps })
      if (results.length) blocks.push({ label: 'The result', points: results, facts, links })
      else if (facts.length || links.length) blocks.push({ label: 'On record', facts, links })
    }
    c.kindLabel = KIND[c.kind]
    c.blocks = blocks
    // a project's line is the start of its task, which the first block gives in full
    c.sub = c.kind === 'job' ? c.line : ''
  }

  /* which cases get a scene */
  const limit = Number.isInteger(settings?.scenes) && settings.scenes >= 0 && settings.scenes <= 20 ? settings.scenes : 6
  const names = Array.isArray(settings?.featured) ? settings.featured.filter((n) => typeof n === 'string').map((n) => n.trim().toLowerCase()) : []
  // a single case is already the object on the plinth, so it gets no second scene
  const solo = all.length === 1 ? all[0] : null
  const picked = new Set(solo ? [solo] : [])
  for (const n of names) {
    const c = all.find((x) => x.title.toLowerCase() === n && !picked.has(x))
    if (c && picked.size < limit) picked.add(c)
  }
  // then the newest of each kind in turn
  for (let i = 0; i < Math.max(jobs.length, works.length); i++)
    for (const c of [works[i], jobs[i]]) if (c && picked.size < limit) picked.add(c)
  const rest = all.filter((c) => !picked.has(c))

  /* scenes, in the order the settings give */
  const scenes = []
  let indexed = false
  sections.forEach((k, at) => {
    if (k === 'experience' && !solo) jobs.filter((c) => picked.has(c)).forEach((c) => scenes.push({ type: 'case', id: c.id, c, kind: KIND.job, when: c.when }))
    if (k === 'projects' && !solo) works.filter((c) => picked.has(c)).forEach((c) => scenes.push({ type: 'case', id: c.id, c, kind: KIND.project, when: c.when }))
    const more = sections.slice(at + 1).some((x) => x === 'experience' || x === 'projects')
    if (!more && !indexed && rest.length) {
      indexed = true
      scenes.push({ type: 'index', id: 'index', kind: 'Index', rows: rest, when: `${rest.length} more` })
    }
    if (k === 'skills' && skills.length) {
      const groups = skills.map((g, gi) => ({
        name: g.keywords.length ? g.name : '',
        cells: (g.keywords.length ? g.keywords : [g.name]).map((name, i) => {
          const used = all.map((c) => ({ c, line: mention(name, c) })).filter((x) => x.line)
          return {
            id: `skill-${gi + 1}-${i + 1}`,
            kind: 'skill',
            kindLabel: 'Skill',
            title: name,
            sub: g.keywords.length ? g.name : '',
            when: '',
            used: used.length,
            blocks: used.slice(0, 6).map(({ c, line }) => ({ label: c.kindLabel, quote: line, cases: [{ id: c.id, title: c.title, when: c.when }] })),
          }
        }),
      }))
      const total = groups.reduce((n, g) => n + g.cells.length, 0)
      scenes.push({ type: 'skills', id: 'skills', kind: 'Skills', groups, when: total > 1 ? `${total} in all` : '' })
    }
    if (k === 'education' && education.length)
      scenes.push({
        type: 'education',
        id: 'education',
        kind: 'Education',
        when: '',
        rows: education.map((e, i) => ({
          id: `study-${i + 1}`,
          title: e.institution,
          when: period(e.startDate, e.endDate),
          subject: e.area || e.studyType,
          type: e.area ? e.studyType : '',
          url: e.url,
          link: plainUrl(e.url),
        })),
      })
    if (k === 'contact' && hasContact)
      scenes.push({ type: 'contact', id: 'contact', kind: 'Contact', when: '', main: contacts[0], links: contacts.slice(1), next: extras.next })
  })
  scenes.forEach((x, i) => (x.no = String(i + 2).padStart(2, '0')))
  const numberOf = new Map(scenes.flatMap((x) => (x.type === 'case' ? [[x.id, x.no]] : x.type === 'index' ? x.rows.map((c) => [c.id, x.no]) : [])))
  for (const c of all) c.no = numberOf.get(c.id) || '01'
  for (const x of scenes) if (x.type === 'skills') x.groups.forEach((g) => g.cells.forEach((c) => (c.no = x.no)))

  /* the opening: one sentence, a profile behind it, the latest work on a plinth */
  const where = place(basics.location)
  const outside = paragraphs(extras.outside)
  const side = extras.sideProject
  const what = [...paragraphs(basics.summary), ...paragraphs(extras.why)]
  const how = [...paragraphs(extras.how), ...(hasContact ? [] : paragraphs(extras.next))]
  const blocks = []
  if (what.length) blocks.push({ label: 'The work', lead: what[0], paras: what.slice(1) })
  if (how.length) blocks.push({ label: 'The method', paras: how })
  if (outside.length || interests.length || side.name)
    blocks.push({
      label: 'Outside work',
      paras: outside.length ? outside : interests.length ? [interests.map((x) => x.name).join(', ')] : [],
      side: side.name ? side : null,
    })
  const profile = { id: 'profile', no: '01', kind: 'profile', kindLabel: 'About', when: '', title: 'Profile', sub: [basics.label, where].filter(Boolean).join(' · '), blocks }

  return {
    name: basics.name,
    label: basics.label,
    where,
    sentence: firstSentence(basics.summary),
    rtl: isRtl(`${basics.name} ${basics.summary}`),
    profile: blocks.length ? profile : null,
    latest: works[0] || jobs[0] || null,
    solo: Boolean(solo),
    scenes,
    hasContact,
  }
}
