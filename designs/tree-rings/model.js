// Turns a résumé into years. A year has a ring only because the résumé's own dates reach it, and everything else
// is put on the year it belongs to. Nothing here touches the browser.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const THIN = 6 // the width of a ring for a year with nothing recorded
const WIDE = 28 // no ring is wider
const EACH = 4 // added for each thing recorded
const KNOTS = 3 // knots drawn in one ring; the rest are on its card
const RAYS = 24 // rays drawn; the rest are on the cards

// ---- does an entry's own text name a skill?
const DULL = new Set('a an and the of in on at to for with by from as or work working skill tool general other use using based'.split(' '))
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u
const plainWord = (w) => w.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
function stem(word) {
  let w = plainWord(word)
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 6 && (w.endsWith('er') || w.endsWith('ed'))) return w.slice(0, -2)
  return w
}
const wordsOf = (t) => (String(t).match(/[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}+#.]*/gu) || []).map((w) => w.replace(/\.+$/, ''))

function pieces(e) {
  const texts = [e.title, e.text, ...e.points].flatMap((t) => String(t).split(/(?<=[.!?;])\s+/)).filter(Boolean)
  return {
    tags: new Set(e.keywords.map((k) => k.toLowerCase())),
    texts: [...texts, ...e.keywords].map((t) => ({ t: t.toLowerCase(), stems: new Set(wordsOf(t).map(stem)) })),
  }
}
// All the words of a skill must stand together in one sentence or keyword. "Grading and drainage" is two skills.
function names(skill, { tags, texts }) {
  return skill.split(/\s*(?:,|&|\/|\band\b)\s*/i).some((part) => {
    const p = part.trim().toLowerCase()
    if (!p) return false
    if (tags.has(p)) return true
    if (UNSPACED.test(p)) return texts.some((x) => x.t.includes(p))
    const need = wordsOf(p).map(stem).filter((w) => !DULL.has(w))
    if (!need.length || need.join('').length < 3) return false // a very short name is only trusted as a keyword
    return texts.some((x) => need.every((w) => x.stems.has(w)))
  })
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const isRtl = (t) => (t.match(RTL) || []).length > (t.match(/\p{L}/gu) || []).length / 2

// The first sentence, when it is short enough for a tag.
function opening(text) {
  const first = paragraphs(text)[0] || ''
  const m = first.match(/^[\s\S]{12,}?(?:[.!?؟](?=\s|$)|[。！？])/u)
  const line = (m ? m[0] : first).trim()
  return line.length <= 170 ? line : ''
}

const startOf = (d) => +d.slice(0, 4) + (d.length >= 7 ? (+d.slice(5, 7) - 1) / 12 : 0)
const endOf = (d) => +d.slice(0, 4) + (d.length >= 7 ? +d.slice(5, 7) / 12 : 1)
const join = (list, by) => list.filter(Boolean).join(by)

export function buildModel(resume, settings, now) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = Object.fromEntries(SECTIONS.map((k) => [k, wanted.includes(k)]))

  // ---- every entry in one shape
  const jobs = (on.experience ? resume.work : []).map((w, i) => ({
    kind: 'job', id: `job-${i + 1}`, title: w.position || w.name, sub: w.position ? w.name : '', text: w.summary, points: w.highlights, keywords: [], url: w.url, start: w.startDate, end: w.endDate,
  }))
  const studies = (on.education ? resume.education : []).map((e, i) => {
    const degree = join([e.studyType, e.area], ', ')
    return { kind: 'study', id: `study-${i + 1}`, title: degree || e.institution, sub: degree ? e.institution : '', text: '', points: [], keywords: [], url: e.url, start: e.startDate, end: e.endDate }
  })
  const projects = (on.projects ? resume.projects : []).map((p, i) => ({
    kind: 'project', id: `project-${i + 1}`, title: p.name, sub: '', text: p.description, points: p.highlights, keywords: p.keywords, url: p.url, start: p.startDate, end: p.endDate,
  }))

  // ---- which years each one touches. No dates at all, or a start that has not come yet: no ring to put it in.
  const dated = []
  const loose = { jobs: [], projects: [], studies: [], skills: [] }
  const looseOf = { job: loose.jobs, project: loose.projects, study: loose.studies }
  for (const e of [...jobs, ...studies, ...projects]) {
    const first = +year(e.start || e.end)
    if (!first || first > now) {
      e.when = e.end || e.kind === 'project' ? period(e.start, e.end || e.start) : e.start ? `from ${year(e.start)}` : ''
      looseOf[e.kind].push(e)
      continue
    }
    e.y0 = first
    // a job or a course with a start and no end is still going on. A project like that is only known to have begun.
    e.open = e.end ? +year(e.end) > now : Boolean(e.start) && e.kind !== 'project'
    e.y1 = e.open ? now : Math.max(first, +year(e.end || e.start))
    e.from = e.start ? startOf(e.start) : first
    e.to = e.open ? now + 1 : Math.max(endOf(e.end || e.start), e.from + 1 / 12)
    e.when = !e.start ? `${e.kind === 'job' ? 'until ' : ''}${e.y1}` : e.kind === 'project' && !e.end ? `begun ${first}` : period(e.start, e.end)
    // the one card that gives its whole text; other years only point there
    e.home = e.kind === 'job' ? e.y0 : e.kind === 'study' && e.open ? e.y0 : e.y1
    dated.push(e)
  }

  // ---- the rings: from the first dated year to this one, or to the last dated year when nothing is going on now
  const years = []
  if (dated.length) {
    const a = Math.min(...dated.map((e) => e.y0))
    const b = Math.max(...dated.map((e) => e.y1))
    for (let y = a; y <= b; y++) {
      const here = dated.filter((e) => e.y0 <= y && e.y1 >= y)
      const r = { year: y, i: y - a, both: [], began: [], ended: [], running: [], first: [], last: [] }
      for (const e of here) {
        const starts = e.start && e.y0 === y
        const stops = e.end && !e.open && e.y1 === y
        if (starts && stops) r.both.push(e)
        else if (starts) r.began.push(e)
        else if (stops) r.ended.push(e)
        else r.running.push(e)
      }
      r.amount = here.length + r.began.length + r.ended.length + r.both.length * 2
      r.width = Math.min(WIDE, THIN + EACH * r.amount)
      r.study = here.some((e) => e.kind === 'study')
      years.push(r)
    }
  }
  const at = (y) => years[y - years[0].year]

  // ---- skills: a ray from the first year the résumé names one to the last
  const stated = settings?.skillYears && typeof settings.skillYears === 'object' ? settings.skillYears : {}
  const read = dated.map((e) => ({ e, p: pieces(e) }))
  const seen = new Set()
  const rays = []
  for (const g of on.skills ? resume.skills : [])
    for (const [k, name] of [g.name, ...g.keywords].entries()) {
      if (seen.has(name.toLowerCase())) continue
      seen.add(name.toLowerCase())
      let y0
      let y1
      let open
      const m = String(stated[name] || '').match(/^(\d{4})(?:\s*(-|–)\s*(\d{4})?)?$/)
      if (m && years.length) {
        const ends = m[3] ? +m[3] : m[2] ? Infinity : +m[1]
        y0 = Math.max(years[0].year, +m[1])
        y1 = Math.min(years.at(-1).year, ends)
        open = Boolean(m[2] && !m[3])
        if (y0 > y1) y0 = undefined
      } else {
        const hits = read.filter((x) => names(name, x.p)).map((x) => x.e)
        if (hits.length) {
          y0 = Math.min(...hits.map((e) => e.y0))
          y1 = Math.max(...hits.map((e) => e.y1))
          open = hits.some((e) => e.open)
        }
      }
      if (y0 === undefined) {
        // a heading that only gathers other skills is not a skill of its own
        if (k > 0 || !g.keywords.length) loose.skills.push({ name, group: k > 0 ? g.name : '' })
        continue
      }
      const ray = { name, y0, y1, open, i0: at(y0).i, i1: at(y1).i }
      rays.push(ray)
      at(y0).first.push(name)
      if (!open) at(y1).last.push(name)
    }

  // ---- brackets along the line, oldest first, and the knots
  const spans = dated.filter((e) => e.kind !== 'project').sort((a, b) => a.from - b.from || a.to - b.to)
  const knots = []
  for (const r of years) dated.filter((e) => e.kind === 'project' && e.home === r.year).slice(0, KNOTS).forEach((e) => knots.push({ id: e.id, name: e.title, i: r.i }))

  const about = on.about
    ? {
        label: basics.label,
        where: place(basics.location),
        summary: paragraphs(basics.summary),
        parts: [
          ['Why', paragraphs(extras.why)],
          ['How', paragraphs(extras.how)],
          ['Away from work', [...paragraphs(extras.outside), resume.interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)).join(', ')].filter(Boolean)],
          ['Next', paragraphs(extras.next)],
        ].filter(([, p]) => p.length),
        side: extras.sideProject.name ? extras.sideProject : null,
      }
    : { label: '', where: '', summary: [], parts: [], side: null }
  const contact = on.contact
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const looseCount = loose.jobs.length + loose.projects.length + loose.studies.length + loose.skills.length
  const auto = isRtl(basics.name + basics.label + basics.summary)
  return {
    name: basics.name,
    sentence: on.about ? opening(basics.summary) || basics.label : '',
    label: on.about && opening(basics.summary) ? basics.label : '',
    about,
    hasBark: Boolean(about.where || about.summary.length || about.parts.length || about.side),
    contact,
    years,
    spans,
    knots,
    rays: rays.slice(0, RAYS),
    loose: looseCount ? { ...loose, count: looseCount, title: [...loose.jobs, ...loose.projects, ...loose.studies].some((e) => e.start || e.end) ? 'Not in the rings' : 'Undated' } : null,
    rtl: settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && auto),
  }
}

// "3 jobs, 10 projects and 8 skills"
export function counted(l) {
  const n = (list, word, many = `${word}s`) => (list.length ? `${list.length} ${list.length === 1 ? word : many}` : '')
  const parts = [n(l.jobs, 'job'), n(l.projects, 'project'), n(l.studies, 'course of study', 'courses of study'), n(l.skills, 'skill')].filter(Boolean)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
}
