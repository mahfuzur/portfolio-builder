// Turns a résumé into genes made of pairs. Pure: no window, nothing random.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['work', 'projects', 'education', 'skills', 'more', 'contact']
export const SHOWN = 8 // rungs a gene shows before "read the full sequence"

/* ------------------------------------------------------------------ words */

const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}+#]+/gu) || []
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
export const key = (t) => words(t).map(stem).join(' ')
const same = (a, b) => key(a) !== '' && key(a) === key(b)
// "Grading and drainage" answers to itself and to each half
const halves = (t) => t.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).map(key).filter(Boolean)
const spaceless = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u

// Is this name written out in the text? Names of three letters or fewer ("Go", "R") must match their capitals.
function mentions(text, name) {
  if (!text || !name) return false
  if (/^[\x21-\x7e]{1,3}$/.test(name)) {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return name !== name.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  if (spaceless.test(name)) return Array.from(name).length > 1 && text.includes(name)
  const k = key(name)
  return k !== '' && ` ${key(text)} `.includes(` ${k} `)
}

// a short way to name a piece of work the second time it is written
function short(text) {
  const c = Array.from(text)
  if (c.length <= 44) return text
  return c.slice(0, 43).join('').replace(/\s+\S*$/, '').replace(/[\s,;:.·-]+$/, '') + '…'
}

/* ------------------------------------------------------------------ dates */

const from = (d) => (d ? (d + '-01-01').slice(0, 10) : '')
const upto = (d) => (!d ? '9999' : d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d)

/* ------------------------------------------------------------------ genes */

const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const texts = (v) => (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim())

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const on = (x) => show.includes(x)

  // Every skill once, in the résumé's own order. A group with no keywords is itself a skill.
  const strand = []
  const addSkill = (name, group) => {
    if (!strand.some((k) => same(k.name, name) || k.name === name)) strand.push({ id: strand.length, name, group, parts: halves(name) })
  }
  for (const g of skills) for (const name of g.keywords.length ? g.keywords : [g.name]) addSkill(name, g.keywords.length ? g.name : '')
  if (settings?.keywords === 'show') for (const p of projects) for (const name of p.keywords) addSkill(name, 'From the projects')

  // The owner's corrections: the start of a line of work, or a name, and the skills that go with it.
  const fixes = Object.entries(object(settings?.pairs)).map(([line, list]) => ({
    line: key(line),
    skills: texts(list).map((n) => strand.find((k) => same(k.name, n))).filter(Boolean),
  }))
  const fixed = (name) => fixes.find((f) => f.line && f.line === key(name))
  const fixedLine = (text) => fixes.find((f) => f.line && ` ${key(text)} `.startsWith(` ${f.line} `))
  const found = (text) => strand.filter((k) => mentions(text, k.name))
  const tagged = (tags) => strand.filter((k) => tags.some((t) => same(t, k.name) || (k.parts.length > 1 && k.parts.includes(key(t)))))

  // One piece of work can have used several skills: it gets a rung for each, and names itself in short after the first.
  const rungs = (item, list) =>
    (list.length ? list : [null]).map((skill, i) => ({ skill, again: i > 0, name: item.title || short(item.text), ...item }))

  // Lines of work, each with the skills found for it. Skills that belong to the whole project
  // fill the lines that name none of their own, and what is left over goes on the first line.
  const lines = (items, whole, fix) => {
    const own = items.map((it) => {
      const f = fixedLine(it.text)
      return f ? { set: true, list: f.skills } : { set: false, list: fix ? [] : found(it.text) }
    })
    const left = whole.filter((k) => !own.some((o) => o.list.includes(k)))
    for (const o of own) if (!o.set && !o.list.length && left.length) o.list = [left.shift()]
    if (left.length) own[0].list = [...own[0].list, ...left]
    return items.flatMap((it, i) => rungs(it, own[i].list))
  }

  const projectRungs = (p, note) => {
    const fix = fixed(p.name)
    const items = [
      { title: p.name, text: p.description, url: p.url, when: [note, period(p.startDate, p.endDate)].filter(Boolean).join(', '), tags: p.keywords, lead: true },
      ...p.highlights.map((text) => ({ title: p.name, text })),
    ]
    return lines(items, fix ? fix.skills : tagged(p.keywords), fix)
  }

  const jobs = on('work') ? work : []
  const belongs = object(settings?.genes)
  // Which job a project belongs to: the setting, then a name written in either text, then the only job its dates fall in.
  const home = (p) => {
    const line = Object.keys(belongs).find((n) => same(n, p.name) || n === p.name)
    if (line !== undefined) return { job: jobs.find((j) => typeof belongs[line] === 'string' && same(j.name, belongs[line])), note: 'Project' }
    const named = jobs.find((j) => mentions([j.summary, ...j.highlights].join('. '), p.name) || mentions([p.description, ...p.highlights].join('. '), j.name))
    if (named) return { job: named, note: 'Project' }
    if (p.startDate) {
      const a = from(p.startDate)
      const b = upto(p.endDate)
      const during = jobs.filter((j) => j.startDate && from(j.startDate) <= a && upto(j.endDate) >= b)
      if (during.length === 1) return { job: during[0], note: 'Project in the same years' }
    }
    return { note: 'Project' }
  }
  const placed = (on('projects') ? projects : []).map((p) => ({ p, ...home(p) }))

  const genes = jobs.map((w) => {
    const theirs = placed.filter((x) => x.job === w)
    const items = w.highlights.map((text) => ({ text }))
    const bare = !items.length && !theirs.length
    // with no results given, the job's own sentence is the work; failing that, the position is
    if (bare) items.push({ text: w.summary || w.position || w.name })
    const fix = fixed(w.name)
    return {
      name: w.name,
      url: w.url,
      role: bare && !w.summary ? '' : w.position,
      when: period(w.startDate, w.endDate),
      text: bare ? '' : w.summary,
      last: upto(w.endDate),
      dated: Boolean(w.startDate || w.endDate),
      rungs: [...(items.length ? lines(items, fix ? fix.skills : [], fix) : []), ...theirs.flatMap((x) => projectRungs(x.p, x.note))],
    }
  })

  // projects of no single job make a gene of their own, placed by its newest date
  const loose = placed.filter((x) => !x.job)
  const side = on('projects') && extras.sideProject.name ? extras.sideProject : null
  if (loose.length || side) {
    const gene = {
      name: loose.length ? 'Projects' : 'Side project',
      role: jobs.length ? 'Outside any one job' : '',
      when: '',
      text: '',
      rungs: [
        ...loose.flatMap((x) => projectRungs(x.p, '')),
        ...(side ? projectRungs({ name: side.name, description: side.description, url: side.url, highlights: [], keywords: [] }, loose.length ? 'Side project' : '') : []),
      ],
    }
    const ends = loose.filter((x) => x.p.startDate || x.p.endDate).map((x) => upto(x.p.endDate))
    const newest = ends.sort().pop()
    const at = newest ? genes.findIndex((g) => g.dated && g.last < newest) : -1
    genes.splice(at < 0 ? genes.length : at, 0, gene)
  }

  // the oldest gene: each qualification beside whatever the résumé dates next
  if (on('education') && education.length) {
    const steps = jobs.filter((w) => w.startDate).map((w) => ({ name: [w.position, w.name].filter(Boolean).join(', '), at: w.startDate, when: year(w.startDate) }))
    genes.push({
      name: 'Education',
      role: education.length > 1 ? 'Each course, and what came next' : 'And what came next',
      when: '',
      text: '',
      study: true,
      rungs: education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(/\p{sc=Latn}/u.test(e.area) ? ' in ' : ', ')
        const end = e.endDate || ''
        const next = end && steps.filter((x) => x.at.slice(0, 4) >= end.slice(0, 4)).sort((a, b) => a.at.localeCompare(b.at))[0]
        return {
          study: { name: degree || e.institution, at: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url },
          skill: null,
          title: next ? next.name : '',
          when: next ? next.when : '',
          text: '',
        }
      }),
    })
  }

  const taken = new Set()
  let n = 0
  genes.forEach((g, i) => {
    let id = `gene-${slugify(g.name) || i + 1}`
    while (taken.has(id)) id += `-${i + 1}`
    taken.add(id)
    g.id = id
    g.rungs.forEach((r) => (r.id = n++))
  })

  // where each skill turns up
  for (const k of strand) {
    k.genes = genes.filter((g) => g.rungs.some((r) => r.skill === k))
    k.count = genes.reduce((t, g) => t + g.rungs.filter((r) => r.skill === k).length, 0)
  }
  const groups = []
  if (on('skills'))
    for (const k of strand) {
      const g = groups.find((x) => x.name === k.group) || (groups.push({ name: k.group, skills: [] }), groups[groups.length - 1])
      g.skills.push(k)
    }

  /* the open ends: the person at the top; at the foot what has no partner, and the links */
  const paras = paragraphs(basics.summary)
  const first = paras[0] || ''
  const cut = first.match(/^.*?(?:[.!?](?=\s)|[。！？])/su)
  const lead = cut ? cut[0].trim() : first
  const about = [cut ? first.slice(cut[0].length).trim() : '', ...paras.slice(1)].filter(Boolean)

  const more = on('more')
    ? [
        ['Why I do this', extras.why],
        ['How I work', extras.how],
        ['Away from work', extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')],
        ['What I want next', extras.next],
      ].filter(([, t]) => t)
    : []

  const links = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  // which way the page reads: the script most of the name and summary is written in
  const sample = `${basics.name} ${basics.label} ${basics.summary}`
  const count = (re) => (sample.match(re) || []).length
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && count(/[\p{sc=Arab}\p{sc=Hebr}\p{sc=Syrc}\p{sc=Thaa}]/gu) > count(/\p{sc=Latn}/gu))

  return { name: basics.name, meta: [basics.label, place(basics.location)].filter(Boolean), lead, about, genes, strand, groups, more, links, rtl }
}

// "2 pairs, in Fernbank Studio and Tidewater Parks Trust"
export function whereText(skill) {
  if (!skill.count) return 'No work on this page names it'
  const names = skill.genes.map((g) => g.name)
  const list =
    names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
  return `${skill.count} ${skill.count === 1 ? 'pair' : 'pairs'}, in ${list}`
}
