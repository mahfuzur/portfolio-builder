// Turns a résumé into a roster: one entry per role, each with a crest, an account and a loadout.
// Nothing here is guessed. A slot is a line the résumé gives, titled only when that line itself
// names a skill or a project from the same résumé.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SLOTS = 4
export const FRAMES = 8
const PARTS = ['about', 'work', 'projects', 'training', 'skills', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
const NOT_LATIN = /(?!\p{Script=Latin})\p{L}/u

// condensed capitals are for Latin text only
export const isLatin = (text) => !NOT_LATIN.test(text)

function direction(text) {
  const letters = [...text].filter((c) => LETTER.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2 ? 'rtl' : 'ltr'
}

// ---- words ----

const SMALL = 'a an and as at by de der des di du en et for from in la le of on or the to und van von with y'.split(' ')
// words that suit any trade, so on their own they name no skill
const BROAD = 'design skill skills work working people new other general various tool tools using use'.split(' ')

const words = (text) => String(text).match(/[\p{L}\p{M}\p{N}+#]+/gu) || []

// "Waterfronts" and "waterfront", "planting" and "plants" count as one word
export function stem(word) {
  let w = word.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  const cut = (ending, min = 4) => {
    if (w.endsWith(ending) && !w.endsWith('ss') && w.length - ending.length >= min) w = w.slice(0, -ending.length)
  }
  cut('s', 3)
  cut('ing')
  cut('ed')
  return w
}
const broad = new Set([...SMALL, ...BROAD].map(stem))
const stems = (text) => words(text).map(stem)
const keyOf = (name) => stems(name).filter((w) => !SMALL.includes(w)).join(' ')

// The words that prove a name is mentioned in a sentence, or null. Every telling word must be
// there; "Grading and drainage" is two names, and either will do.
function mention(name, sentence) {
  if (!isLatin(name)) return sentence.includes(name) ? [name] : null
  const there = new Set(stems(sentence))
  for (const part of name.split(/\s+(?:and|&)\s+|\s*[,/]\s*/i)) {
    const need = stems(part).filter((w) => !broad.has(w))
    if (need.length && need.every((w) => there.has(w))) return need
  }
  return null
}

// ---- crests ----

function graphemes(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter().segment(text)].map((x) => x.segment)
  return Array.from(text)
}
const firstOf = (word) => graphemes(word)[0] || ''

// Two letters: from the first two words of the title, or its one word and the place it was held.
export function initials(title, other = '') {
  const telling = (t) => words(t).filter((w) => !SMALL.includes(w.toLowerCase()))
  const a = telling(title)
  const b = telling(other)
  const pick = a.length > 1 ? [a[0], a[1]] : a.length && b.length ? [a[0], b[0]] : null
  const two = pick ? pick.map(firstOf) : graphemes(a[0] || words(title)[0] || title).slice(0, 2)
  // scripts whose letters join up would fuse the pair into one shape
  return two.map((c) => c.toLocaleUpperCase('en')).join(RTL.test(two.join('')) ? '\u200c' : '')
}

// ---- roles ----

const firstSentence = (text) => {
  const line = paragraphs(text)[0] || ''
  const m = line.match(/^.+?[.!?。！？](?=\s|$)/u)
  return m ? m[0] : line
}
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)

  const groups = on('skills') ? skills : []
  // every name a skill goes by: single skills first, since they say more than their group
  const known = [...groups.flatMap((g) => g.keywords), ...groups.map((g) => g.name)]
  const jobs = on('work') ? work : []
  const ops = on('projects') ? projects : []

  const roles = []
  const add = (r) => roles.push({ frame: roles.length % FRAMES, short: r.tile, account: [], slots: [], rest: [], notes: [], links: [], facts: [], ...r })

  // each of a person's lines becomes a slot, titled by the project or the skill it names
  const slotsFrom = (lines, names, account, titles) => {
    const used = new Set()
    const slots = lines.map((line) => {
      const project = titles && ops.findIndex((p) => mention(p.name, line))
      if (titles && project >= 0 && !used.has(`op-${project}`)) {
        used.add(`op-${project}`)
        return { title: ops[project].name, line, marks: mention(ops[project].name, line), to: `op-${project}` }
      }
      const name = names.find((n) => !used.has(keyOf(n)) && mention(n, line))
      if (!name) return { title: '', line, marks: [] }
      used.add(keyOf(name))
      return { title: name, line, marks: mention(name, line), key: keyOf(name) }
    })
    // skills named in the account fill what is left
    for (const name of names) {
      const marks = mention(name, account)
      if (marks && !used.has(keyOf(name))) {
        used.add(keyOf(name))
        slots.push({ title: name, line: '', marks, key: keyOf(name) })
      }
    }
    return slots
  }

  if (on('about')) {
    const what = basics.label || basics.name
    add({
      id: 'profile',
      kind: 'profile',
      tile: 'Profile',
      tileSub: basics.label || place(basics.location),
      title: what,
      facts: [place(basics.location)].filter(Boolean),
      letters: initials(basics.name),
      account: [...paragraphs(basics.summary), ...paragraphs(extras.why)],
      slots: groups.map((g) => ({ title: g.name, line: g.keywords.join(', '), marks: [], keys: [g.name, ...g.keywords].map(keyOf) })),
      notes: [
        ['How I work', extras.how],
        ['Outside work', extras.outside || interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(', ')],
        ['What I want next', extras.next],
      ].filter((n) => n[1]),
      subject: what,
    })
  }

  jobs.forEach((w, i) => {
    const title = w.position || w.name
    const employer = w.position ? w.name : ''
    const when = w.startDate || w.endDate ? period(w.startDate, w.endDate) : ''
    add({
      id: `job-${i}`,
      kind: 'work',
      tile: title,
      short: w.name,
      tileSub: [employer, when].filter(Boolean),
      title,
      facts: [employer, when].filter(Boolean),
      letters: initials(title, employer),
      account: paragraphs(w.summary),
      slots: slotsFrom(w.highlights, known, w.summary, true),
      links: w.url ? [[w.name, w.url]] : [],
      subject: [title, employer].filter(Boolean).join(', '),
    })
  })

  ops.forEach((p, i) => {
    const when = p.startDate || p.endDate ? period(p.startDate, p.endDate) : ''
    const slots = slotsFrom(p.highlights, [...p.keywords, ...known], p.description, false)
    // what the project is filed under, when no line has named it already
    for (const k of p.keywords) if (!slots.some((x) => x.key === keyOf(k))) slots.push({ title: k, line: '', marks: [], key: keyOf(k) })
    add({
      id: `op-${i}`,
      kind: 'project',
      tile: p.name,
      tileSub: when,
      title: p.name,
      facts: [when].filter(Boolean),
      letters: initials(p.name),
      account: paragraphs(p.description),
      slots,
      links: p.url ? [[p.name, p.url]] : [],
      subject: p.name,
    })
  })

  const side = extras.sideProject
  if (on('projects') && side.name)
    add({
      id: 'side',
      kind: 'project',
      tile: side.name,
      tileSub: 'On the side',
      title: side.name,
      facts: ['On the side'],
      letters: initials(side.name),
      account: paragraphs(side.description),
      slots: slotsFrom([], known, side.description, false),
      links: side.url ? [[side.name, side.url]] : [],
      subject: side.name,
    })

  if (on('training') && education.length) {
    const starts = education.map((e) => year(e.startDate || e.endDate)).filter(Boolean).sort()
    const ends = education.map((e) => (e.endDate ? year(e.endDate) : e.startDate ? 'now' : '')).filter(Boolean).sort()
    const span = starts.length ? [...new Set([starts[0], ends[ends.length - 1]])].join('–') : ''
    add({
      id: 'training',
      kind: 'training',
      tile: 'Training',
      tileSub: education.length === 1 ? education[0].institution : span,
      title: 'Training',
      facts: [span].filter(Boolean),
      letters: initials(education[0].institution),
      slots: education.map((e) => ({
        title: degree(e) || e.institution,
        line: [degree(e) && e.institution, e.startDate || e.endDate ? period(e.startDate, e.endDate) : ''].filter(Boolean).join(', '),
        marks: [],
      })),
      links: education.filter((e) => e.url).map((e) => [e.institution, e.url]),
      subject: education.length === 1 ? degree(education[0]) || education[0].institution : 'Training',
    })
  }

  // where else the same thing turns up: only in roles whose own slots claim it
  for (const r of roles) r.carried = r.slots.map((x) => x.key).filter(Boolean)
  for (const r of roles) {
    for (const x of r.slots) {
      const keys = x.keys || (x.key ? [x.key] : [])
      const also = roles.filter((o) => o !== r && (o.id === x.to || o.carried.some((k) => keys.includes(k))))
      x.also = also.map((o) => o.id)
    }
    r.rest = r.slots.slice(SLOTS)
    r.slots = r.slots.slice(0, SLOTS)
  }

  const contact = on('contact')
    ? [
        ...(basics.email ? [{ kind: 'email', label: 'Email', text: basics.email, href: `mailto:${basics.email}` }] : []),
        ...(basics.url ? [{ label: 'Website', text: plainUrl(basics.url), href: basics.url }] : []),
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ]
    : []

  return {
    name: basics.name,
    line: firstSentence(basics.summary) || firstSentence(extras.why) || basics.label,
    dir: direction(basics.name + ' ' + basics.summary),
    roles,
    contact,
  }
}
