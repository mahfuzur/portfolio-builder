// Turns a résumé into levels, a table of achievements, an inventory and the plain text.
// A part with nothing in it makes no level.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { JOB_ROOMS } from './rooms'

export const SECTIONS = ['about', 'education', 'experience', 'extras', 'projects', 'skills', 'achievements', 'contact']
const HOLDS = 5 // tokens in a level
const JOBS = 8 // levels made of jobs, the shared one included

const ENDS = /[.!?…:;。！？؟।]["'”’»)\]]*$/
const WIDE = /[\u3040-\u30ff\u3400-\u9fff]$/
export const stop = (t) => (!t || ENDS.test(t) ? t : t + (WIDE.test(t) ? '。' : '.'))

const SHORT = /(?:^|[\s(])(?:\p{Lu}|Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|No|vs|etc|e\.g|i\.e|approx|Inc|Ltd|Co)\.$/u

// Sentences, without tripping over "1.2 km" or "Dr. Someone".
export function sentences(text) {
  const out = []
  for (const p of paragraphs(text)) {
    let from = 0
    const mark = /[.!?…]+["'”’»)]*(\s+)|[。！？]+/g
    for (let m; (m = mark.exec(p)); ) {
      const end = m.index + m[0].length
      const so = p.slice(from, end).trim()
      const next = p.slice(end)
      if (!next || (m[1] && (SHORT.test(so) || /^\p{Ll}/u.test(next)))) continue
      out.push(so)
      from = end
    }
    if (p.slice(from).trim()) out.push(p.slice(from).trim())
  }
  return out.map((t) => t.replace(/\s+/g, ' '))
}

// Joins neighbours until there are at most n, keeping the pieces about as long as each other.
function gather(list, n) {
  const out = [...list]
  while (out.length > n) {
    let at = 0
    for (let i = 1; i < out.length - 1; i++) if (out[i].length + out[i + 1].length < out[at].length + out[at + 1].length) at = i
    out.splice(at, 2, `${out[at]} ${out[at + 1]}`)
  }
  return out
}

// only a job without an end is still going on; anything else shows the one year it gives
export const span = (x) => (x.endDate ? period(x.startDate, x.endDate) : year(x.startDate))
const line = (text, tag = '') => ({ tag, text: stop(text) })
const facts = (...list) => list.filter(Boolean).join(', ')
export const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
const jobLine = (w) => facts(w.position ? `${w.position} at ${w.name}` : w.name, period(w.startDate, w.endDate))

function level(id, kind, title, sub, all, more) {
  const lines = all.filter((l) => l.text)
  return { id, kind, title, sub, lines: lines.slice(0, HOLDS), extra: lines.slice(HOLDS), ...more }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const shows = (k) => asked.includes(k)
  const where = place(basics.location)

  const main = []

  if (shows('about')) {
    const said = gather(sentences(basics.summary), 3).map((t) => line(t))
    if (said.length < 3 && basics.label) said.unshift(line(basics.label))
    if (said.length < 3 && where) said.push(line(where))
    if (said.length) main.push(level('home', 'home', 'Home', facts(basics.label, where), said, { room: 'home' }))
  }

  if (shows('education') && education.length) {
    const e = education[0]
    const only = education.length === 1 && degree(e)
    const all = only
      ? [line(degree(e)), line(facts(e.institution, span(e)))]
      : [...education].reverse().map((e) => line(facts(degree(e), e.institution, span(e))))
    main.push(level('school', 'school', 'School', only ? e.institution : education.length > 1 ? `${education.length} courses` : '', all, { room: 'school', url: only ? e.url : '' }))
  }

  if (shows('experience') && work.length) {
    const shared = work.length > JOBS ? work.slice(JOBS - 1) : []
    const own = shared.length ? work.slice(0, JOBS - 1) : work
    if (shared.length) {
      const old = [...shared].reverse()
      const all = old.map((w) => line(jobLine(w)))
      const early = level('early', 'early', 'Early years', period(old[0].startDate, old[old.length - 1].endDate || old[old.length - 1].startDate), all, { room: 'store' })
      // here every job has a token of its own, up to eight in the room
      early.lines = all.slice(0, 8)
      early.extra = [...all.slice(8), ...old.flatMap((w) => [w.summary, ...w.highlights].filter(Boolean).map((t) => line(t, w.name)))]
      main.push(early)
    }
    ;[...own].reverse().forEach((w, i) => {
      const said = [...gather(sentences(w.summary), w.highlights.length ? 2 : 4), ...w.highlights].map((t) => line(t))
      main.push(
        level(`job-${i}`, 'job', w.position || w.name, facts(w.position && w.name, period(w.startDate, w.endDate)), said.length ? said : [line(jobLine(w))], {
          room: JOB_ROOMS[i] || 'store',
          url: w.url,
        })
      )
    })
  }

  if (shows('extras')) {
    const likes = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')
    const side = extras.sideProject
    const all = [
      line(extras.why, 'Why'),
      line(extras.how, 'How'),
      line(extras.outside || likes, 'Away from work'),
      line(extras.next, 'Next'),
      line(side.name && side.description ? `${stop(side.name)} ${side.description}` : side.name || side.description, 'On the side'),
    ]
    const tags = all.filter((l) => l.text).map((l, i) => (i ? l.tag.toLowerCase() : l.tag))
    if (tags.length) main.push(level('roof', 'roof', 'Rooftop', tags.join(', '), all, { room: 'roof', url: side.url }))
  }
  main.forEach((l, i) => (l.no = String(i + 1)))

  const bonus = !shows('projects')
    ? []
    : projects.map((p, i) => {
        const said = [...gather(sentences(p.description), p.highlights.length > 3 ? 1 : 2), ...p.highlights].map((t) => line(t))
        const when = span(p)
        const l = level(`bonus-${i}`, 'bonus', p.name, when, said.length ? said : [line(facts(p.name, when))], { room: 'yard', seed: p.name, url: p.url })
        l.no = `B${i + 1}`
        l.keywords = p.keywords
        return l
      })

  // the table: only what the résumé itself lists as done, under the years it gives
  const dated = (from, list, when) => list.map((t) => ({ when, text: stop(t), sort: `${from.endDate || (from.startDate ? '9999' : '0')} ${from.startDate}` }))
  const table = !shows('achievements')
    ? []
    : [
        ...(shows('experience') ? work.flatMap((w) => dated(w, w.highlights, period(w.startDate, w.endDate))) : []),
        ...(shows('projects') ? projects.flatMap((p) => dated(p, p.highlights, span(p))) : []),
      ].sort((a, b) => (a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0))

  const items = !shows('skills') ? [] : skills.map((k) => ({ name: k.keywords.length ? k.name : '', items: k.keywords.length ? k.keywords : [k.name] }))

  const links = !shows('contact')
    ? []
    : [
        basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const first = work[0]
  return {
    resume,
    shows,
    name: basics.name,
    label: basics.label,
    where,
    // one sentence for the title screen: from the summary, or whatever else says who this is
    pitch: sentences(basics.summary)[0] || extras.why || (first ? stop(first.position ? `${first.position} at ${first.name}` : first.name) : ''),
    main,
    bonus,
    levels: [...main, ...bonus],
    table,
    items,
    links,
  }
}
