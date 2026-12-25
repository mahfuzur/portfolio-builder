// Turns a résumé into a pile of tickets. Plain data, no drawing: Ticket.jsx prints it.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'

// Every word this design adds to a page. settings.labels can replace any of them.
export const WORDS = {
  admit: 'Admit one',
  boarding: 'Boarding pass',
  concert: 'Concert ticket',
  skills: 'Skills',
  pass: 'Term pass',
  return: 'Open return',
  bundle: 'Earlier jobs',
  number: 'No.',
  from: 'From',
  to: 'To',
  travelDate: 'Travel date',
  until: 'Until',
  open: 'Open',
  setting: 'Setting',
  with: 'With',
  date: 'Date',
  issuedBy: 'Issued by',
  validFrom: 'Valid from',
  validUntil: 'Valid until',
  validAnyDay: 'Valid any day',
  email: 'Email',
  website: 'Website',
  onward: 'Onward',
  why: 'Why',
  how: 'How',
  outside: 'Outside work',
  next: 'Next',
  inThisPile: 'In this pile',
  work: 'Work',
  projects: 'Projects',
  education: 'Study',
  contact: 'Contact',
  months: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
  tearHere: 'Tear here',
  tear: 'Tear the stub',
  turn: 'Turn over',
  forward: 'Next',
  back: 'Bring back',
  again: 'Start again',
  stubs: 'Stubs you tear off are kept here',
}
export const SECTIONS = ['work', 'projects', 'skills', 'education', 'contact']
export const LIMIT = 30 // tickets in a pile before the oldest jobs are bound together
const STRIP = 12 // roll tickets on one strip

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
export const isRtl = (text) => RTL.test((String(text || '').match(/\p{L}/u) || [''])[0])

export function words(labels) {
  const out = { ...WORDS }
  for (const k of Object.keys(WORDS)) if (typeof labels?.[k] === 'string' && labels[k].trim()) out[k] = labels[k].trim()
  if (out.months.split(/\s+/).length !== 12) out.months = WORDS.months
  return out
}

// "2021-03" -> "Mar 2021"
function when(date, w) {
  const [y, m] = String(date || '').split('-')
  return m ? `${w.months.split(/\s+/)[Number(m) - 1] || ''} ${y}`.trim() : y || ''
}

// The first sentence, and what is left. A text without a short first sentence is not cut.
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^(.{12,170}?[.!?。！？])(?:\s+|$)([\s\S]*)$/u)
  if (m) return [m[1], [m[2], ...rest].filter(Boolean)]
  return first.length <= 170 ? [first, rest] : ['', [first, ...rest]]
}

// Three letters for a stub, taken from a name: "Tidewater Parks Trust" -> "TPT", "Studio 15" -> "S15"
export function shortCode(name) {
  const parts = String(name).toUpperCase().match(/[\p{L}\p{M}]+|\p{N}+/gu) || []
  if (!parts.length) return ''
  const a = parts.map((p) => Array.from(p))
  if (a[0].some((c) => /[\u2e80-\ud7af\uf900-\ufaff]/.test(c))) return a[0].slice(0, 2).join('')
  if (a.length === 1) return a[0].slice(0, 3).join('')
  if (/\d/.test(a[1][0])) return a[0][0] + a[1].slice(0, 2).join('')
  if (a.length === 2) return a[0].slice(0, 2).join('') + a[1][0]
  return a.slice(0, 3).map((p) => p[0]).join('')
}

