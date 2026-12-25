// Turns a résumé into a desk: channels (skills), patches (jobs and projects) and which patch raises which channel.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'side', 'contact']
export const TOP = 12 // lamps in a ring, and so the positions of a knob
export const LOW = 1 // where a patch leaves the skills it did not use
const ACROSS = 8 // channels in a bank
const MOST = 32 // four banks

// ---- does this text name this skill?

const plain = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const LOOSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u // written without spaces
const words = (text) => String(text || '').match(/[\p{L}\p{N}\p{M}]+/gu) || []

// "Drawings", "drawing" and "draw" are one word; so are "waterfront" and "waterfronts"
function stem(word) {
  let w = plain(word)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed|er)$/, '')
  if (cut.length >= 4) w = cut.replace(/([bdgklmnprt])\1$/, '$1')
  return w
}
const keyOf = (text) => words(text).map(stem).join(' ') || plain(text)

const ready = (texts) => {
  const lines = texts.filter(Boolean)
  return { lines, stems: lines.map((t) => words(t).map(stem)), exact: lines.map(words) }
}

// All the words of the skill, side by side. A name of three letters or fewer must match capitals and all ("CAD", "Go"),
// and one with signs in it ("C++", "Node.js") must match sign for sign.
function names(text, term) {
  if (LOOSE.test(term)) return text.lines.some((t) => t.includes(term))
  if (/[+#.]/.test(term)) {
    const safe = plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u')
    return text.lines.some((t) => re.test(plain(t)))
  }
  const own = words(term)
  if (!own.length) return false
  const short = own.length === 1 && own[0].length <= 3
  const want = short ? own : own.map(stem)
  return (short ? text.exact : text.stems).some((line) => line.some((_, i) => want.every((w, j) => line[i + j] === w)))
}
// "Grading and drainage" is named by either half
const halves = (term) => {
  const bits = term.split(/\s+(?:and|&|\/)\s+|\s*[,/]\s*/i).filter(Boolean)
  return bits.length > 1 ? [term, ...bits] : [term]
}

// ---- channels

function channels(skills) {
  const seen = new Set()
  const all = []
  for (const g of skills) {
    // a group with nothing listed in it is itself the skill
    for (const label of g.keywords.length ? g.keywords : [g.name]) {
      const key = keyOf(label)
      if (seen.has(key)) continue
      seen.add(key)
      all.push({ label, group: g.keywords.length ? g.name : '', carries: [label] })
    }
  }
  if (all.length <= MOST) return all
  // too many for four banks: what is left of each group shares one channel at the end
  const rest = (from) => {
    const by = new Map()
    for (const c of all.slice(from)) by.set(c.group, [...(by.get(c.group) || []), c.label])
    return [...by]
  }
  let cut = MOST - 1
  while (cut > 0 && cut + rest(cut).length > MOST) cut--
  if (cut + rest(cut).length > MOST) {
    cut = MOST - 1
    return [...all.slice(0, cut), { label: 'All the rest', group: '', carries: all.slice(cut).map((c) => c.label) }]
  }
  return [...all.slice(0, cut), ...rest(cut).map(([group, carries]) => ({ label: carries.length > 1 ? (group ? `More ${group}` : 'More skills') : carries[0], group: '', carries }))]
}

// Puts channels in rows of eight. A group stays in one row when that does not cost an extra row.
function rows(list) {
  const runs = []
  for (const c of list) {
    const last = runs[runs.length - 1]
    if (last && last[0].group === c.group && c.group) last.push(c)
    else runs.push([c])
  }
  const whole = [[]]
  for (const run of runs) {
    let row = whole[whole.length - 1]
    if (row.length && row.length + run.length > ACROSS) whole.push((row = []))
    for (const c of run) {
      if (row.length === ACROSS) whole.push((row = []))
      row.push(c)
    }
  }
  const tight = Array.from({ length: Math.ceil(list.length / ACROSS) }, (_, i) => list.slice(i * ACROSS, (i + 1) * ACROSS))
  return whole.length <= tight.length ? whole : tight
}

// How large the pen can write: a share of the space that both the longest word and the whole name allow.
// `lines` is how many lines there are to fill.
export function pen(text, lines) {
  const wide = LOOSE.test(text) ? 1 : /[^\u0000-\u024f\u0400-\u04ff\u2000-\u206f]/.test(text) ? 0.58 : 0.41
  const parts = LOOSE.test(text) ? [''] : text.split(/[\s-]+/)
  const longest = Math.max(4, ...parts.map((w) => w.length))
  return Math.min(1 / (longest * wide), (lines * 0.86) / (text.length * wide))
}

// ---- the desk

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

// the first sentence, and what is left after it
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  const lead = cut ? cut[0] : first
  return [lead, [first.slice(lead.length).trim(), ...rest].filter(Boolean)]
}

