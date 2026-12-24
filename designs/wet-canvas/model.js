import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const WALLS = ['story', 'study', 'outside', 'work', 'side', 'skills']
const SCENES = 8 // jobs on the mural; beyond that the earliest share one scene
const ON_WALL = 9 // small works hung as pictures; the rest are listed

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
const LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]*$/u

// How wide a line of the name is, roughly, in ems. Only used until the page can measure it.
const ems = (line) =>
  [...line].reduce((n, ch) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(ch) ? 1.02 : /[ilj.,'’ -]/.test(ch) ? 0.34 : /[mwMW]/.test(ch) ? 0.95 : /\p{Lu}/u.test(ch) ? 0.76 : 0.58), 0)

// The name over two lines, cut where the two halves come out most even.
function setName(text) {
  const words = text.split(/\s+/).filter(Boolean)
  // one long hyphenated word can be cut too
  const parts = words.length > 1 ? words : text.length > 12 ? text.split(/(?<=-)/) : [text]
  const gap = words.length > 1 ? ' ' : ''
  let lines = [parts.join(gap)]
  let best = Infinity
  for (let i = 1; i < parts.length; i++) {
    const cut = [parts.slice(0, i).join(gap), parts.slice(i).join(gap)]
    const w = Math.max(...cut.map(ems))
    if (w < best) {
      best = w
      lines = cut
    }
  }
  const first = [...text].find((ch) => LETTER.test(ch)) || ''
  return { text, lines, gap, ems: Math.max(...lines.map(ems)).toFixed(2), latin: LATIN.test(text), rtl: RTL.test(first) }
}

// The first sentence hangs in the hero; the rest of the summary goes on the wall. A long one is left whole.
function openWith(summary) {
  const [first = '', ...others] = paragraphs(summary)
  const m = first.match(/^(.{24,170}?[.!?。！？؟।]["”’)]?)(?:\s+(?=[^\p{Ll}])|(?<=[。！？])|$)/su)
  if (!m) return first.length <= 170 && first ? { sentence: first, rest: others } : { sentence: '', rest: [first, ...others].filter(Boolean) }
  return { sentence: m[1], rest: [first.slice(m[0].length).trim(), ...others].filter(Boolean) }
}

const years = (list) => {
  const start = list.map((x) => x.startDate).filter(Boolean).sort()[0]
  const end = list.map((x) => x.endDate || x.startDate).filter(Boolean).sort().pop()
  return period(start, end || start)
}
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

// The mural reads forwards in time; résumés list the newest first, so turn them round.
function chaptersOf(work, education) {
  const jobs = [...work].reverse()
  const chapters = []
  if (education.length) {
    const schools = [...education].reverse()
    chapters.push(
      schools.length === 1
        ? { kind: 'study', when: period(schools[0].startDate, schools[0].endDate), title: degree(schools[0]) || schools[0].institution, sub: degree(schools[0]) ? schools[0].institution : '', url: schools[0].url, text: [], points: [] }
        : { kind: 'study', when: years(schools), title: 'Learning', sub: '', text: [], points: [], jobs: schools.map((e) => ({ what: degree(e) || e.institution, where: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate) })) }
    )
  }
  const early = jobs.length > SCENES ? jobs.splice(0, jobs.length - SCENES + 1) : []
  if (early.length) {
    chapters.push({
      kind: 'early',
      when: years(early),
      title: 'Early years',
      sub: '',
      text: [],
      points: [],
      jobs: early.map((w) => ({ what: w.position || w.name, where: w.position ? w.name : '', when: period(w.startDate, w.endDate), text: w.summary, points: w.highlights })),
    })
  }
  for (const w of jobs)
    chapters.push({ kind: 'job', when: period(w.startDate, w.endDate), title: w.position || w.name, sub: w.position ? w.name : '', url: w.url, text: paragraphs(w.summary), points: w.highlights })
  return chapters
}

// Turns a résumé into what hangs on each wall. A part with nothing in it gets no wall.
export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const name = setName(basics.name)
  const { sentence, rest } = openWith(basics.summary)
  const current = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const where = place(basics.location)

  const steps = [
    ['About me', rest],
    ['Why I do this', paragraphs(extras.why)],
    ['How I work', paragraphs(extras.how)],
    ['What I want next', paragraphs(extras.next)],
  ].filter(([, text]) => text.length)

  const works = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
  const chapters = chaptersOf(work, education)
  const has = {
    story: chapters.length > 0,
    study: steps.length > 0,
    outside: Boolean(extras.outside || interests.length),
    work: works.length > 0,
    side: Boolean(extras.sideProject.name),
    skills: skills.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : WALLS

  return {
    name,
    where,
    quiet: { role: [basics.label || current, where].filter(Boolean).join(' · '), sentence },
    walls: [...new Set(wanted)].filter((k) => WALLS.includes(k) && has[k]),
    chapters,
    steps,
    outside: paragraphs(extras.outside),
    interests: interests.map((i) => [i.name, i.keywords.join(', ')]),
    hung: works.slice(0, ON_WALL),
    listed: works.slice(ON_WALL),
    side: extras.sideProject,
    skills,
    links: [
      basics.email && ['Email', basics.email, `mailto:${basics.email}`],
      basics.url && ['Website', plainUrl(basics.url), basics.url],
      ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
    ].filter(Boolean),
  }
}
