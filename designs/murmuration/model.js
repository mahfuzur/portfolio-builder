// Turns a résumé into formations and the ways between them.
//
// The spine is time: the jobs newest first, the earlier years, education, contact. The water always
// moves along it. The trees leave it: into what was made at a job, then the skills, then life outside
// work. A stop on the trail is { id, at }: which formation, and how far along the spine the visitor is.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'
import { spellName, spellRole } from './spell'

const SECTIONS = ['experience', 'projects', 'skills', 'education', 'outside', 'contact']
const JOBS = 8 // formations before "earlier years"
const CHAIN = 6 // projects in a row before the rest are listed together
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const STRONG = /\p{L}/u

const dots = (...parts) => parts.filter(Boolean).join('\u00a0· ')
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

// months since year 0; a bare year runs from its January to its December
function month(date, end) {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}
const span = (x) => [month(x.startDate || x.endDate, false), month(x.endDate || x.startDate, true)]

// Which job a project belongs to: the one named in settings.madeAt, or the one whose dates it shares most.
function owner(project, work, madeAt) {
  const named = work.findIndex((w) => madeAt[project.name] && w.name === madeAt[project.name])
  if (named >= 0) return named
  const [a, b] = span(project)
  if (a === null) return -1
  let best = -1
  let most = 0
  work.forEach((w, i) => {
    if (!w.startDate) return
    const shared = Math.min(b, w.endDate ? month(w.endDate, true) : Infinity) - Math.max(a, month(w.startDate, false)) + 1
    if (shared > most) {
      most = shared
      best = i
    }
  })
  return best
}

// "First sentence." and what follows it
function firstSentence(text) {
  const [head = '', ...rest] = paragraphs(text)
  const m = head.match(/^.+?[.!?。！？؟](?=\s|$)/su)
  const first = m ? m[0] : head
  return [first, [head.slice(first.length).trim(), ...rest].filter(Boolean)]
}