export const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
export const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const bank = on('skills') ? channels(skills) : []
  const given = settings?.tags && typeof settings.tags === 'object' && !Array.isArray(settings.tags) ? settings.tags : {}
  const byHand = new Map(Object.entries(given).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [keyOf(k), v.map(String)]))

  // an employer's name is not searched: "Something Design Ltd" says nothing about the job
  const raises = (name, texts) => {
    const text = ready(texts)
    return bank.flatMap((c, i) => (c.carries.some((k) => (byHand.get(keyOf(k)) || []).includes(name) || halves(k).some((h) => names(text, h))) ? [i] : []))
  }
  const known = new Set(bank.flatMap((c) => c.carries.flatMap(halves)).map(keyOf))

  const jobs = (on('work') ? work : []).map((w, i) => ({
    id: `job-${i + 1}`,
    side: 'jobs',
    no: String(i + 1),
    title: w.name,
    under: w.position,
    when: period(w.startDate, w.endDate),
    text: [{ lines: paragraphs(w.summary) }],
    points: w.highlights,
    also: [],
    url: w.url,
    on: raises(w.name, [w.position, w.summary, ...w.highlights]),
  }))
  const things = (on('projects') ? projects : []).map((p, i) => ({
    id: `project-${i + 1}`,
    side: 'projects',
    no: String(i + 1),
    title: p.name,
    under: '',
    when: period(p.startDate, p.endDate),
    text: [{ lines: paragraphs(p.description) }],
    points: p.highlights,
    also: p.keywords.filter((k) => !known.has(keyOf(k))),
    url: p.url,
    on: raises(p.name, [p.name, p.description, ...p.highlights, ...p.keywords]),
  }))
  const side = extras.sideProject
  if (on('side') && side.name)
    things.push({
      id: 'side',
      side: 'projects',
      no: String(things.length + 1),
      title: side.name,
      under: 'Side project',
      when: '',
      text: [{ lines: paragraphs(side.description) }],
      points: [],
      also: [],
      url: side.url,
      on: raises(side.name, [side.name, side.description]),
    })

  const [lead, rest] = opening(basics.summary)
  const role = [basics.label, place(basics.location)].filter(Boolean)
  const note = on('about') && rest.length ? [{ lines: rest }] : []
  // what a résumé has no patch for stands at the foot of the sheet
  const notes = on('about')
    ? [
        { label: 'Why', lines: paragraphs(extras.why) },
        { label: 'How', lines: paragraphs(extras.how) },
        { label: 'Next', lines: paragraphs(extras.next) },
        { label: 'Away from the desk', lines: extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((x) => x.name).join(', ')] : [] },
      ].filter((x) => x.lines.length)
    : []
  const works = [...jobs, ...things]
  const tagged = works.some((w) => w.on.length)
  const intro = (note.length || (on('about') && lead && works.length)) && {
    id: 'intro',
    side: jobs.length || !things.length ? 'jobs' : 'projects',
    no: '0',
    title: 'Intro',
    under: role.join(', '),
    when: '',
    text: note,
    points: [],
    also: [],
    url: '',
    on: tagged ? bank.map((_, i) => i) : [],
  }
  const patches = [intro, ...works].filter(Boolean)

  const laid = rows(bank)
  // each lamp of a meter is one job or project; a long working life needs lamps that stand for more
  const tally = bank.map((_, i) => ({ jobs: jobs.filter((w) => w.on.includes(i)).length, projects: things.filter((w) => w.on.includes(i)).length }))
  const highest = Math.max(0, ...tally.map((t) => t.jobs + t.projects))
  const per = Math.max(1, Math.ceil(highest / 12))
  const ladder = Math.max(laid.length === 1 ? 12 : 6, Math.ceil(highest / per) + 1)

  let i = 0
  const strips = laid.flatMap((row, r) =>
    row.map((c, col) => {
      const starts = col === 0 || row[col - 1].group !== c.group
      let span = 1
      while (row[col + span] && row[col + span].group === c.group && c.group) span++
      const n = i++
      return { ...c, i: n, no: n + 1, row: r, col, starts, span: starts ? span : 0, ends: col === row.length - 1, ...tally[n] }
    }),
  )
  const free = bank.length ? ACROSS - laid[laid.length - 1].length : 0

  return {
    name: basics.name,
    role,
    lead: on('about') ? lead : '',
    strips,
    rows: bank.length ? laid.map((r) => r.length) : [],
    across: ACROSS,
    free,
    shared: strips.filter((c) => c.carries.length > 1),
    tagged,
    per,
    ladder,
    patches,
    notes,
    switched: jobs.length > 0 && things.length > 0,
    has: { jobs: jobs.length, projects: things.length },
    schools: (on('education') ? education : []).map((e) => ({
      name: e.institution,
      degree: [e.studyType, e.area].filter(Boolean).join(', '),
      when: period(e.startDate, e.endDate),
      url: e.url,
    })),
    links: on('contact')
      ? [
          basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
          basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
          ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
        ].filter(Boolean)
      : [],
    rtl: RTL.test(basics.name + basics.label + basics.summary.slice(0, 80)),
  }
}

// Where a patch puts every knob: up for the skills it used, low for the rest, nothing at all when no work names a skill
export const setting = (m, patch) => m.strips.map((c) => (!m.tagged || !patch ? 0 : patch.on.includes(c.i) ? TOP : LOW))

// How brightly a line of the sheet is lit by the knobs (0 to 1 each): half from its highest skill, half from all of them together
export const light = (patch, pos) => {
  if (!patch.on.length) return 0.55
  const v = patch.on.map((i) => pos[i])
  return 0.5 * Math.max(...v) + (0.5 * v.reduce((a, b) => a + b, 0)) / v.length
}
