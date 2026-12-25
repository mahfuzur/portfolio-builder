// Turns a résumé into what lies on the table: prints, strips of tape and an envelope.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { byPen, fit, isRtl, shorten } from './lettering'
import { picker, seedOf } from './scenes'

export const WORDS = {
  about: 'About me',
  work: 'Work',
  projects: 'Projects',
  skills: 'What I can do',
  education: 'School',
  contact: 'Write to me',
  why: 'Why I do this',
  how: 'How I work',
  outside: 'Off the clock',
  next: "What's next",
  side: 'On the side',
  tidy: 'Tidy up',
  scatter: 'Scatter',
  hint: 'Flick them, stack them, double-click one to read its back.',
  hintTouch: 'Push them about. Tap one twice to read its back.',
  turn: 'Turn over',
  back: 'Put it back',
  visit: 'See it',
  more: 'more',
  less: 'less',
}
const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const HAND = 60 // words a back holds in handwriting

const clean = (list) => list.map((t) => String(t || '').trim()).filter(Boolean)
const firstSentence = (text) => {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^.+?[.!?。؟](?=\s|$)/su)
  return (m ? m[0] : p).trim()
}
const words = (list) => list.join(' ').split(/\s+/).filter(Boolean).length
const has = (text, name) => name.length > 2 && text.toLocaleLowerCase().includes(name.toLocaleLowerCase())

