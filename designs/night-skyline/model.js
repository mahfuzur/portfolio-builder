// Turns a résumé into a town: which buildings stand in it, in what order, and what each floor says.
// Every rule here is written out in the README. Nothing is inferred beyond names and dates.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'side', 'skills', 'education', 'contact']
export const FAMILIES = ['warm', 'cool', 'teal']
const TOWER_FLOORS = 12
const LOW_FLOORS = 4 // projects stay lower than the towers

const isMap = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const low = (t) => String(t).toLowerCase().replace(/\s+/g, ' ').trim()
const single = (t) => low(t).replace(/s$/, '')
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// a small repeatable number from a text: the same résumé always builds the same town
export function seed(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// "2021" starts at 2021.0 and ends at 2022.0; "2021-03" starts at 2021.17
const from = (d) => (d ? +d.slice(0, 4) + (d.length > 4 ? (+d.slice(5, 7) - 1) / 12 : 0) : null)
const upTo = (d) => (d ? +d.slice(0, 4) + (d.length > 4 ? +d.slice(5, 7) / 12 : 1) : null)

// "Grading and drainage" is also met as "grading" and as "drainage"
const forms = (skill) => [skill, ...skill.split(/\s+(?:and|&)\s+|\s*\/\s*/i)].filter((t, i, a) => t && a.indexOf(t) === i)

function named(term, text) {
  return forms(term).some((f) => {
    if (!/^[\x20-\u024f]+$/.test(f)) return text.includes(f)
    // names of three letters or fewer must match their capitals
    const short = f.length < 4
    const word = short ? escape(f) : `${escape(f.replace(/s$/i, ''))}s?`
    return new RegExp(`(^|[^\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}+#])`, short ? 'u' : 'iu').test(text)
  })
}

function cut(text, most) {
  if (text.length <= most) return text
  const part = text.slice(0, most)
  const word = part.replace(/\s+\S*$/, '')
  return `${(word.length > most / 2 ? word : part).replace(/[\s,;:.]+$/, '')}…`
}

function firstSentence(basics) {
  const text = paragraphs(basics.summary)[0] || ''
  const first = text.match(/^.+?[.!?。！？؟](?=\s|$)/su)?.[0] || text
  return cut(first, 170)
}

// how wide a text sets, in rough capitals: Chinese, Japanese and Korean signs take more room
export const wide = (text) => [...String(text)].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1.45 : 1), 0)

// a name of more than one word can break once, where the two lines come out most even
function nameLines(name) {
  const words = name.split(/\s+/)
  let best = [name]
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    if (Math.max(...two.map(wide)) < Math.max(...best.map(wide))) best = two
  }
  return best
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
function direction(name, wanted) {
  if (wanted === 'ltr' || wanted === 'rtl') return wanted
  const letter = name.match(/\p{L}/u)?.[0] || ''
  return RTL.test(letter) ? 'rtl' : 'ltr'
}

export const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

