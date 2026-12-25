// Turns a résumé into the stories this table can tell.
// A group is one kind of furniture on the table; an item is one story card.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

// In story order. `on` is what the group is on the table.
export const GROUPS = {
  about: { title: 'About', one: 'About', on: 'The lanes at the top' },
  experience: { title: 'Experience', one: 'Job', on: 'Drop targets on the left' },
  projects: { title: 'Projects', one: 'Project', on: 'The round bumpers' },
  skills: { title: 'Skills', one: 'Skill', on: 'Standing targets on the right' },
  education: { title: 'Education', one: 'Education', on: 'The loop at the top' },
  contact: { title: 'Contact', one: 'Contact', on: 'The saucer at the top' },
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length

// the first sentence, in any script; a very long one is cut at a word
export function firstSentence(text, max = 170) {
  const line = String(text || '').replace(/\s+/g, ' ').trim()
  const hit = line.match(/^.*?(?:[.!?\u061f](?=\s|$)|[。！？])/u)
  const out = hit ? hit[0] : line
  return out.length > max ? out.slice(0, max).replace(/\s+\S*$/, '') + '…' : out
}

// "Kiln Yard Pocket Park" -> "KY". A name written without spaces gives its first two signs.
export function initials(text, n = 2) {
  const words = String(text || '').split(/[\s\-–&/]+/).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean)
  if (!words.length) return ''
  if (words.length === 1) {
    const signs = Array.from(words[0])
    return (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(words[0]) ? signs.slice(0, 2) : signs.slice(0, 1)).join('').toUpperCase()
  }
  // a joiner keeps Arabic initials from running together into one sign
  return words.slice(0, n).map((w) => Array.from(w)[0]).join(/[\u0600-\u06ff]/.test(text) ? '\u200c' : '').toUpperCase()
}

// a person's own: the first name and the last, however many stand between
const ends = (name) => {
  const words = name.split(/\s+/).filter(Boolean)
  return initials(words.length > 2 ? `${words[0]} ${words[words.length - 1]}` : name)
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject || {}
  const groups = {}

  // About: up to three lanes, each a chapter of the person's own account
  const outside = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')
  const about = []
  const who = [...paragraphs(basics.summary), ...paragraphs(extras.why)]
  if (who.length) about.push({ title: 'Who I am', mark: 'WHO', paras: who })
  const how = paragraphs(extras.how)
  const next = paragraphs(extras.next)
  if (how.length) about.push({ title: 'How I work', mark: 'HOW', paras: how, more: next.length ? [{ title: 'What I want next', paras: next }] : [] })
  else if (next.length) about.push({ title: 'What I want next', mark: 'NEXT', paras: next })
  if (outside || side.name) {
    const project = side.name && { title: side.name, note: 'Side project', paras: paragraphs(side.description), url: side.url }
    about.push(
      outside
        ? { title: 'Away from work', mark: 'OFF', paras: paragraphs(outside), more: project ? [project] : [] }
        : { title: side.name, mark: 'SIDE', meta: 'Side project', paras: project.paras, links: side.url ? [link(side.url)] : [] }
    )
  }
  groups.about = about

  groups.experience = work
    .filter((w) => w.name || w.position)
    .map((w) => ({
      title: w.name || w.position,
      meta: [w.name && w.position, period(w.startDate, w.endDate)].filter(Boolean).join(', '),
      mark: year(w.startDate) || initials(w.name || w.position),
      paras: paragraphs(w.summary),
      points: w.highlights,
      links: w.url ? [link(w.url)] : [],
    }))

  groups.projects = projects
    .filter((p) => p.name || p.description)
    .map((p) => ({
      title: p.name || firstSentence(p.description, 60),
      meta: period(p.startDate, p.endDate),
      mark: initials(p.name || p.description),
      paras: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
      links: p.url ? [link(p.url)] : [],
    }))

  groups.skills = skills
    .filter((k) => k.name || k.keywords.length)
    .map((k) => {
      const title = k.name || k.keywords[0]
      return { title, mark: Array.from(title).length <= 8 ? title.toUpperCase() : initials(title, 3), list: k.name ? k.keywords : k.keywords.slice(1) }
    })

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const entries = education
    .filter((e) => e.institution || degree(e))
    .map((e) => ({
      title: degree(e) || e.institution,
      note: [degree(e) && e.institution, period(e.startDate, e.endDate)].filter(Boolean).join(', '),
      paras: [],
      url: e.url,
    }))
  groups.education = entries.length ? [{ title: 'Education', mark: 'STUDY', more: entries }] : []

  const contact = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  groups.contact = contact.length ? [{ title: 'Get in touch', mark: 'CONTACT', contact }] : []

  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(GROUPS)
  const keys = Object.keys(GROUPS).filter((k) => wanted.includes(k) && groups[k].length)
  const items = keys.flatMap((k) =>
    groups[k].map((it, i) => ({ paras: [], points: [], tags: [], links: [], more: [], list: [], contact: [], meta: '', ...it, id: `${k}-${i}`, group: k, n: i + 1, of: groups[k].length }))
  )

  const newest = work[0]
  const spoken = [basics.name, basics.label, basics.summary, extras.why, extras.how].join(' ')
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    initials: ends(basics.name),
    line:
      firstSentence(basics.summary) ||
      firstSentence(extras.why) ||
      basics.label ||
      [newest?.position, newest?.name].filter(Boolean).join(', '),
    rtl: count(spoken, RTL) * 2 > count(spoken, LETTER),
    keys,
    items,
  }
}

const link = (url) => ({ text: plainUrl(url), href: url })
