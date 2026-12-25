// Turns a résumé into what lives in the tank: one kind of creature for each part, one animal for each item.
import { paragraphs, period, place, plainUrl } from '../../lib/format'
import { hash } from './shapes'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const LABELS = { work: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const CREATURE = { work: ['ray', 'rays'], projects: ['fish', 'fish'], skills: ['plant', 'plants'], education: ['starfish', 'starfish'], contact: ['crab', 'crabs'] }
const COLORS = { deep: '#0e4a5a', surface: '#57b6b2', sand: '#e7d6ad', coral: '#f2785c', placard: '#f7f1e1', ink: '#17323a', wood: '#74482c' }
const HEX = /^#[0-9a-f]{6}$/i

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// the first strong letter of a text decides which way it runs
export const isRtl = (text) => /^[^\p{L}]*[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u.test(text)

// The one sentence for the placard, and whatever the summary says after it.
function opening(summary) {
  const all = paragraphs(summary)
  if (!all.length) return ['', []]
  const cut = all[0].match(/^[\s\S]*?[.!?…。！？؟]+(?=\s|$|[^\x00-\x7f])/)
  let first = (cut ? cut[0] : all[0]).trim()
  let rest = cut ? all[0].slice(cut[0].length).trim() : ''
  if (first.length > 180) {
    first = first.slice(0, 160).replace(/\s+\S*$/, '') + '…'
    rest = all[0]
  }
  return [first, [rest, ...all.slice(1)].filter(Boolean)]
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const set = settings || {}
  const wanted = Array.isArray(set.sections) ? set.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const shows = (k) => wanted.includes(k)
  const word = (k) => (typeof set.labels?.[k] === 'string' && set.labels[k].trim()) || LABELS[k]

  const items = {
    work: work.map((w) => ({
      title: w.name,
      sub: w.position,
      meta: period(w.startDate, w.endDate),
      paras: paragraphs(w.summary),
      points: w.highlights,
      links: w.url ? [{ href: w.url, text: plainUrl(w.url) }] : [],
    })),
    projects: [
      ...projects.map((p) => ({
        title: p.name,
        meta: period(p.startDate, p.endDate),
        paras: paragraphs(p.description),
        points: p.highlights,
        tags: p.keywords,
        links: p.url ? [{ href: p.url, text: plainUrl(p.url) }] : [],
      })),
      ...(extras.sideProject.name
        ? [{
            title: extras.sideProject.name,
            meta: 'Side project',
            paras: paragraphs(extras.sideProject.description),
            links: extras.sideProject.url ? [{ href: extras.sideProject.url, text: plainUrl(extras.sideProject.url) }] : [],
          }]
        : []),
    ],
    skills: skills.map((g) => ({ title: g.name, fronds: g.keywords })),
    education: education.map((e) => ({
      title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
      sub: e.studyType || e.area ? e.institution : '',
      meta: period(e.startDate, e.endDate),
      links: e.url ? [{ href: e.url, text: plainUrl(e.url) }] : [],
    })),
    contact: [],
  }
  const addresses = [
    basics.email && { kind: 'Email', href: `mailto:${basics.email}`, text: basics.email },
    basics.url && { kind: 'Website', href: basics.url, text: plainUrl(basics.url) },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || 'Profile', href: p.url, text: p.username || plainUrl(p.url) })),
  ].filter(Boolean)
  if (addresses.length) items.contact = [{ title: 'Find me here', sub: place(basics.location), links: addresses }]

  const kinds = SECTIONS.slice(1)
    .filter((k) => shows(k) && items[k].length)
    .map((k) => ({
      id: k,
      word: word(k),
      creature: CREATURE[k],
      items: items[k].map((x, i) => ({
        paras: [],
        points: [],
        tags: [],
        fronds: [],
        links: [],
        sub: '',
        meta: '',
        ...x,
        id: `${k}-${i}`,
        kind: k,
        n: i,
        // everything about how the creature looks and moves starts from this number
        seed: hash(`${k} ${x.title} ${x.sub || ''} ${i}`),
      })),
    }))

  const [sentence, rest] = shows('about') ? opening(basics.summary) : ['', []]
  const outside = extras.outside || interests.map((x) => x.name + (x.keywords.length ? ` (${x.keywords.join(', ')})` : '')).join(', ')
  const note = shows('about')
    ? [
        { text: rest },
        { head: 'Why I do this', text: paragraphs(extras.why) },
        { head: 'How I work', text: paragraphs(extras.how) },
        { head: 'Away from work', text: paragraphs(outside) },
        { head: 'What is next', text: paragraphs(extras.next) },
      ].filter((x) => x.text.length)
    : []

  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(set.colors?.[k]) ? set.colors[k].toLowerCase() : v]))
  if (contrast(colors.placard, colors.ink) < 7) Object.assign(colors, { placard: COLORS.placard, ink: COLORS.ink })
  if (contrast(colors.placard, colors.wood) < 4.5) colors.wood = COLORS.wood

  const count = (v, d) => (Number.isInteger(v) && v >= 1 && v <= 30 ? v : d)
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    sentence,
    note,
    kinds,
    byId: Object.fromEntries(kinds.flatMap((k) => k.items.map((x) => [x.id, x]))),
    rtl: isRtl(basics.name),
    colors,
    swimmers: { wide: count(set.swimmers?.wide, 14), phone: count(set.swimmers?.phone, 8) },
    hold: set.hold >= 150 && set.hold <= 2000 ? set.hold : 300,
    opening: set.opening !== false,
  }
}
