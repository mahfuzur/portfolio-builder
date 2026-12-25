// Turns a résumé into what is written on the board, and into the links between its parts.
// Pure: no window, no random numbers. A link is only made where the résumé's own words or dates support it.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format.js'

export const SECTIONS = ['work', 'projects', 'skills', 'education', 'also', 'contact']
const TITLES = { work: 'Work', projects: 'Projects', skills: 'Skills', education: 'Education', also: 'Also', contact: 'Contact' }
// what the arrow from the name to each cluster says
const VERBS = { work: 'worked at', projects: 'worked on', skills: 'works with', education: 'studied at', also: 'and then there is', contact: 'can be reached at' }

const SKILL_ARROWS = 8 // drawn for skills on the whole board; the notes name every link

/* ---------- is this thing named in that text? ---------- */

const chars = (t) => Array.from(t)
const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}+#]+/gu) || []
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const key = (t) => words(t).map(stem).join(' ')

export function named(text, name) {
  if (!text || !name) return false
  // "R", "CAD": short names count only in capitals and only on their own
  if (/^[\x21-\x7e]{1,3}$/.test(name)) {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return name !== name.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  // scripts written without spaces
  if (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(name)) return chars(name).length > 1 && text.includes(name)
  const k = key(name)
  return Boolean(k) && ` ${key(text)} `.includes(` ${k} `)
}

// a keyword is a label somebody chose, so "Drainage" may stand for "Grading and drainage"
function tagged(tags, skill) {
  const own = [skill, ...skill.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i)].map(key).filter(Boolean)
  return tags.find((t) => own.includes(key(t)))
}

