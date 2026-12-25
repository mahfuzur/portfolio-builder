// Turns a résumé into four leaves of numbered items, the plates they are printed on, and what joins them.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'
import { reader } from './match'
import { ORGAN_COUNT } from './drawing/vessels'

export const LEAVES = {
  bone: { name: 'Bone', about: 'education', heading: 'Education', line: 'The frame that everything else hangs on.' },
  muscle: { name: 'Muscle', about: 'skills', heading: 'Skills', line: '' },
  vessel: { name: 'Vessels', about: 'experience', heading: 'Experience', line: 'Main vessels, in order from the heart outward.' },
  nerve: { name: 'Nerves', about: 'contact', heading: 'Contact', line: 'Lines that run out to the margin. Each one ends in a link.' },
}
const FULL = 12 // labels on one plate, six to a side
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const INKS = ['paper', 'ink', 'bone', 'muscle', 'vessel', 'nerve']
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u

// the first sentence, or as much of it as a caption can hold
export function sentence(text, most = 140) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^[\s\S]*?[.!?…](?=\s|$)|^[\s\S]*?[。！？؟।]/)
  const first = m ? m[0] : p
  return first.length <= most ? first : first.slice(0, most).replace(/\s+\S*$/, '') + '…'
}

// a period stays on one line
const period = (a, b) => years(a, b).replace('–', '\u2060–\u2060')

const month = (d, end) => +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) - 1 : end ? 11 : 0)

// The post a project belongs to: one that names it or is named by it, or else the one whose dates hold most of it.
function homeOf(p, work) {
  const says = (a, b) => b.length > 3 && a.toLowerCase().includes(b.toLowerCase())
  const text = [p.description, ...p.highlights].join(' ')
  const named = work.findIndex((w) => says([w.summary, ...w.highlights].join(' '), p.name) || says(text, w.name))
  if (named >= 0) return { job: named, how: 'named' }
  if (!p.startDate) return null
  const [a, b] = [month(p.startDate), p.endDate ? month(p.endDate, true) : month(p.startDate, true)]
  let best = null
  work.forEach((w, i) => {
    if (!w.startDate) return
    const shared = Math.min(b, w.endDate ? month(w.endDate, true) : 1e6) - Math.max(a, month(w.startDate)) + 1
    if (shared > (b - a + 1) * 0.6 && (!best || shared > best.shared)) best = { job: i, how: 'dates', shared }
  })
  return best
}