export function contacts(basics) {
  return [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
}

// The person's own words, for the house
export function about({ basics, extras, interests }) {
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  return [
    { label: '', text: paragraphs(basics.summary) },
    { label: 'Why I do this', text: paragraphs(extras.why) },
    { label: 'How I work', text: paragraphs(extras.how) },
    { label: 'Outside work', text: paragraphs(outside) },
    { label: 'What I want next', text: paragraphs(extras.next) },
  ].filter((p) => p.text.length)
}

export function model(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const used = isMap(settings?.used) ? settings.used : {}
  const belongs = isMap(settings?.belongs) ? settings.belongs : {}
  const chosen = isMap(settings?.families) ? settings.families : {}

  // Three window colours. The first three skill groups take one each; later groups take turns, unless the setting says.
  const groups = on('skills') ? resume.skills : []
  const familyOf = groups.map((g, i) => (FAMILIES.includes(chosen[g.name]) ? chosen[g.name] : FAMILIES[i % 3]))
  const skills = groups.flatMap((g, i) => (g.keywords.length ? g.keywords : [g.name]).map((name) => ({ name, family: familyOf[i] })))

  // the skills one line names, in the order of the résumé
  const read = (text, extra = []) => skills.filter((k) => extra.includes(low(k.name)) || (text && named(k.name, text)))
  const line = (text, extra, more) => {
    const met = read(text, extra)
    return { text, skills: met, families: FAMILIES.filter((f) => met.some((k) => k.family === f)), ...more }
  }
  // the top floor of a full building lists everything that did not get a floor
  const stack = (texts, most, extra) => {
    const all = texts.filter(Boolean)
    const shown = all.length > most ? all.slice(0, most - 1) : all
    const lines = shown.map((t, i) => line(t, i ? [] : extra))
    if (shown.length < all.length) {
      const rest = all.slice(most - 1)
      lines.push({ ...line(rest.join('\n')), text: `And ${rest.length} more`, rest })
    }
    // no text at all still leaves one storey to light
    return lines.length ? lines : [line('', extra)]
  }
  const said = (title) => (Array.isArray(used[title]) ? used[title].map(low) : [])

  const jobs = (on('experience') ? resume.work : []).map((j, n) => ({
    kind: 'tower',
    n,
    title: j.name,
    when: period(j.startDate, j.endDate),
    going: Boolean(j.startDate && !j.endDate),
    url: j.url,
    a: from(j.startDate),
    b: j.startDate ? (j.endDate ? upTo(j.endDate) : 9999) : null,
    said: [j.position, j.summary, ...j.highlights].join('\n'),
    lines: stack([j.position, j.summary, ...j.highlights], TOWER_FLOORS, said(j.name)),
    hasRole: Boolean(j.position),
  }))

  const works = (on('projects') ? resume.projects : []).map((p, n) => {
    const words = p.keywords.flatMap((w) => skills.filter((k) => forms(k.name).some((f) => single(f) === single(w))).map((k) => low(k.name)))
    return {
      kind: 'project',
      n,
      title: p.name,
      when: period(p.startDate, p.endDate),
      going: Boolean(p.startDate && !p.endDate),
      url: p.url,
      words: p.keywords,
      a: from(p.startDate) ?? from(p.endDate),
      b: upTo(p.endDate) ?? (p.startDate ? from(p.startDate) + 1 : null),
      lines: stack([p.description, ...p.highlights], LOW_FLOORS, [...said(p.name), ...words]),
    }
  })

  // The tower a project stands beside: the setting, then a job whose text names it, then the job that covers at least half of its dates.
  for (const p of works) {
    const set = belongs[p.title] && jobs.find((j) => low(j.title) === low(belongs[p.title]))
    const names = !set && p.title.length > 3 && jobs.find((j) => named(p.title, j.said))
    const share = (j) => (p.a === null || j.a === null ? 0 : (Math.min(p.b, j.b) - Math.max(p.a, j.a)) / (p.b - p.a || 1))
    const during = jobs.reduce((m, j) => (share(j) >= 0.5 && share(j) > (m ? share(m) : 0) ? j : m), null)
    p.job = set || names || during || null
    if (p.job) p.beside = `${set ? 'Belongs to' : names ? 'Named at' : 'Dated in the same years as'} ${p.job.title}`
  }

  const town = []
  const words = on('about') ? about(resume) : []
  // home is always there; with nothing to say it is only a lit window
  town.push({ kind: 'house', title: 'Home', when: '', lines: [line('')], about: words, quiet: !words.length })
  for (const j of jobs) town.push(j, ...works.filter((p) => p.job === j).map((p) => ({ ...p, joined: true })))
  town.push(...works.filter((p) => !p.job))
  if (on('side') && extras.sideProject.name)
    town.push({ kind: 'side', title: extras.sideProject.name, when: '', beside: 'Side project', url: extras.sideProject.url, lines: stack([extras.sideProject.description], LOW_FLOORS, said(extras.sideProject.name)) })
  for (const [n, e] of (on('education') ? resume.education : []).entries())
    town.push({ kind: 'school', n, title: e.institution, when: period(e.startDate, e.endDate), going: false, url: e.url, lines: stack([degree(e)], LOW_FLOORS, said(e.institution)) })
  const links = on('contact') ? contacts(basics) : []
  if (links.length) town.push({ kind: 'light', title: 'Contact', when: '', lines: links.map((l) => ({ ...l, skills: [], families: [] })) })

  const buildings = town.map((b, i) => ({ ...b, id: `b${i}` }))
  // building ids by part and by place in the résumé, for the list
  const ids = { tower: [], project: [], school: [] }
  for (const b of buildings) if (ids[b.kind]) ids[b.kind][b.n] = b.id
  else ids[b.kind] = b.id
  const families = FAMILIES.map((key) => {
    const own = groups.filter((g, i) => familyOf[i] === key)
    const lit = buildings.filter((b) => b.kind !== 'light' && b.lines.some((l) => l.families.includes(key)))
    const met = new Set(lit.flatMap((b) => b.lines.flatMap((l) => l.skills.map((k) => k.name))))
    return {
      key,
      title: own.map((g) => g.name).join(', '),
      groups: own.map((g) => ({ name: g.name, skills: g.keywords.map((name) => ({ name, met: met.has(name) })) })),
      buildings: lit,
    }
  }).filter((f) => f.groups.length)

  const sentence = firstSentence(basics)
  return {
    dir: direction(basics.name, settings?.direction),
    name: nameLines(basics.name),
    role: [basics.label, place(basics.location)].filter(Boolean).join(' · '),
    sentence,
    buildings,
    ids,
    families,
    on,
    contact: ids.light || null,
  }
}
