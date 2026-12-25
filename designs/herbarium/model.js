// Turns a résumé into sheets. Every part of a plant that is drawn later is listed here first, with the
// words it stands for: a leaf, a flower or a root without words cannot be made.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['experience', 'projects', 'skills', 'education', 'contact']
const TABS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const LEAVES = 7 // a plant carries no more; the rest are listed as further notes
const ROOTS = 12 // one for each year, up to this many
const ROWS = 4 // skill groups on one comparison sheet
const HABITATS = 6 // keywords on a label; the others go to further notes
const MAINS = 5 // main roots on one education sheet

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const count = (n, one, many = `${one}s`) => `${WORDS[n] || n} ${n === 1 ? one : many}`
const PLURAL = { leaf: 'leaves', flower: 'flowers', root: 'roots' }
const upper = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const isRtl = (text) => (text.match(RTL) || []).length > (text.match(/\p{L}/gu) || []).length / 2

// Sentences, one leaf each. A full stop ends one only before a capital letter (or a script without
// capitals) and not after a short word, so "1.2 km" and "St. Anne" stay whole.
export function sentences(text) {
  const out = []
  for (const para of String(text || '').split(/\n+/)) {
    let from = 0
    const ends = /([.!?…]+["'”’»)\]]*)\s+|[。！？]+[」』）]*/g
    for (let m = ends.exec(para); m; m = ends.exec(para)) {
      const at = m.index + m[0].length
      const next = para.slice(at, at + 1)
      const word = para.slice(from, m.index).match(/[\p{L}\p{N}]*$/u)[0]
      if (!next || (m[1] && (!/[\p{Lu}\p{Lo}\p{N}"'“‘«(]/u.test(next) || (m[1] === '.' && word.length < 3)))) continue
      out.push(para.slice(from, at))
      from = at
    }
    out.push(para.slice(from))
  }
  return out.map((t) => t.trim()).filter(Boolean)
}

const month = (d) => Number(d.slice(0, 4)) * 12 + (d.length > 4 ? Number(d.slice(5, 7)) - 1 : 0)

// the newest date anywhere in the résumé: "today" for the page made during the build
export const newest = (resume) =>
  [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean).sort().pop() || ''

function roots(x, now) {
  const when = period(x.startDate, x.endDate)
  if (!when) return null
  if (!x.startDate) return { kind: 'root', n: 1, text: when }
  const end = x.endDate || now
  const months = Math.max(0, month(end) - month(x.startDate))
  const years = Math.max(1, Math.round(months / 12))
  const n = Math.min(ROOTS, years)
  const near = months % 12 && years > 1 ? 'about ' : ''
  // a stay that has not ended: its roots are counted by the visitor's own calendar
  const text = !x.endDate ? `${when}. A root for each year${years > ROOTS ? `, up to ${WORDS[ROOTS]}` : ''}.` : years === 1 ? when : `${when}: ${near}${count(years, 'year')}, ${count(n, 'root')}.`
  return { kind: 'root', n, text }
}

function caption(parts) {
  const n = { leaf: 0, flower: 0, root: 0 } // the order they are read in
  for (const p of parts) n[p.kind] += p.kind === 'root' ? p.n || 1 : 1
  return upper(and(Object.keys(n).filter((k) => n[k]).map((k) => count(n[k], k, PLURAL[k]))))
}

// ids and the small typed heads over the notes: "leaf 2", "flower", "roots"
function finish(parts) {
  const total = {}
  const seen = {}
  for (const p of parts) total[p.kind] = (total[p.kind] || 0) + 1
  return parts.map((p) => {
    seen[p.kind] = (seen[p.kind] || 0) + 1
    const nth = total[p.kind] > 1 ? ` ${seen[p.kind]}` : ''
    return { ...p, id: `${p.kind}-${seen[p.kind]}`, head: p.head || `${p.kind === 'root' && p.n > 1 ? 'roots' : p.kind}${nth}` }
  })
}

const has = (text, name) => name.length > 3 && text.toLowerCase().includes(name.toLowerCase())

export function model(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const list = settings?.sections
  const wanted = Array.isArray(list) ? list : SECTIONS
  const on = (id) => wanted.includes(id)
  const by = basics.name
  const words = (w) => [w.summary, ...w.highlights].join('\n')

  const contact = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const slip = on('contact') && contact.length > 0

  const works = on('experience') ? work : []
  const shown = on('projects') ? [...projects, ...(extras.sideProject.name ? [{ ...extras.sideProject, side: true, highlights: [], keywords: [], startDate: '', endDate: '' }] : [])] : []

  const sheets = []
  const add = (section, sheet) => {
    const nth = sheets.filter((x) => x.section === section).length + 1
    sheets.push({ section, nth, further: [], links: [], ...sheet })
  }

  // The first sheet: a sprig.
  {
    const text = paragraphs(basics.summary)
    const first = sentences(text[0])
    const rest = [first.slice(1).join(' '), ...text.slice(1)].filter(Boolean)
    const outside = extras.outside || interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join('. ')
    let parts = [
      extras.why && { head: 'why', text: extras.why },
      extras.how && { head: 'how', text: extras.how },
      outside && { head: 'outside work', text: outside },
      extras.next && !slip && { head: 'next', text: extras.next },
    ].filter(Boolean)
    if (!parts.length) {
      const job = work[0]
      parts = [job ? { head: 'at work', text: [job.position, job.name].filter(Boolean).join(', ') } : { text: basics.label || basics.name }]
    }
    parts = finish(parts.map((p) => ({ kind: 'leaf', ...p })))
    add('about', {
      type: 'sprig',
      title: basics.name,
      fields: [basics.label && ['', basics.label], place(basics.location) && ['Locality', place(basics.location)]].filter(Boolean),
      remark: first[0] || '',
      typed: rest,
      parts,
      caption: rest.length ? '' : caption(parts),
    })
  }

  works.forEach((w, i) => {
    let said = [...sentences(w.summary), ...w.highlights]
    if (!said.length && w.position) said = [w.position]
    if (!said.length) said = [w.name]
    const root = roots(w, now)
    const leaves = said.slice(0, LEAVES)
    const parts = []
    if (root) parts.push(root)
    for (const text of leaves) parts.push({ kind: 'leaf', text })
    // a job flowers where its own words name something that has a sheet in this folder
    shown.forEach((p, n) => {
      if (parts.some((x) => x.kind === 'flower' && x.text === p.name) || parts.filter((x) => x.kind === 'flower').length > 1) return
      const at = leaves.findIndex((t) => has(t, p.name))
      if (at >= 0) parts.push({ kind: 'flower', small: true, at, text: p.name, to: `projects-${n + 1}` })
    })
    const done = finish(parts)
    add('experience', {
      type: 'leafy',
      title: w.position || w.name,
      full: [w.position, w.name].filter(Boolean).join(', '),
      fields: [w.position && ['Locality', w.name], period(w.startDate, w.endDate) && ['Date', period(w.startDate, w.endDate)], ['Coll.', by]].filter(Boolean),
      parts: done,
      caption: caption(done),
      further: said.slice(LEAVES),
      links: w.url ? [{ name: w.name, href: w.url }] : [],
      grow: i,
    })
  })

  shown.forEach((p, i) => {
    const said = [...sentences(p.description), ...p.highlights]
    if (!said.length) said.push(p.name)
    const flower = said.pop() // the last thing said is the outcome
    const root = roots(p, now)
    const parts = [...(root ? [root] : []), ...said.slice(0, LEAVES).map((text) => ({ kind: 'leaf', text })), { kind: 'flower', text: flower }]
    const done = finish(parts)
    const from = work.find((w) => has(words(w), p.name))
    add('projects', {
      type: 'flowering',
      title: p.name,
      fields: [p.side && ['', 'A side project'], from && ['Locality', from.name], p.keywords.length && ['Habitat', p.keywords.slice(0, HABITATS).join(', ')], period(p.startDate, p.endDate) && ['Date', period(p.startDate, p.endDate)], ['Coll.', by]].filter(Boolean),
      parts: done,
      caption: caption(done),
      further: [...said.slice(LEAVES), p.keywords.slice(HABITATS).join(', ')].filter(Boolean),
      links: p.url ? [{ name: p.name, href: p.url }] : [],
      grow: i,
    })
  })

  if (on('skills'))
    for (let i = 0; i < skills.length; i += ROWS) {
      const groups = skills.slice(i, i + ROWS)
      const rows = groups.map((g, r) => ({ name: g.keywords.length ? g.name : '', shape: i + r, words: (g.keywords.length ? g.keywords : [g.name]).slice(0, LEAVES), more: g.keywords.slice(LEAVES) }))
      const parts = finish(rows.flatMap((g, row) => g.words.map((text, col) => ({ kind: 'leaf', text, row, col, plain: true }))))
      add('skills', {
        type: 'leaves',
        title: 'Skills',
        fields: [['', 'Single leaves, for comparison'], ['Coll.', by]],
        rows,
        parts,
        caption: `${caption(parts)}, ${count(rows.length, 'shape')}`,
        further: rows.filter((g) => g.more.length).map((g) => `${g.name}: ${g.more.join(', ')}`),
      })
    }

  if (on('education'))
    for (let i = 0; i < education.length; i += MAINS) {
      const here = education.slice(i, i + MAINS)
      const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
      const parts = finish(
        here.map((e) => {
          const when = period(e.startDate, e.endDate)
          // the marks round the years keep their order inside right-to-left text
          return { kind: 'root', main: true, tag: when, text: [degree(e), e.institution, when && `\u2066${when}\u2069`].filter(Boolean).join('. '), href: e.url, title: degree(e) || e.institution }
        })
      )
      const one = here.length === 1 ? here[0] : null
      const starts = here.map((e) => e.startDate || e.endDate).filter(Boolean).sort()
      const ends = here.map((e) => e.endDate).filter(Boolean).sort()
      const when = one ? period(one.startDate, one.endDate) : starts.length ? period(starts[0], here.some((e) => e.startDate && !e.endDate) ? '' : ends[ends.length - 1]) : ''
      add('education', {
        type: 'rootstock',
        title: (one && (one.area || one.studyType)) || 'Education',
        fields: [one && one.area && one.studyType && ['', one.studyType], one && ['Locality', one.institution], when && ['Date', when], ['Coll.', by]].filter(Boolean),
        parts,
        caption: caption(parts),
        links: here.filter((e) => e.url).map((e) => ({ name: e.institution, href: e.url })),
      })
    }

  if (slip) add('contact', { type: 'reserved', title: extras.next ? 'The next one' : 'Reserved', remark: extras.next, fields: [], parts: [], contact, caption: 'Loans and enquiries' })

  const totals = {}
  for (const x of sheets) totals[x.section] = (totals[x.section] || 0) + 1
  sheets.forEach((x, i) => {
    x.no = i + 1
    x.of = totals[x.section]
    x.key = x.of > 1 || x.section === 'experience' || x.section === 'projects' ? `${x.section}-${x.nth}` : x.section
    x.tab = TABS[x.section]
    x.full = x.full || x.title
    x.seed = `${settings?.seed || ''}/${x.section}/${x.title}/${x.nth}`
  })
  const groups = Object.keys(totals).map((id) => ({ id, name: TABS[id], sheets: sheets.filter((x) => x.section === id) }))
  return { sheets, groups, name: by, rtl: isRtl(`${basics.name} ${basics.label} ${basics.summary}`) }
}