// The job a project was done in: the one whose own text names it, or else the only one whose years take it in.
function jobOf(project, work) {
  const named = work.findIndex((w) => has([w.summary, ...w.highlights].join(' '), project.name))
  if (named >= 0) return named
  const from = Number(year(project.startDate))
  if (!from) return -1
  const to = Number(year(project.endDate)) || from
  const around = work.map((w, i) => [i, Number(year(w.startDate)), w.endDate ? Number(year(w.endDate)) : 9999]).filter(([, a, b]) => a && a <= from && b >= to)
  return around.length === 1 ? around[0][0] : -1
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const said = settings?.labels && typeof settings.labels === 'object' ? settings.labels : {}
  const t = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, typeof said[k] === 'string' && said[k].trim() ? said[k].trim() : v]))
  const asked = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => SECTIONS.includes(k)) : SECTIONS
  const shows = (k) => asked.includes(k)
  const seed = seedOf(`${basics.name}/${Number.isFinite(settings?.seed) ? settings.seed : 1}`)
  const pick = picker(seed)

  const print = (p) => {
    const paras = clean(p.paras || [])
    const points = clean(p.points || [])
    const all = [...paras, ...points]
    const narrow = p.shape === 'narrow'
    const width = narrow ? 14.2 : 18
    return {
      ...p,
      caption: fit(p.title, { width, max: narrow ? 1.75 : 1.9, min: 1.42, lines: 2, most: 46 }),
      note: p.note ? { text: shorten(p.note, narrow ? 34 : 40), round: !byPen(p.note) } : null,
      back: { title: p.title, sub: p.sub || '', paras, points, tags: clean(p.tags || []), url: p.url || '', plain: words(all) > HAND || all.some((x) => !byPen(x) || x.split(/\s/).some((w) => w.length > 34)) },
      // nothing on the back that the front does not say: the tidy rows then show the front alone
      bare: !all.length && !p.url && !p.tags?.length && (!p.sub || p.sub === p.note),
      turns: all.length > 0 || Boolean(p.sub || p.url || p.tags?.length),
      rtl: isRtl(p.title),
    }
  }

  // ---- the print of the open window
  const now = work.find((w) => !w.endDate)
  const role = now ? clean([now.position, now.name]).join(', ') : ''
  const line = firstSentence(basics.summary) || basics.label || role
  const name = {
    ...print({
      id: 'me',
      kind: 'name',
      shape: 'name',
      title: basics.name,
      sub: clean([basics.label, place(basics.location)]).join(', '),
      paras: shows('about') ? paragraphs(basics.summary) : [],
      scene: { name: 'window', light: 'noon', seed },
      image: settings?.photo === false ? '' : basics.image,
    }),
    caption: fit(basics.name, { width: 21.4, max: 3.1, min: 2, lines: 2, most: 60 }),
    line: line ? { text: shorten(line, 96), round: !byPen(line) } : null,
  }
  if (!name.turns && role) name.back.sub = role
  name.turns = Boolean(name.back.sub || name.back.paras.length)
  name.bare = !name.back.paras.length && (!name.back.sub || name.back.sub === line)

  // ---- moments
  const likes = interests.map((i) => clean([i.name, i.keywords.join(', ')]).join(': '))
  const moment = (key, scene, light, paras, tags) => (clean(paras).length || clean(tags || []).length ? print({ id: key, kind: 'moment', shape: 'square', title: t[key], paras, tags, scene: pick({ scene, light }) }) : null)
  const moments = shows('about')
    ? [
        moment('why', 'hills', 'gold', paragraphs(extras.why)),
        moment('how', 'table', 'noon', paragraphs(extras.how)),
        moment('outside', 'sea', 'dusk', paragraphs(extras.outside), likes),
        moment('next', 'road', 'noon', paragraphs(extras.next)),
      ].filter(Boolean)
    : []

  // ---- jobs, and the projects clipped behind them
  const jobs = shows('work')
    ? work.map((w, i) => {
        const when = period(w.startDate, w.endDate)
        return print({
          id: `job-${i}`,
          kind: 'job',
          shape: 'square',
          title: w.position || w.name,
          note: clean([w.position ? w.name : '', when]).join(', '),
          sub: clean([w.position ? w.name : '', when]).join(', '),
          paras: paragraphs(w.summary),
          points: w.highlights,
          url: w.url,
          scene: pick({ strong: `${w.name} ${w.position}`, weak: [w.summary, ...w.highlights].join(' ') }),
        })
      })
    : []
  const clipped = new Map()
  const works = shows('projects')
    ? [
        ...projects.map((p, i) => {
          const at = jobs.length ? jobOf(p, work) : -1
          const room = at >= 0 && (clipped.get(at) || 0) < 2
          if (room) clipped.set(at, (clipped.get(at) || 0) + 1)
          const when = p.startDate || p.endDate ? period(p.startDate || p.endDate, p.endDate || p.startDate) : ''
          return print({
            id: `project-${i}`,
            kind: 'project',
            shape: 'narrow',
            title: p.name,
            note: when,
            sub: when,
            paras: paragraphs(p.description),
            points: p.highlights,
            tags: p.keywords,
            url: p.url,
            near: at >= 0 ? `job-${at}` : '',
            clip: room ? { to: `job-${at}`, side: clipped.get(at) === 1 ? 1 : -1 } : null,
            scene: pick({ strong: p.name, weak: [p.description, p.keywords.join(' ')].join(' '), avoid: jobs[at]?.scene.name }),
          })
        }),
        ...(extras.sideProject?.name || extras.sideProject?.description
          ? [print({ id: 'side', kind: 'project', shape: 'narrow', title: extras.sideProject.name || t.side, note: extras.sideProject.name ? t.side : '', sub: extras.sideProject.name ? t.side : '', paras: paragraphs(extras.sideProject.description), url: extras.sideProject.url, scene: pick({ scene: 'kite', light: 'noon' }) })]
          : []),
      ]
    : []

  // ---- school
  const schools = shows('education')
    ? education.map((e, i) => {
        const when = period(e.startDate, e.endDate || e.startDate)
        const course = clean([e.studyType, e.area]).join(', ')
        return print({
          id: `school-${i}`,
          kind: 'school',
          shape: 'square',
          title: e.institution,
          note: clean([e.studyType || e.area, when]).join(', '),
          sub: when,
          paras: course ? [course] : [],
          url: e.url,
          scene: pick({ scene: i % 2 ? 'classroom' : 'school', light: i % 2 ? 'noon' : 'gold' }),
        })
      })
    : []

  const tapes = shows('skills') ? skills.map((g, i) => ({ id: `tape-${i}`, name: g.name, words: clean(g.keywords), round: !byPen([g.name, ...g.keywords].join('')) })) : []
  const links = shows('contact')
    ? [
        ...(basics.email ? [{ label: 'Email', text: basics.email, href: `mailto:${basics.email}` }] : []),
        ...(basics.url ? [{ label: 'Web', text: plainUrl(basics.url), href: basics.url }] : []),
        ...basics.profiles.map((p) => ({ label: p.network, text: p.username || plainUrl(p.url), href: p.url })).filter((p) => p.label || p.text),
      ]
    : []

  const groups = { about: [name, ...moments], work: jobs, projects: works, education: schools }
  if (!shows('about')) groups.about = [name]
  const order = shows('about') ? asked : ['about', ...asked]
  const sections = order.map((k) => ({ key: k, title: t[k], prints: groups[k] || [] })).filter((x) => (x.key === 'skills' ? tapes.length : x.key === 'contact' ? links.length : x.prints.length))
  return { t, seed, sections, prints: sections.flatMap((x) => x.prints), tapes, links, rtl: isRtl(basics.name), place: place(basics.location), name: basics.name }
}