const from = (d) => (d ? (d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d) : '')
const upto = (d) => (d ? (d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d) : '9999')
const RTL = /^[^\p{L}]*[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/u
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const same = (a, b) => a.trim().toLowerCase() === String(b).trim().toLowerCase()

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS

  // the owner's own asides, by the name of the thing they belong to
  const asides = (name) => {
    const table = isObject(settings?.notes) ? settings.notes : {}
    const hit = Object.keys(table).find((k) => same(k, name))
    const list = hit === undefined ? [] : [].concat(table[hit])
    return list.filter((x) => typeof x === 'string' && x.trim()).map((text) => ({ text: text.trim() }))
  }

  /* ---------- the middle ---------- */
  const paras = paragraphs(basics.summary)
  let sentence = ''
  if (paras.length) {
    const first = (paras[0].match(/^[\s\S]*?(?:[.!?؟](?=\s|$)|[。！？])/) || [paras[0]])[0].trim()
    sentence = first
    const rest = paras[0].slice(first.length).trim()
    paras.splice(0, 1, ...(rest ? [rest] : []))
  }
  const me = {
    name: basics.name,
    role: basics.label,
    where: place(basics.location),
    sentence,
    paras,
    notes: [
      ...paragraphs(extras.why).map((text, i) => ({ lead: i ? '' : 'Why', text })),
      ...paragraphs(extras.how).map((text, i) => ({ lead: i ? '' : 'How', text })),
      ...asides(basics.name),
    ],
  }

  /* ---------- cards ---------- */
  // Left to right is oldest to newest. A résumé lists the newest first, so an undated list is simply turned round.
  let past = work.map((w, i) => ({
    id: `job-${i}`,
    name: w.name,
    role: w.position,
    when: period(w.startDate, w.endDate),
    now: Boolean(w.startDate && !w.endDate),
    text: paragraphs(w.summary),
    url: w.url,
    start: w.startDate,
    end: w.endDate,
    all: [w.position, w.summary, ...w.highlights].join('. '),
    notes: w.highlights.map((text) => ({ text })),
  }))
  past.reverse()
  if (past.every((j) => j.start)) past = past.sort((a, b) => from(a.start).localeCompare(from(b.start)))
  const jobs = show.includes('work') ? past : []

  const boxes = !show.includes('projects')
    ? []
    : projects.map((p, i) => ({
        id: `project-${i}`,
        name: p.name,
        when: period(p.startDate, p.endDate),
        text: paragraphs(p.description),
        parts: p.keywords,
        url: p.url,
        start: p.startDate,
        end: p.endDate,
        all: [p.name, p.description, ...p.highlights].join('. '),
        notes: p.highlights.map((text) => ({ text })),
      }))

  const singles = skills.filter((g) => !g.keywords.length).map((g) => g.name)
  const groups = skills.filter((g) => g.keywords.length).map((g) => ({ name: g.name, list: g.keywords }))
  if (singles.length) groups.push({ name: '', list: singles })
  const loops = !show.includes('skills')
    ? []
    : groups.map((g, i) => ({ id: `skill-${i}`, name: g.name, words: g.list.map((text) => ({ text, linked: false })), notes: g.name ? asides(g.name) : [] }))

  const schools = !show.includes('education')
    ? []
    : [...education].reverse().map((e, i) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(', ')
        return { id: `school-${i}`, name: e.institution, role: degree, when: period(e.startDate, e.endDate), now: Boolean(e.startDate && !e.endDate), end: e.endDate, url: e.url, text: [], notes: [] }
      })

  const also = []
  if (show.includes('also')) {
    const side = extras.sideProject
    if (side.name) also.push({ id: 'also-side', name: side.name, role: 'On the side', text: paragraphs(side.description), url: side.url, notes: [] })
    const listed = interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': '))
    if (extras.outside || listed.length)
      also.push({ id: 'also-outside', name: 'Away from work', text: extras.outside ? paragraphs(extras.outside) : [listed.join(', ')], notes: extras.outside ? listed.map((text) => ({ text })) : [] })
    if (extras.next) also.push({ id: 'also-next', name: 'What comes next', text: paragraphs(extras.next), notes: [] })
  }

  const contact = !show.includes('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ]
        .filter((x) => x && (x.text || x.href))
        .map((c, i) => ({ id: `link-${i}`, ...c }))

  /* ---------- links ---------- */
  const links = []
  const link = (a, b, kind, says) => links.push({ a: a.id, b: b.id, kind, says })

  // one job to the next, when both say when they began
  for (let i = 1; i < jobs.length; i++) if (jobs[i].start && jobs[i - 1].start) link(jobs[i - 1], jobs[i], 'then', year(jobs[i].start))

  // the last school and the first job, when one ended before the other began
  const lastSchool = schools.filter((e) => e.end).sort((a, b) => upto(a.end).localeCompare(upto(b.end))).pop()
  if (lastSchool && jobs[0]?.start && year(lastSchool.end) <= year(jobs[0].start)) {
    link(lastSchool, jobs[0], 'school', `first job, ${year(jobs[0].start)}`)
    lastSchool.notes.push({ lead: 'After this', text: `the first job, at ${jobs[0].name}, in ${year(jobs[0].start)}.` })
  }

  // a project and the job it goes with: one names the other, or its dates fall inside exactly one job
  for (const p of boxes) {
    const byJob = jobs.find((j) => named(j.all, p.name))
    const byProject = byJob ? null : jobs.find((j) => chars(j.name).length > 3 && named(p.all, j.name))
    if (byJob || byProject) {
      const j = byJob || byProject
      link(p, j, 'project', 'named in this job')
      p.notes.push({ lead: j.name, text: byJob ? 'names this project in its own story.' : 'is named here.' })
      j.notes.push({ lead: p.name, text: byJob ? 'is on this board too, under Projects.' : 'names this job.' })
      continue
    }
    if (!p.start) continue
    const last = upto(p.end) // still going on: only a job that is still going on can hold it
    const during = jobs.filter((j) => j.start && from(j.start) <= from(p.start) && last <= upto(j.end))
    if (during.length !== 1) continue
    link(p, during[0], 'project', 'in the same years')
    p.notes.push({ lead: during[0].name, text: `was the job in those years, ${during[0].when}.` })
    during[0].notes.push({ lead: p.name, text: `falls in the same years, ${p.when}.` })
  }

  // a skill, and the jobs and projects that name it. The owner may say more under "links".
  const own = isObject(settings?.links) ? settings.links : {}
  let drawn = 0
  for (const l of loops)
    for (const w of l.words) {
      const hit = Object.keys(own).find((k) => same(k, w.text))
      const set = hit !== undefined && Array.isArray(own[hit]) ? own[hit].filter((x) => typeof x === 'string') : null
      const found = []
      for (const j of jobs) if (set ? set.some((n) => same(n, j.name)) : named(j.all, w.text)) found.push([j, set ? 'used here' : 'named here', set ? 'used at' : 'named in the job at'])
      for (const p of boxes) {
        if (set) {
          if (set.some((n) => same(n, p.name))) found.push([p, 'used here', 'used in'])
        } else if (tagged(p.parts, w.text)) found.push([p, 'a keyword here', 'a keyword of'])
        else if (named(p.all, w.text)) found.push([p, 'named here', 'named in'])
      }
      if (!found.length) continue
      w.linked = true
      found.forEach(([to, says], n) => {
        if (n < 2 && drawn < SKILL_ARROWS) {
          drawn++
          link(l, to, 'skill', `${w.text}: ${says}`)
        }
      })
      l.notes.push({ lead: w.text, text: `${found.map(([to, , how]) => `${how} ${to.name}`).join('; ')}.` })
      for (const [to] of found) if (to.id.startsWith('job')) to.skills = [...(to.skills || []), w.text]
    }
  for (const j of jobs) if (j.skills) j.notes.push({ lead: j.skills.length > 1 ? 'Skills named here' : 'Skill named here', text: `${j.skills.join(', ')}.` })

  for (const c of [...jobs, ...boxes, ...schools, ...also]) c.notes.push(...asides(c.name))

  const lists = { work: jobs, projects: boxes, skills: loops, education: schools, also, contact }
  const clusters = SECTIONS.filter((id) => lists[id].length).map((id) => ({ id, title: TITLES[id], verb: VERBS[id], items: lists[id] }))

  const wanted = settings?.direction
  const rtl = wanted === 'rtl' || (wanted !== 'ltr' && RTL.test(basics.name))
  return { me, clusters, links, rtl }
}