// What the bars spell. The barcode has only A-Z and 0-9, so other scripts fall back to the years.
const bars = (text, date) => {
  const t = String(text).normalize('NFKD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
  return t || String(date || '').replace(/\D/g, '').slice(0, 7)
}

const plainDegree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

export function pile(resume, settings) {
  const w = words(settings?.labels)
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const wanted = [...new Set(asked)].filter((k) => SECTIONS.includes(k))
  const from = place(basics.location)
  const [sentence, rest] = opening(basics.summary || extras.why || extras.how)
  const spent = basics.summary ? '' : extras.why ? 'why' : 'how' // the text that went on the front

  // ---- one list per section ----

  const boarding = work.map((j, i) => {
    const before = work[i + 1]
    const after = work[i - 1]
    // the first job leaves from the last course finished before it began, when the dates say so
    const done = (e) => year(e.endDate || e.startDate)
    const school = !before && j.startDate ? education.find((e) => done(e) && done(e) <= year(j.startDate)) : null
    return {
      kind: 'boarding',
      section: 'work',
      label: w.boarding,
      head: j.position || j.name,
      by: j.position ? j.name : '',
      origin: before
        ? { head: before.position || before.name, by: before.position ? before.name : '' }
        : school
          ? { head: plainDegree(school) || school.institution, by: plainDegree(school) ? school.institution : '' }
          : null,
      codes: [before ? shortCode(before.name) : school ? shortCode(school.institution) : '', shortCode(j.name)],
      fields: [
        [w.travelDate, when(j.startDate, w)],
        [w.until, j.endDate ? when(j.endDate, w) : j.startDate ? w.open : ''],
      ],
      years: period(j.startDate, j.endDate),
      bars: bars(j.name, j.startDate),
      story: {
        paras: paragraphs(j.summary),
        points: j.highlights,
        // a job with nothing written about it still says where it came from
        labelled: before && !j.summary && !j.highlights.length ? [[w.from, [before.position, before.name].filter(Boolean).join(', ')]] : [],
        links: j.url ? [{ text: plainUrl(j.url), url: j.url }] : [],
        onward: after ? [after.position, after.name].filter(Boolean).join(', ') : '',
      },
    }
  })

  const side = extras.sideProject.name
    ? [{ name: extras.sideProject.name, description: extras.sideProject.description, url: extras.sideProject.url, highlights: [], keywords: [], startDate: '', endDate: '' }]
    : []
  const concert = [...projects, ...side].map((p) => ({
    kind: 'concert',
    section: 'projects',
    label: w.concert,
    head: p.name,
    fields: [
      [w.setting, p.keywords[0] || ''],
      [w.with, p.keywords.slice(1, 4).join(', ')],
    ],
    years: period(p.startDate, p.endDate),
    bars: bars(p.name, p.startDate),
    story: { paras: paragraphs(p.description), points: p.highlights, links: p.url ? [{ text: plainUrl(p.url), url: p.url }] : [] },
  }))

  const all = skills.flatMap((g, i) => (g.keywords.length ? g.keywords : [g.name]).map((name) => ({ name, group: g.name === name ? '' : g.name, i })))
  const strips = []
  const each = Math.ceil(all.length / Math.max(1, Math.ceil(all.length / STRIP)))
  for (let i = 0; i < all.length; i += each) strips.push(all.slice(i, i + each))
  const strip = strips.map((rolls, n) => {
    const groups = []
    for (const r of rolls) {
      const g = groups.find((x) => x.i === r.i)
      if (g) g.names.push(r.name)
      else groups.push({ i: r.i, name: r.group, names: [r.name] })
    }
    return {
      kind: 'skills',
      section: 'skills',
      label: w.skills,
      head: strips.length > 1 ? `${w.skills} ${n + 1}/${strips.length}` : w.skills,
      rolls,
      count: rolls.length,
      bars: bars(rolls[0].name),
      story: { groups },
    }
  })

  const pass = education.map((e) => {
    const degree = plainDegree(e)
    // the first job begun once the course was over
    const end = e.endDate || e.startDate
    const led = end && [...work].reverse().find((j) => j.startDate && year(j.startDate) >= year(end))
    return {
      kind: 'pass',
      section: 'education',
      label: w.pass,
      head: degree || e.institution,
      by: degree ? e.institution : '',
      fields: [
        [w.validFrom, when(e.startDate, w)],
        [w.validUntil, when(e.endDate, w) || (e.startDate ? w.open : '')],
      ],
      years: period(e.startDate, e.endDate),
      codes: ['', shortCode(e.institution)],
      bars: bars(e.institution, e.startDate),
      story: {
        paras: [],
        points: [],
        links: e.url ? [{ text: plainUrl(e.url), url: e.url }] : [],
        onward: led ? [led.position, led.name].filter(Boolean).join(', ') : '',
      },
    }
  })

  const links = [
    basics.email && { name: w.email, text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { name: w.website, text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network, text: p.username || plainUrl(p.url), url: p.url })),
  ].filter(Boolean)
  const open = links.length
    ? [{ kind: 'return', section: 'contact', label: w.return, head: w.return, from, links, bars: bars(basics.name), story: { paras: [], points: [], links: [], labelled: extras.next ? [[w.next, extras.next]] : [] } }]
    : []

  // ---- the pile, top ticket first ----

  const parts = { work: boarding, projects: concert, skills: strip, education: pass, contact: open }
  let body = wanted.flatMap((k) => parts[k])

  // too many to thumb through: the oldest jobs go into one bundle under a rubber band
  const most = Number.isInteger(settings?.bundleOver) && settings.bundleOver > 1 ? settings.bundleOver : LIMIT
  const over = body.length + 1 - most
  if (over > 0 && wanted.includes('work') && boarding.length > 2) {
    const keep = Math.max(1, boarding.length - over - 1)
    const old = boarding.slice(keep)
    const jobs = work.slice(keep)
    const starts = jobs.map((j) => j.startDate).filter(Boolean).sort()
    const ends = jobs.map((j) => j.endDate).filter(Boolean).sort()
    body = body.filter((t) => !old.includes(t))
    body.splice(body.indexOf(boarding[keep - 1]) + 1, 0, {
      kind: 'bundle',
      section: 'work',
      label: w.bundle,
      head: `${old.length} ${w.bundle.toLowerCase()}`,
      count: old.length,
      jobs: old.map((t) => ({ head: t.head, by: t.by, years: t.years })),
      years: period(starts[0], ends[ends.length - 1]),
      bars: bars(jobs[0].name, starts[0]),
      story: { paras: [], points: [], links: [], jobs: old.map((t) => ({ head: t.head, by: t.by, years: t.years, text: t.story.paras[0] || '' })) },
    })
  }

  const outside = extras.outside || interests.map((x) => x.name).join(', ')
  const labelled = [
    extras.why && spent !== 'why' && [w.why, extras.why],
    extras.how && spent !== 'how' && [w.how, extras.how],
    outside && [w.outside, outside],
    extras.next && !(open.length && wanted.includes('contact')) && [w.next, extras.next],
  ].filter(Boolean)
  const names = { work: w.work, projects: w.projects, skills: w.skills, education: w.education, contact: w.contact }
  const admit = {
    kind: 'admit',
    section: 'about',
    label: w.admit,
    head: basics.name,
    role: basics.label,
    from,
    sentence,
    bars: bars(basics.name),
    story: {
      paras: rest,
      points: [],
      links: [],
      labelled,
      index: wanted.map((k) => ({ name: names[k], to: body.findIndex((t) => t.section === k) + 1 })).filter((x) => x.to > 0),
    },
  }

  const seen = {}
  const tickets = [admit, ...body].map((t, i) => {
    seen[t.kind] = (seen[t.kind] ?? -1) + 1
    return { ...t, id: `${t.kind}-${seen[t.kind] + 1}`, nth: seen[t.kind], no: String(i + 1).padStart(2, '0') }
  })
  return { tickets, w }
}