const chunk = (list, n) => {
  const size = Math.ceil(list.length / Math.ceil(list.length / n))
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const joinUp = (...l) => l.filter(Boolean).join(', ')

  const jobs = work.map((w, i) => ({
    key: `job-${i}`, kind: 'job', name: w.name, sub: joinUp(w.position, period(w.startDate, w.endDate)), role: w.position, when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary), points: w.highlights, url: w.url, start: w.startDate, organs: [], skills: [],
    words: [w.position, w.summary, ...w.highlights],
  }))
  const works = projects.map((p, i) => {
    const home = homeOf(p, work)
    return {
      key: `project-${i}`, kind: 'project', name: p.name, home: home ? jobs[home.job] : null, how: home?.how,
      when: period(p.startDate, p.endDate || p.startDate), text: paragraphs(p.description), points: p.highlights, tags: p.keywords, url: p.url, skills: [],
      words: [p.name, p.description, ...p.highlights, ...p.keywords],
    }
  })
  if (extras.sideProject.name) {
    const x = extras.sideProject
    works.push({ key: 'side', kind: 'side', name: x.name, home: null, when: '', text: paragraphs(x.description), points: [], tags: [], url: x.url, skills: [], words: [] })
  }
  for (const w of works) {
    w.role = w.kind === 'side' ? 'Side project' : 'Project'
    w.sub = joinUp(w.role, w.when)
    if (w.home) w.home.organs.push(w)
  }

  const abilities = skills.flatMap((g, i) =>
    (g.keywords.length ? g.keywords : ['']).map((k, j) => ({
      key: `skill-${i}-${j}`, kind: 'skill', name: k || g.name, sub: k ? g.name : '', group: i, groupName: g.name, usedIn: [], text: [], points: [],
    }))
  )
  for (const x of [...jobs, ...works]) {
    const names = reader(x.words)
    for (const a of abilities) if (names(a.name)) (x.skills.push(a), a.usedIn.push(x))
  }
  // a post also draws on what its projects needed
  for (const j of jobs) j.all = abilities.filter((a) => a.usedIn.some((x) => x === j || x.home === j))

  const schools = education.map((e, i) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    const end = e.endDate || e.startDate
    const next = end && jobs.filter((j) => j.start && j.start.slice(0, 4) >= end.slice(0, 4)).sort((a, b) => a.start.localeCompare(b.start))[0]
    const span = period(e.startDate, e.endDate)
    return { key: `school-${i}`, kind: 'school', name: degree || e.institution, sub: degree ? joinUp(e.institution, span) : span, role: degree ? e.institution : '', when: span, next: next || null, text: [], points: [], url: e.url }
  })

  const lines = [
    basics.email && { name: 'Email', link: basics.email, url: `mailto:${basics.email}` },
    basics.url && { name: 'Website', link: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), link: p.username || plainUrl(p.url), url: p.url })),
  ].filter(Boolean).map((l, i) => ({ ...l, key: `line-${i}`, kind: 'line', text: [], points: [] }))

  // the posts from the heart outward, each followed by its projects; then the projects that belong to none
  const flow = [...jobs.flatMap((j) => [j, ...j.organs]), ...works.filter((w) => !w.home)]
  const items = { bone: schools, muscle: abilities, vessel: flow, nerve: lines }
  for (const l of Object.values(items)) l.forEach((x, i) => (x.n = i + 1))

  // plates of twelve; a group of skills stays on one plate when it can
  const byGroup = () => {
    const pages = []
    for (const g of skills.keys()) {
      const own = abilities.filter((a) => a.group === g)
      const last = pages[pages.length - 1]
      if (last && last.length + own.length <= FULL) last.push(...own)
      else pages.push(...chunk(own, FULL))
    }
    return pages
  }
  const plates = { bone: chunk(schools, FULL), nerve: chunk(lines, FULL), muscle: abilities.length ? byGroup() : [], vessel: [] }
  for (const page of flow.length ? chunk(flow, FULL) : []) {
    const organs = page.filter((x) => x.kind !== 'job')
    if (organs.length <= ORGAN_COUNT) plates.vessel.push(page)
    else plates.vessel.push(page.filter((x) => x.kind === 'job' || organs.indexOf(x) < ORGAN_COUNT - 3), organs.slice(ORGAN_COUNT - 3))
  }

  const asked = Array.isArray(settings?.sections) ? settings.sections : Object.keys(LEAVES)
  const leaves = Object.keys(LEAVES).filter((k) => asked.includes(k) && items[k].length)
  const has = (k) => leaves.includes(k)
  const what = [work.length && 'experience', works.length && 'projects'].filter(Boolean).join(' and ')
  const about = {
    ...LEAVES,
    muscle: { ...LEAVES.muscle, line: `What the work is done with.${skills.length > 1 ? ' Neighbouring muscles belong to one group.' : ''}` },
    vessel: {
      ...LEAVES.vessel, about: what, heading: what.replace(/^./, (c) => c.toUpperCase()),
      line: [work.length > 1 ? LEAVES.vessel.line : work.length && 'The main vessel, straight from the heart.', works.length && 'The organs are projects.'].filter(Boolean).join(' '),
    },
  }

  const style = {}
  for (const k of INKS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const paras = paragraphs(basics.summary)
  const caption = sentence(basics.summary)
  return {
    basics, leaves, about, items, plates, style, caption,
    rtl: RTL.test(basics.name),
    role: [basics.label, place(basics.location)].filter(Boolean),
    // what the caption leaves unsaid
    rest: paras.map((p, i) => (i ? p : p.slice(caption.endsWith('…') && !p.startsWith(caption) ? 0 : caption.length).trim())).filter(Boolean),
    notes: [
      ['Why', extras.why],
      ['How', extras.how],
      ['Outside work', extras.outside || interests.map((i) => i.name).join(', ')],
      ['Next', extras.next],
    ].filter(([, t]) => t).map(([h, t]) => [h, paragraphs(t)]),
    groups: skills.map((g, i) => ({ name: g.name, items: abilities.filter((a) => a.group === i) })),
    // does laying these two together say anything?
    joined: { skills: has('muscle') && has('vessel') && flow.some((x) => (x.all || x.skills).length > 0), next: has('bone') && has('vessel') && schools.some((e) => e.next) },
    opening: leaves.includes(settings?.opening) ? settings.opening : settings?.opening === 'none' ? null : leaves[0] || null,
  }
}