export function build(resume, settings) {
  const { basics, extras, interests } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS)
  const madeAt = settings?.madeAt && typeof settings.madeAt === 'object' ? settings.madeAt : {}
  const work = on.has('experience') ? resume.work : []
  const projects = on.has('projects') ? resume.projects : []
  const skills = on.has('skills') ? resume.skills : []
  const education = on.has('education') ? resume.education : []
  const rtl = RTL.test([...basics.name].find((c) => STRONG.test(c)) || '')
  // "2016–now" keeps its order inside right-to-left text
  const period = (a, b) => (rtl && years(a, b) ? `\u2066${years(a, b)}\u2069` : years(a, b))
  const nodes = {}
  const add = (n) => ((nodes[n.id] = { main: [], side: [], hint: n.title, ...n }), n.id)

  /* ---------- the person ---------- */
  const where = place(basics.location)
  const [sentence, rest] = firstSentence(basics.summary)
  const quiet = sentence && sentence.length <= 115
  const word = spellName(basics.name)
  // when the birds say the whole name, the small line under it carries the title as well
  const tag = quiet && word.whole && basics.label.length <= 60 ? basics.label : ''
  add({
    id: 'about',
    word: word.lines,
    whole: word.whole,
    title: basics.name,
    tag,
    line: quiet ? sentence : basics.label || where,
    main: [
      (quiet || !basics.label) && { lead: dots(quiet && !tag && basics.label, (quiet || basics.label) && where) },
      !quiet && basics.label && where && { lead: where },
      ...(quiet ? rest : paragraphs(basics.summary)).map((text) => ({ text })),
    ],
    side: paragraphs(extras.why).map((text, i) => ({ head: i ? '' : 'Why I do this', text })),
  })

  /* ---------- the jobs, newest first ---------- */
  const cut = work.length > JOBS + 1 ? JOBS : work.length
  const jobs = work.slice(0, cut).map((w, i) =>
    add({
      id: `job-${i}`,
      word: (w.position ? spellRole(w.position, w.name) : spellName(w.name)).lines,
      title: w.position || w.name,
      hint: w.name,
      line: dots(w.position && w.name, period(w.startDate, w.endDate)),
      main: [...paragraphs(w.summary).map((text) => ({ text })), w.url && { links: [{ text: plainUrl(w.url), href: w.url }] }],
      side: [w.highlights.length > 0 && { points: w.highlights }],
    })
  )
  const older = work.slice(cut)
  const earlier =
    older.length > 0 &&
    add({
      id: 'earlier',
      word: [['Earlier', 'years']],
      title: 'Earlier years',
      hint: `${older.length} more jobs`,
      line: period(older[older.length - 1].startDate, older[0].endDate || older[0].startDate),
      main: [
        {
          list: older.map((w) => ({
            title: w.position || w.name,
            sub: w.position && w.name,
            when: period(w.startDate, w.endDate),
            text: w.summary,
            points: w.highlights,
            href: w.url,
          })),
        },
      ],
    })

  /* ---------- the projects, each with the job it came from ---------- */
  const owned = [...jobs.map(() => []), ...(earlier ? [[]] : [])]
  const loose = []
  projects.forEach((p) => {
    const i = owner(p, work, madeAt)
    ;(i < 0 ? loose : owned[Math.min(i, owned.length - 1)]).push(p)
  })
  const chains = [...owned, loose].map((list, c) => {
    const alone = list.length > CHAIN + 1 ? CHAIN : list.length
    const ids = list.slice(0, alone).map((p, i) =>
      add({
        id: `project-${c}-${i}`,
        word: spellName(p.name).lines,
        title: p.name,
        line: dots(period(p.startDate, p.endDate), ...p.keywords.slice(0, 3)),
        main: [...paragraphs(p.description).map((text) => ({ text })), p.url && { links: [{ text: plainUrl(p.url), href: p.url }] }],
        side: [p.highlights.length > 0 && { points: p.highlights }, p.keywords.length > 3 && { text: p.keywords.slice(3).join(', ') }],
      })
    )
    if (list.length > alone)
      ids.push(
        add({
          id: `project-${c}-more`,
          word: [['And more']],
          title: 'And more',
          hint: `${list.length - alone} more`,
          main: [
            {
              list: list.slice(alone).map((p) => ({
                title: p.name,
                sub: p.keywords.join(', '),
                when: period(p.startDate, p.endDate),
                text: p.description,
                points: p.highlights,
                href: p.url,
              })),
            },
          ],
        })
      )
    return ids
  })
  const free = chains.pop()

  /* ---------- skills, education, outside, contact ---------- */
  const how = on.has('skills') ? paragraphs(extras.how) : []
  const skillsId =
    skills.length + how.length > 0 &&
    add({
      id: 'skills',
      ring: skills.length > 0 && { groups: skills.map((k) => k.name), names: skills.flatMap((k) => (k.keywords.length ? k.keywords : [k.name])) },
      word: [['How']],
      title: skills.length ? 'What I work with' : 'How I work',
      hint: skills.map((k) => k.name).join(', '),
      main: skills.length ? [{ kinds: skills }] : how.map((text) => ({ text })),
      side: skills.length ? how.map((text, i) => ({ head: i ? '' : 'How I work', text })) : [],
    })

  const one = education.length === 1 && education[0]
  const learned = education[0] && spellRole(education[0].studyType, 'Studies')
  const educationId =
    education.length > 0 &&
    add({
      id: 'education',
      low: true,
      word: learned.lines,
      hint: education[0].institution,
      title: one ? degree(one) || one.institution : 'What I studied',
      line: one ? dots(degree(one) && one.institution, period(one.startDate, one.endDate)) : period(education[education.length - 1].startDate, education[0].endDate || education[0].startDate),
      main: one
        ? [one.url && { links: [{ text: plainUrl(one.url), href: one.url }] }]
        : [{ list: education.map((e) => ({ title: degree(e) || e.institution, sub: degree(e) && e.institution, when: period(e.startDate, e.endDate), href: e.url })) }],
    })

  const away = on.has('outside') && (paragraphs(extras.outside).length > 0 || interests.length > 0)
  const side = on.has('outside') && extras.sideProject.name ? extras.sideProject : null
  const next = on.has('outside') ? paragraphs(extras.next) : []
  const outsideTitle = away ? 'Away from work' : side ? 'On the side' : 'What I want next'
  const outsideId =
    (away || side || next.length > 0) &&
    add({
      id: 'outside',
      word: away ? [['Outside']] : side ? [['On the side'], ['On the', 'side']] : [['Next']],
      title: outsideTitle,
      hint: away ? interests.map((i) => i.name).join(', ') : side ? side.name : '',
      main: [
        ...(away ? paragraphs(extras.outside).map((text) => ({ text })) : []),
        away && interests.length > 0 && { points: interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name)) },
        !away && !side && next.map((text) => ({ text })),
      ].flat(),
      side: [
        side && { head: away ? 'On the side' : '', title: side.name, text: side.description, links: side.url ? [{ text: plainUrl(side.url), href: side.url }] : null },
        ...(away || side ? next.map((text, i) => ({ head: i ? '' : 'What I want next', text })) : []),
      ],
    })

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const contactId =
    on.has('contact') &&
    links.length > 0 &&
    add({ id: 'contact', perch: true, word: [], title: 'Where to find me', hint: links.map((l) => l.label).join(', '), line: where, main: [{ big: true, links }] })

  for (const n of Object.values(nodes)) {
    n.main = n.main.filter((b) => b && (b.lead !== undefined ? b.lead : true))
    n.side = n.side.filter(Boolean)
    n.bare = n.main.length + n.side.length === 0
  }

  /* ---------- the ways on ---------- */
  const skillsTitle = skills.length ? 'What I work with' : 'How I work'
  const spine = [...jobs, earlier, educationId, contactId].filter(Boolean)
  const current = work[0] && work[0].startDate && !work[0].endDate

  function along(at) {
    const id = spine[at + 1]
    if (!id) return { id: 'about', at: -1, label: 'Back to the start' }
    let label = 'Before that'
    if (id === contactId) label = 'Where to find me'
    else if (at < 0) label = id === educationId ? 'What I studied' : current ? 'The work I do now' : work[0].startDate ? 'My latest work' : 'The work I do'
    return { id, at: at + 1, label }
  }

  function aside(id, at) {
    const more = [
      [skillsId, skillsTitle],
      [outsideId, outsideTitle],
      [contactId, 'Where to find me'],
    ]
    const things = [free[0], work.length ? 'Things I have made' : 'What I have made']
    let list = []
    if (id === 'about') list = work.length ? more.slice(0, 2) : [things, ...more.slice(0, 2)]
    else if (id === 'skills') list = more.slice(1)
    else if (id === 'outside') list = more.slice(2)
    else if (id === 'education') list = more.slice(0, 2)
    else if (id === 'contact') list = at >= 0 && spine[at] === contactId ? [more[0], [jobs[0], 'My latest work']] : [[jobs[0], 'My latest work']]
    else if (id.startsWith('project')) {
      const chain = chains.find((c) => c.includes(id))
      const ids = chain || free
      list = [[ids[ids.indexOf(id) + 1], chain ? 'What else I made there' : 'Another thing I made'], ...(chain ? [things] : []), ...more.slice(0, 2)]
    } else {
      const own = chains[id === 'earlier' ? jobs.length : jobs.indexOf(id)]
      list = [[own?.[0], id === 'earlier' ? 'What I made then' : 'What I made there'], things, ...more.slice(0, 2)]
    }
    const hit = list.find(([to]) => to && to !== id)
    if (!hit) return null
    // the latest work is a place on the spine, so going there starts the walk back in time again
    return { id: hit[0], at: hit[0] === jobs[0] ? 0 : at, label: hit[1] }
  }

  function ways({ id, at }) {
    const water = id === 'contact' ? { id: 'about', at: -1, label: 'Back to the start' } : along(at)
    const trees = aside(id, at)
    return {
      trees: trees && trees.id !== water.id ? trees : null,
      water: water.id === id ? null : water,
    }
  }

  const order = ['about', skillsId, ...jobs.flatMap((j, i) => [j, ...chains[i]]), earlier, ...(earlier ? chains[jobs.length] : []), ...free, educationId, outsideId, contactId].filter(Boolean)
  return { nodes, ways, order, dir: rtl ? 'rtl' : 'ltr' }
}