// ---- how a ticket lies ----

// Everything about a ticket's place is worked out from its number, so the page is the same in every browser.
const spin = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
export function lie(i) {
  const round = i * 2.4 // the golden angle: each edge sticks out somewhere new
  const reach = i === 0 ? 0 : 20 + spin(i) * 22
  const side = i % 2 ? 1 : -1
  return {
    '--ua': `${i === 0 ? -1.6 : (side * (2 + spin(i + 40) * 5)).toFixed(2)}deg`,
    '--udx': (Math.cos(round) * reach).toFixed(1),
    '--udy': (Math.sin(round) * reach).toFixed(1),
    '--sa': `${(-side * (1 + spin(i + 80) * 4)).toFixed(2)}deg`,
    '--sdx': ((spin(i + 120) - 0.5) * 34).toFixed(1),
    '--sdy': ((spin(i + 160) - 0.5) * 44).toFixed(1),
  }
}

// ---- how large a headline is set ----

// Letter widths of Big Shoulders Black, in ems. Capitals only: every headline is set in capitals.
const WIDE = { A: 0.478, B: 0.472, C: 0.49, D: 0.495, E: 0.408, F: 0.406, G: 0.493, H: 0.485, I: 0.23, J: 0.453, K: 0.496, L: 0.402, M: 0.745, N: 0.543, O: 0.496, P: 0.47, Q: 0.496, R: 0.477, S: 0.474, T: 0.428, U: 0.487, V: 0.494, W: 0.8, X: 0.471, Y: 0.465, Z: 0.418, ' ': 0.22, '.': 0.25, ',': 0.251, "'": 0.203, '’': 0.203, '/': 0.28, 1: 0.274 }
const ems = (text) =>
  Array.from(text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase()).reduce((n, c) => n + (WIDE[c] ?? (/[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c) ? 1 : /[\u0590-\u0fff]/.test(c) ? 0.8 : /[\u0250-\uffff]/.test(c) ? 0.62 : 0.51)), 0)

const lines = (parts, size, width) => {
  let n = 1
  let at = 0
  for (const p of parts) {
    if (p * size > width) return 99
    const more = at ? at + 0.22 * size + p * size : p * size
    if (more > width) {
      n++
      at = p * size
    } else at = more
  }
  return n
}

// The largest size, at most `max`, at which a text fits `width` by `height`. It may shrink to 60% to stay on one
// line; past that it takes a second line, and a third or more only when two would be smaller still.
export function fit(text, max, width, height) {
  width *= 0.98
  const parts = (String(text).match(/[^\s-]+-?|-/g) || []).map(ems)
  const best = (n) => {
    for (let s = Math.min(max, height / (n * 0.94)); s > 12; s -= 1) if (lines(parts, s, width) <= n) return Math.floor(s)
    return 12
  }
  const sizes = [1, 2, 3, 4].map(best)
  return sizes.find((s) => s >= max * 0.6) ?? Math.max(...sizes)
}

// The size at which a text fits on one line.
export const oneLine = (text, max, width) => Math.floor(Math.min(max, width / ems(text)))
