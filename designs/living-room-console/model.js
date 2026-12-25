// Turns a résumé into what the console can show: a card, up to five tiles, and the quick menu's links.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const TILES = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
}
export const PER_PAGE = 6

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'tile', 'text', 'sweep', 'accent', 'quiet']

// Hebrew, Arabic and the scripts that run the same way
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
export function direction(...texts) {
  const first = [...texts.join(' ')].find((c) => LETTER.test(c))
  return first && RTL.test(first) ? 'rtl' : 'ltr'
}

// The first letters of the first and last names. "沙丘" gives one character, "Ada" gives "A".
export function initials(name) {
  const parts = name.split(/\s+/).filter((w) => LETTER.test(w))
  // two Arabic letters side by side would join into one shape, so there the first stands alone
  const pick = parts.length > 1 && !RTL.test(name) ? [parts[0], parts[parts.length - 1]] : parts
  return pick.map((w) => [...w].find((c) => LETTER.test(c)).toLocaleUpperCase()).join('') || [...name][0]
}

// The first sentence of a text. A full stop inside a number or an address does not end it.
export function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^.*?[.!?。！？؟](?=\s|$|[^\x00-\x7f])/su)
  return m ? m[0] : p
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
// a text counts as more to read only when it holds more than the sub-tile already prints
const entry = (e) => ({ ...e, more: Boolean(e.text.length || e.points.length || e.tags.length || e.url) })

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject

  const about = [
    { key: 'summary', title: '', text: paragraphs(basics.summary) },
    { key: 'why', title: 'Why I do this', text: paragraphs(extras.why) },
    { key: 'how', title: 'How I work', text: paragraphs(extras.how) },
    {
      key: 'outside',
      title: 'Away from work',
      text: extras.outside
        ? paragraphs(extras.outside)
        : interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name)),
    },
    { key: 'next', title: 'What I want next', text: paragraphs(extras.next) },
  ].filter((x) => x.text.length)

  const jobs = work.map((w) =>
    entry({
      title: w.position || w.name,
      org: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      text: paragraphs(w.summary),
      points: w.highlights,
      tags: [],
      url: w.url,
    })
  )
  const things = [
    ...projects.map((p) =>
      entry({
        title: p.name,
        org: '',
        when: period(p.startDate, p.endDate),
        text: paragraphs(p.description),
        points: p.highlights,
        tags: p.keywords,
        url: p.url,
      })
    ),
    ...(side.name
      ? [entry({ title: side.name, org: 'On the side', when: '', text: paragraphs(side.description), points: [], tags: [], url: side.url })]
      : []),
  ]
  const courses = education.map((e) =>
    entry({
      title: degree(e) || e.institution,
      org: degree(e) ? e.institution : '',
      when: period(e.startDate, e.endDate),
      text: [],
      points: [],
      tags: [],
      url: e.url,
    })
  )

  const parts = {
    about: about.length && { kind: 'account', about, peek: about.map((x) => x.title).filter(Boolean).join(', ') },
    experience: jobs.length && { kind: 'entries', entries: jobs, peek: [...new Set(work.map((w) => w.name))].join(', ') },
    projects: things.length && { kind: 'entries', entries: things, peek: [...new Set(things.map((p) => p.title))].join(', ') },
    skills: skills.length && { kind: 'groups', groups: skills, peek: skills.map((k) => k.name).join(', ') },
    education: courses.length && { kind: 'entries', entries: courses, peek: [...new Set(education.map((e) => e.institution))].join(', ') },
  }

  const all = [...Object.keys(TILES), 'contact']
  const asked = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => all.includes(k)) : all
  const tiles = asked.filter((k) => parts[k]).map((k) => ({ key: k, title: TILES[k], ...parts[k] }))

  const links = asked.includes('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  return {
    name: basics.name,
    image: /^(https?:\/\/|\/)/i.test(basics.image) ? basics.image : '',
    initials: initials(basics.name),
    role: [basics.label, place(basics.location)].filter(Boolean),
    line: firstSentence(basics.summary || extras.why),
    dir: direction(basics.name, basics.label, basics.summary),
    tiles,
    links,
  }
}

// `#experience` opens a tile, `#experience-2` its second entry.
export function readAddress(hash, tiles) {
  const m = hash.slice(1).match(/^([a-z]+)(?:-(\d+))?$/)
  const tile = m && tiles.find((t) => t.key === m[1])
  if (!tile) return null
  const i = m[2] ? Number(m[2]) - 1 : null
  return { sec: tile.key, item: tile.entries?.[i]?.more ? i : null }
}

export const themeOf = (v) => (v === 'day' ? 'day' : 'night')

export function paint(settings, theme) {
  const given = settings?.colors?.[theme] || {}
  return Object.fromEntries(COLORS.filter((k) => HEX.test(given[k] || '')).map((k) => [`--${k}`, given[k]]))
}

