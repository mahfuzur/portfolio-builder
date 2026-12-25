import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { devices, heraldry } from './heraldry'

export const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
export const COLORS = { vellum: '#f0e3c4', ink: '#3a2a1c', gold: '#c9a13b', lapis: '#2c4a8a', vermilion: '#b5402d', forest: '#2f5d46' }
export const ORDER = ['hero', 'work', 'projects', 'skills', 'education', 'contact']

const LEGEND = {
  hero: ['Hero'],
  work: ['Chronicle', 'The Chronicle of Years', 'Experience'],
  projects: ['Deeds', 'Deeds Done', 'Projects'],
  skills: ['Abilities', 'Arts and Abilities', 'Skills'],
  education: ['Origin', 'Where the Craft Was Learned', 'Education'],
  contact: ['Send word', 'Send Word', 'Contact'],
  allies: ['Allies', 'Allies', 'People to ask'],
  account: ['The Account'],
  why: ['The Vow', 'Why this work'],
  how: ['The Way of Working', 'How the work is done'],
  outside: ['Beyond the Walls', 'Outside work'],
  next: ['The Road Ahead', 'What comes next'],
  side: ['A Venture of Their Own', 'Side project'],
}
const PLAIN = {
  hero: ['About'],
  work: ['Experience', 'Experience'],
  projects: ['Projects', 'Projects'],
  skills: ['Skills', 'Skills'],
  education: ['Education', 'Education'],
  contact: ['Contact', 'Contact'],
  allies: ['Contact', 'People to ask'],
  account: ['About'],
  why: ['Why'],
  how: ['How I work'],
  outside: ['Outside work'],
  next: ['What comes next'],
  side: ['Side project'],
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const letters = (t) => String(t || '').replace(/[^\p{L}\p{M}]/gu, '')
export const isRtl = (t) => RTL.test(letters(t).slice(0, 1))
export const isLatin = (t) => /^\p{Script=Latin}/u.test(letters(t)) && /^["'“‘(]?\p{L}/u.test(String(t || ''))
// scripts whose letters join or stack do not take a letter cut off as an initial
const joined = (t) => /^[\u0600-\u08ff\u0900-\u0dff]/.test(letters(t))

const ONES = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const count = (n) => ONES[n] || (n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10].toLowerCase()}` : '') : String(n))
const many = (n, one, more) => `${count(n)} ${n === 1 ? one : more}`

// the first sentence stands under the name, the rest is the account
function split(summary) {
  const all = paragraphs(summary)
  if (!all.length) return ['', []]
  const m = all[0].match(/^.+?[.!?。！？؟।](?=\s|$)/su)
  const first = m ? m[0] : all[0]
  if (first.length > 190) return ['', all]
  const rest = all[0].slice(first.length).trim()
  return [first, [rest, ...all.slice(1)].filter(Boolean)]
}

function initialsOf(name) {
  const words = name.split(/[\s\-–]+/).filter((w) => letters(w))
  if (!words.length) return []
  if (joined(name)) return [Array.from(letters(words[0]))[0]]
  const first = (w) => Array.from(letters(w))[0].toLocaleUpperCase()
  const kept = words.filter((w) => !/^\p{Ll}/u.test(w))
  const list = kept.length ? kept : words
  return (list.length > 3 ? [list[0], list[1], list[list.length - 1]] : list).map(first)
}

const spell = (a, b) => {
  const from = year(a)
  const to = year(b)
  if (!from) return to && `until ${to}`
  if (from === to) return `in ${from}`
  return `from ${from} to ${to || 'now'}`
}

const LINK = /^https?:\/\/\S+$/i

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const words = settings?.titles === 'plain' ? PLAIN : LEGEND
  const [motto, rest] = split(basics.summary)
  const side = extras.sideProject
  const now = work.find((w) => !w.endDate) || work[0]
  const allies = (Array.isArray(settings?.allies) ? settings.allies : [])
    .filter((a) => a && typeof a.name === 'string' && a.name.trim())
    .map((a) => ({ name: a.name.trim(), relation: typeof a.relation === 'string' ? a.relation.trim() : '', url: LINK.test(a.url || '') ? a.url : '' }))
  const contact = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const has = {
    hero: true,
    work: work.length > 0,
    projects: projects.length > 0 || Boolean(side.name),
    skills: skills.length > 0,
    education: education.length > 0,
    contact: contact.length > 0 || allies.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : ORDER
  const keys = ORDER.filter((k) => has[k] && (k === 'hero' || wanted.includes(k)))
  const on = (k) => keys.includes(k)
  const label = (k) => (k === 'contact' && allies.length ? words.allies[0] : words[k][0])

  // ---- the shield ----
  const under = (k) => `written under ${label(k)}`
  const src = (text, weight, where) => (text ? [{ text, weight, where }] : [])
  const initials = initialsOf(basics.name)
  const shield = heraldry({
    initials,
    settings: settings?.shield,
    dyed: Object.keys(COLORS).filter((k) => HEX.test(settings?.colors?.[k] || '') && settings.colors[k].toLowerCase() !== COLORS[k]),
    sources: [
      ...src(basics.label, 4, 'the title under the name'),
      ...(on('skills') ? skills.flatMap((k) => [...k.keywords, k.name].flatMap((t) => src(t, 3, under('skills')))) : []),
      ...(on('work') ? work.slice(0, 3).flatMap((w) => src(w.position, 3, under('work'))) : []),
      ...(on('projects') ? projects.flatMap((p) => [...p.keywords.flatMap((t) => src(t, 2, under('projects'))), ...src(p.name, 1, under('projects'))]) : []),
      ...(on('education') ? education.flatMap((e) => src(e.area, 2, under('education'))) : []),
      ...(extras.outside ? [] : interests.flatMap((t) => src(t.name, 2, 'written on this page'))),
    ],
  })

  // ---- the pages ----
  const tale = (key, text) => (text.length ? [{ key, title: words[key][0], gloss: words[key][1], text }] : [])
  const tales = [
    ...tale('account', rest),
    ...tale('why', paragraphs(extras.why)),
    ...tale('how', paragraphs(extras.how)),
    ...tale('outside', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => [i.name, ...i.keywords].join(', ')).join('; ')] : []),
    ...tale('next', paragraphs(extras.next)),
  ]

  const starts = work.map((w) => year(w.startDate)).filter(Boolean)
  const span = starts.length === work.length && starts.length ? spell([...starts].sort()[0], work.some((w) => !w.endDate) ? '' : work.map((w) => year(w.endDate)).sort().pop()) : ''
  const jobs = work.map((w) => ({
    title: w.position || w.name,
    employer: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    year: year(w.startDate),
    text: paragraphs(w.summary),
    points: w.highlights,
  }))
  // past a dozen posts, a line of years to jump by: eight at most, spread evenly
  let anchors = []
  if (jobs.length > 12) {
    const seen = new Set()
    const all = jobs.flatMap((j, i) => (j.year && !seen.has(j.year) ? (seen.add(j.year), [{ year: j.year, i }]) : []))
    const step = Math.max(1, (all.length - 1) / 6)
    anchors = all.length > 7 ? Array.from({ length: 7 }, (_, i) => all[Math.round(i * step)]) : all
    if (anchors.length < 2) anchors = []
  }

  const learned = [...education].reverse().map((e) => ({
    title: [e.studyType, e.area].filter(Boolean).join(' in ') || e.institution,
    where: e.studyType || e.area ? e.institution : '',
    url: e.url,
    when: period(e.startDate, e.endDate),
    start: e.startDate,
    end: e.endDate,
    institution: e.institution,
    area: e.area,
  }))
  let origin = ''
  let after = ''
  if (learned.length) {
    const e = learned[0]
    const time = spell(e.start, e.end)
    origin = `The learning ${learned.length > 1 ? 'began' : 'was done'} at ${e.institution}${time ? `, ${time}` : ''}.`
    const last = learned[learned.length - 1]
    const first = work[work.length - 1]
    if (on('work') && first?.startDate && last.end && year(first.startDate) >= year(last.end))
      after = `Then came the first post in this book, in ${year(first.startDate)}: ${[first.position, first.name].filter(Boolean).join(', ')}.`
  }

  const abilities = skills.reduce((n, k) => n + k.keywords.length, 0)
  const art = devices(skills)

  return {
    name: basics.name,
    initials,
    latinName: isLatin(basics.name),
    rtl: isRtl(basics.name),
    // the longest word, and the longest piece of a word that cannot be broken at a hyphen: they decide the size of the name
    word: Math.max(...basics.name.split(/\s+/).map((w) => w.length)),
    piece: Math.max(...basics.name.split(/[\s-]+/).map((w) => w.length + 1)),
    long: basics.name.length > 24,
    title: basics.label || (!motto && now ? [now.position, now.name].filter(Boolean).join(', ') : ''),
    place: place(basics.location),
    motto,
    tales,
    shield,
    tabs: keys.map((key) => ({ key, id: { hero: 'hero', work: 'chronicle', projects: 'deeds', skills: 'abilities', education: 'origin', contact: 'send-word' }[key], label: label(key) })),
    heads: Object.fromEntries(ORDER.map((k) => [k, { title: words[k][1] || words[k][0], gloss: words[k][2] || '' }])),
    work: { lead: `${many(jobs.length, 'post is', 'posts are')} set down here${jobs.length > 1 ? ', the newest first' : ''}.${span ? ` ${jobs.length > 1 ? 'They run' : 'It runs'} ${span}.` : ''}`, jobs, anchors },
    projects: {
      lead: projects.length ? `${many(projects.length, 'piece of work is', 'pieces of work are')} told here.` : '',
      deeds: projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate), text: paragraphs(p.description), link: plainUrl(p.url) })),
      side: side.name ? { ...side, title: words.side[0], gloss: words.side[1], text: paragraphs(side.description), link: plainUrl(side.url) } : null,
    },
    skills: {
      lead: abilities ? `${many(abilities, 'ability is', 'abilities are')} named here${skills.length > 1 ? `, in ${count(skills.length).toLowerCase()} groups` : ''}. None is given a rank.` : `${many(skills.length, 'ability is', 'abilities are')} named here. None is given a rank.`,
      groups: skills.map((k, i) => ({ ...k, ...art[i] })),
    },
    education: { lead: origin, after, learned },
    contact: { lead: contact.length ? `Word sent by any of these ways reaches ${basics.name}.` : '', ways: contact, allies, allyHead: { title: words.allies[1], gloss: words.allies[2] || '' } },
  }
}
