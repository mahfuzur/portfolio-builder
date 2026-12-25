// Turns a résumé into the sections of the flat. A section with nothing in it is left out,
// and so is its furniture.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const FURNITURE = {
  about: { title: 'About', thing: 'Armchair' },
  experience: { title: 'Experience', thing: 'Desk' },
  projects: { title: 'Projects', thing: 'Bookshelf' },
  skills: { title: 'Skills', thing: 'Kitchen counter' },
  education: { title: 'Education', thing: 'Wall frames' },
  contact: { title: 'Contact', thing: 'Hall table' },
}
export const ORDER = Object.keys(FURNITURE)

export const NOTEBOOKS = 8 // on the desk; older jobs go into the drawer
export const PER_CASE = 12 // things in one bookcase
export const CASES = 2

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const LETTER = /\p{L}/gu
const isRtl = (t) => (String(t).match(RTL) || []).length > (String(t).match(LETTER) || []).length / 2

// the one sentence under the name
function firstSentence(text, limit = 130) {
  const p = paragraphs(text)[0] || ''
  const s = (p.match(/^.*?[.!?。！？؟।](?=\s|$)/su) || [p])[0].trim()
  if (s.length <= limit) return s
  const cut = s.slice(0, limit)
  return (cut.includes(' ') ? cut.replace(/\s+\S*$/, '') : cut) + '…'
}

// "Linnea Okafor" -> "LO". At most three letters, from any script.
function initials(name) {
  const words = name.split(/[\s-]+/).filter(Boolean)
  const pick = words.length > 3 ? [words[0], words[1], words[words.length - 1]] : words
  return pick.map((w) => [...w][0]).join('').toLocaleUpperCase()
}

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = { table: '#f3ede2', wall: '#fbf8f1', floor: '#e2b877', armchair: '#2f8f8a', accent: '#ef6f5a' }

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const side = extras.sideProject

  const outside = extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []
  const notes = [
    { title: '', text: paragraphs(basics.summary) },
    { title: 'Why I do this', text: paragraphs(extras.why) },
    { title: 'How I work', text: paragraphs(extras.how) },
    { title: 'Away from work', text: outside },
    { title: 'What I want next', text: paragraphs(extras.next) },
    { title: 'On the side', text: paragraphs(side.description), link: (side.name || side.url) && { text: side.name || plainUrl(side.url), href: side.url } },
  ].filter((n) => n.text.length || n.link)

  const items = {
    about: notes.length || basics.label || where ? notes : null,
    experience: work.map((w) => ({
      title: w.position || w.name,
      sub: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      url: w.url,
      text: paragraphs(w.summary),
      points: w.highlights,
    })),
    projects: projects.map((p) => ({
      title: p.name || plainUrl(p.url) || 'Untitled',
      when: period(p.startDate, p.endDate),
      url: p.url,
      text: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
    })),
    skills: skills.map((k) => ({ title: k.name, tags: k.keywords })),
    education: education.map((e) => {
      const what = [e.studyType, e.area].filter(Boolean).join(', ')
      return { title: what || e.institution, sub: what ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
    }),
    contact: [
      basics.email && { title: 'Email', text: basics.email, href: `mailto:${basics.email}` },
      basics.url && { title: 'Website', text: plainUrl(basics.url), href: basics.url },
      ...basics.profiles.filter((p) => p.url || p.username).map((p) => ({ title: p.network || host(p.url), text: p.url ? plainUrl(p.url) : p.username, href: p.url })),
    ].filter(Boolean),
  }

  const wanted = Array.isArray(settings?.sections) ? ORDER.filter((k) => settings.sections.includes(k)) : ORDER
  const use = wanted.length ? wanted : ORDER
  const sections = use
    .filter((id) => items[id] && (id === 'about' || items[id].length))
    .map((id) => ({ id, ...FURNITURE[id], items: items[id] }))

  const long = [...basics.name].length > 18
  const words = basics.name.split(/\s+/).filter(Boolean)
  return {
    name: basics.name,
    long,
    // the longest piece of the name that cannot be broken, to size the heading by
    longest: Math.max(...basics.name.split(/\s+|(?<=-)/).map((w) => [...w].length)),
    line: firstSentence(basics.summary) || firstSentence(basics.label),
    role: basics.label,
    where,
    // short enough to be read on the plate by the door, or its initials
    plate: long ? [initials(basics.name)] : words.length === 2 ? words : [basics.name],
    sections,
    colors: Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])),
    arrival: settings?.arrival !== false,
    rtl: isRtl(`${basics.name} ${basics.summary}`),
  }
}
