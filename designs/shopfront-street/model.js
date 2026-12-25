// Turns a résumé into a street: a list of plots, each with a door to stop at and, for jobs, stalls outside.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'next', 'contact']
export const IN_WINDOW = 5 // goods a window holds; further points go on the card inside

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u

// The direction of a text is that of its first letter.
const isRtl = (text) => RTL.test([...String(text)].find((c) => LETTER.test(c)) || '')

export const firstSentence = (text) => {
  const t = paragraphs(text)[0] || ''
  const m = t.match(/^.+?[.!?。！？؟](?=\s|$)/su)
  return m ? m[0] : t
}

// Does `text` name `name`? Short names are matched as whole words only.
const names = (text, name) => {
  const n = name.toLowerCase().trim()
  if (n.length < 3) return false
  const t = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `
  return t.includes(` ${n.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `)
}

// The job a project belonged to: the one whose text names it (or that it names), else the one it began in.
// Nothing is guessed: a project with no date and no mention has no job.
function jobOf(p, work) {
  const words = [p.description, ...p.highlights].join(' ')
  const named = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), p.name) || names(words, w.name))
  if (named >= 0) return named
  const from = p.startDate || p.endDate
  if (!from) return -1
  return work.findIndex((w) => {
    if (!w.startDate) return false
    const cut = (d) => d.slice(0, Math.min(from.length, d.length))
    const start = cut(w.startDate)
    const end = w.endDate ? cut(w.endDate) : ''
    return start <= from.slice(0, start.length) && (!end || from.slice(0, end.length) <= end)
  })
}

export function streetOf(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const used = new Map()
  const idOf = (prefix, name) => {
    const base = slugify(name) || prefix
    const n = (used.get(base) || 0) + 1
    used.set(base, n)
    return n > 1 ? `${base}-${n}` : base
  }
  const link = (url) => (url ? { href: url, text: host(url) } : null)
  const plots = []
  const dir = settings?.direction === 'ltr' || settings?.direction === 'rtl' ? settings.direction : isRtl(basics.name) ? 'rtl' : 'ltr'
  // Years read from left to right in every script. Only a job without an end is known to be going on still.
  const years = (from, to) => {
    const t = period(from, to)
    return t && dir === 'rtl' ? `\u2066${t}\u2069` : t
  }

  // the corner
  const sentence = firstSentence(basics.summary)
  const job = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const lettering = sentence && sentence.length <= 170 ? sentence : basics.label || job
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const bills = on('about')
    ? [
        ['', paragraphs(basics.summary)],
        ['Why', paragraphs(extras.why)],
        ['How', paragraphs(extras.how)],
        ['Outside work', paragraphs(outside)],
      ].filter(([, t]) => t.length)
    : []
  const where = place(basics.location)
  const told = [basics.label, where].filter(Boolean).join(' · ')
  const about = bills.length > 0 || (on('about') && Boolean(told))
  plots.push({
    kind: 'corner',
    lettering,
    door: about ? { kind: 'about', id: idOf('about', 'about'), title: 'About', sub: told, label: basics.label, where, bills, act: 'Read the notice' } : { kind: 'about', id: 'corner', title: basics.name, sub: '', bare: true },
    stalls: [],
  })

  const stall = (p, side) => ({
    kind: 'stall',
    id: idOf('stall', p.name),
    title: p.name,
    side,
    sub: [side ? 'Side project' : 'Project', years(p.startDate, p.endDate || p.startDate)].filter(Boolean).join(' · '),
    text: paragraphs(p.description),
    points: p.highlights || [],
    tags: p.keywords || [],
    link: link(p.url),
    act: 'Look at the stall',
  })

  const homeless = []
  const byJob = work.map(() => [])
  if (on('projects'))
    for (const p of projects) {
      const j = on('experience') ? jobOf(p, work) : -1
      if (j >= 0) byJob[j].push(p)
      else homeless.push(p)
    }

  if (on('experience'))
    work.forEach((w, i) => {
      const when = years(w.startDate, w.endDate)
      plots.push({
        kind: 'shop',
        n: i,
        door: {
          kind: 'job',
          n: i,
          id: idOf('shop', w.name),
          title: w.name,
          role: w.position,
          when,
          sub: [w.position, when].filter(Boolean).join(' · '),
          text: paragraphs(w.summary),
          points: w.highlights,
          link: link(w.url),
          act: 'Look in the window',
        },
        stalls: byJob[i].map((p) => stall(p)),
      })
    })

  // stalls with no shop of their own share a small market
  const market = homeless.map((p) => stall(p))
  if (on('projects') && extras.sideProject.name) market.push(stall(extras.sideProject, true))
  if (market.length) plots.push({ kind: 'market', title: homeless.length ? 'Projects' : 'Side project', stalls: market })

  if (on('skills') && skills.length) {
    const bare = skills.filter((g) => !g.keywords.length).map((g) => g.name)
    const shelves = skills.filter((g) => g.keywords.length).map((g) => ({ name: g.name, jars: g.keywords }))
    if (bare.length) shelves.push({ name: '', jars: bare })
    plots.push({ kind: 'store', door: { kind: 'skills', id: idOf('skills', 'skills'), title: 'Skills', sub: 'General store', shelves, act: 'Look in the window' }, stalls: [] })
  }

  if (on('education') && education.length) {
    const one = education.length === 1
    const papers = education.map((e) => ({
      title: [e.studyType, e.area].filter(Boolean).join(', '),
      from: e.institution,
      when: years(e.startDate, e.endDate || e.startDate),
      link: link(e.url),
    }))
    const [oldest] = education.map((e) => year(e.startDate || e.endDate)).filter(Boolean).sort()
    plots.push({
      kind: 'school',
      stone: oldest || '',
      door: {
        kind: 'education',
        id: idOf('education', one ? education[0].institution : 'education'),
        title: one ? education[0].institution : 'Education',
        role: one ? papers[0].title : '',
        sub: one ? [papers[0].title, papers[0].when].filter(Boolean).join(' · ') : 'Certificates in the window',
        papers,
        act: 'Look in the window',
      },
      stalls: [],
    })
  }

  if (on('next') && extras.next)
    plots.push({ kind: 'vacant', door: { kind: 'next', id: idOf('next', 'next'), title: 'What next', sub: 'Still being painted', text: paragraphs(extras.next), act: 'Look in the window' }, stalls: [] })

  const links = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  plots.push({
    kind: 'end',
    door: links.length ? { kind: 'contact', id: idOf('contact', 'contact'), title: 'Contact', sub: 'The end of the street', links, act: 'Read the board' } : { kind: 'contact', id: 'end', title: 'The end of the street', sub: '', bare: true },
    stalls: [],
  })

  // A door marked `bare` has nothing to read behind it: the figure stops there and that is all.
  // every place the figure can stop, in walking order. `plot` says which dot it belongs to.
  const stops = []
  plots.forEach((p, plot) => {
    for (const d of [p.door, ...p.stalls]) if (d) stops.push(Object.assign(d, { plot, i: stops.length }))
  })

  return { plots, stops, dir }
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
export const paints = (settings) =>
  Object.fromEntries(['cream', 'brick', 'green', 'gold', 'navy', 'ink'].filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]]))
