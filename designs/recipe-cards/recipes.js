// Writes a résumé up as recipe cards. Every word on a card is the résumé's own, apart from the printed labels.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const ORDER = ['basics', 'work', 'projects', 'skills', 'education', 'contact']
export const LABELS = { basics: 'Basics', work: 'Slow Cooks', projects: 'Quick Bakes', skills: 'Pantry', education: 'Learnt From', contact: 'Pass It On' }

export const isRtl = (t) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(t)
export const isOther = (t) => /[^\u0000-\u024f\u2000-\u2bff]/.test(t)

export const sentences = (text) =>
  paragraphs(text).flatMap((p) => p.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map((t) => t.trim()).filter(Boolean))

/* ---- which ingredient is which ---- */

// Words that say too little to tie two cards together.
const VAGUE = new Set(['design', 'work', 'working', 'with', 'people', 'the', 'of', 'for', 'to', 'in', 'on', 'a', 'an', 'space', 'spaces', 'general', 'management', 'skills', 'using', 'basic', 'advanced'])

const stem = (w) => {
  let t = w
  if (t.length > 4) t = t.replace(/(?<!s)s$/, '')
  if (t.length > 5) t = t.replace(/(ing|age|ed)$/, '')
  return t.replace(/([^aeiou\d])\1$/, '$1')
}
const words = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFKC')
    .split(/[^\p{L}\p{M}\p{N}+#]+/u)
    .filter(Boolean)
const stems = (text) => words(text).map(stem)

// "Grading and drainage" is two things to look for; "Physical models" is looked for by its last telling word.
const heads = (item) =>
  String(item)
    .split(/\s+(?:and|&)\s+|[/,]/i)
    .map((part) => words(part).filter((w) => !VAGUE.has(w)).pop())
    .filter((w) => w && (w.length > 2 || /[^\x00-\x7f+#]/.test(w)))
    .map(stem)

// People the text says were there: "a studio of six", "with the pupils".
const PEOPLE = [
  /\b(?:an?|our|my|the)\s+(?:[\w-]+\s+){0,2}(?:team|crew|studio|group|staff|class|department|squad|office)\s+of\s+(?:about\s+|over\s+|around\s+)?[\w-]+/i,
  /\bwith\s+((?:the|our|my|local)\s+(?:[\w-]+\s+)?(?:pupils|students|residents|neighbours|neighbors|volunteers|teachers|nurses|patients|customers|users|families|farmers|engineers|designers|researchers))\b/i,
]
// Who a project says it was for, in its own words: "for the two nearest schools".
const FOR = /\bfor\s+((?:the\s+|an?\s+|our\s+|local\s+)?(?:[\w-]+\s+){0,3}(?:schools?|pupils|students|residents|neighbours|neighbors|visitors|patients|hospitals?|clinics?|customers|users|families|children|farmers|teams?|charity|charities|museums?|librar(?:y|ies)|villages?|commuters|readers|beginners|teachers|volunteers))\b/i

/* ---- how long it takes ---- */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const spoken = (d) => (d.length >= 7 ? `${MONTHS[+d.slice(5, 7) - 1] || ''} ${year(d)}`.trim() : year(d))

function time(start, end, ongoing) {
  if (!start) return end ? `until ${spoken(end)}` : ''
  if (!end) return ongoing ? `since ${spoken(start)}, and still going` : `begun in ${spoken(start)}`
  const span = period(start, end)
  const y = year(end) - year(start)
  if (start.length < 7 || end.length < 7) return y > 1 ? `about ${y} years, ${span}` : span
  const months = y * 12 + (+end.slice(5, 7) - +start.slice(5, 7)) || 1
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'}, ${span}`
  const half = Math.round(months / 6) / 2
  return `${Math.floor(half)}${half % 1 ? '½' : ''} ${half === 1 ? 'year' : 'years'}, ${span}`
}

/* ---- how it turned out ---- */

// The line that reads most like a result goes to the bottom of the card; the rest stay in the method.
function result(lines, spare) {
  if (!lines.length || lines.length + spare < 2) return [lines, '']
  const score = (t) => (/\b(won|award|cut|reduced|saved|grew|doubled|tripled|halved|increased|raised|faster|fewer|first prize)\b|%/i.test(t) ? 2 : 0) + (/\d/.test(t) ? 1 : 0)
  let best = lines.length - 1
  lines.forEach((t, i) => {
    if (score(t) > score(lines[best])) best = i
  })
  return [lines.filter((_, i) => i !== best), lines[best]]
}

const step = (text) => ({ type: 'step', text })
const para = (text) => ({ type: 'p', text })
const slot = (label, text) => ({ label, text })

export function recipes(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const has = (t) => typeof t === 'string' && t.trim()

  /* the pantry comes first: it decides what each ingredient is called */
  const stock = [...new Set(skills.flatMap((k) => (k.keywords.length ? k.keywords : [k.name])))].map((text) => ({ text, heads: heads(text), all: stems(text).join(' ') }))
  const keyOf = (text) => {
    const all = stems(text).join(' ')
    const same = stock.find((p) => p.all === all)
    if (same) return same.all
    const h = heads(text)
    const part = h.length && stock.find((p) => h.every((x) => p.heads.includes(x)))
    return part ? part.all : all || text.toLowerCase()
  }
  // the ingredients a card names itself, then those its words mention
  const ingredients = (named, text, people = true) => {
    const out = new Map()
    const add = (t) => {
      const key = keyOf(t)
      if (!out.has(key)) out.set(key, { key, text: t })
    }
    if (people) {
      const found = PEOPLE.map((re) => text.match(re)).find(Boolean)
      if (found) add((found[1] || found[0]).toLowerCase())
    }
    named.forEach(add)
    const seen = new Set(stems(text))
    stock.forEach((p) => p.heads.some((h) => seen.has(h)) && add(p.text))
    return [...out.values()]
  }

  const textOf = (x) => [x.summary || x.description, ...x.highlights].filter(Boolean).join('. ')
  const mentions = (text, title) => {
    const seen = new Set(stems(text))
    const need = stems(title).filter((w) => w.length > 2)
    return need.length > 0 && need.every((w) => seen.has(w))
  }
  // the job a project was made in: one names the other
  const belongs = (p, j) => mentions(textOf(j), p.name) || mentions(textOf(p), j.name)
  // or else the only job that covers all its years
  const during = (p) => {
    const named = work.find((j) => belongs(p, j))
    if (named || !p.startDate || !p.endDate) return named
    const all = work.filter((j) => j.startDate && year(j.startDate) <= year(p.startDate) && (!j.endDate || year(j.endDate) >= year(p.endDate)))
    return all.length === 1 ? all[0] : undefined
  }

  const served = settings?.serves && typeof settings.serves === 'object' ? settings.serves : {}
  const make = {}

  /* the lid takes the first sentence; the first card carries on from there */
  const lead = [basics.summary, extras.why, extras.how, extras.outside].map((t) => sentences(t)[0]).find(Boolean) || ''
  const cut = lead.length > 150
  const sentence = cut ? lead.slice(0, 140).replace(/\s+\S*$/, '') + '…' : lead
  const contacts = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  make.basics = () => {
    let intro = paragraphs(basics.summary)
    if (!cut && lead && intro[0]?.startsWith(lead)) intro = [intro[0].slice(lead.length).trim(), ...intro.slice(1)].filter(Boolean)
    const how = sentences(extras.how)
    const out = []
    if (intro.length || how.length || extras.why)
      out.push({
        title: how.length ? 'How I work' : 'About me',
        meta: basics.label,
        printed: 'Basic recipe',
        slots: [slot('Makes', basics.label), slot('Kitchen', place(basics.location))],
        ingredients: ingredients([], [basics.summary, extras.how].join(' '), false),
        blocks: [...intro.map(para), ...how.map(step)],
        note: extras.why && slot('Why I do it', extras.why),
      })
    const next = !contacts.length || !sections.includes('contact') ? extras.next : ''
    if (extras.outside || interests.length || next)
      out.push({
        title: extras.outside || interests.length ? 'What I like' : 'What comes next',
        meta: 'after hours',
        printed: 'Basic recipe',
        ingredients: interests.map((i) => ({ key: keyOf(i.name), text: i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name })),
        blocks: paragraphs(extras.outside).map(para),
        plain: true,
        note: next && slot('What I want to make next', next),
      })
    return out
  }

  make.work = () =>
    work.map((j) => {
      const text = textOf(j)
      const [rest, note] = result(j.highlights, sentences(j.summary).length)
      const mine = projects.filter((p) => belongs(p, j)).flatMap((p) => p.keywords)
      return {
        title: j.position || j.name,
        meta: j.position ? j.name : year(j.endDate || j.startDate),
        printed: 'Recipe',
        slots: [slot('Serves', j.name), slot('Time', time(j.startDate, j.endDate, true))],
        ingredients: ingredients(mine, text),
        blocks: [...sentences(j.summary), ...rest].map(step),
        note: note && slot('How it turned out', note),
        links: j.url ? [{ label: 'See it', text: plainUrl(j.url), href: j.url }] : [],
      }
    })

  make.projects = () => {
    const side = extras.sideProject
    const list = projects.map((p) => {
      const text = textOf(p)
      const [rest, note] = result(p.highlights, sentences(p.description).length)
      const who = has(served[p.name]) || text.match(FOR)?.[1]
      const at = during(p)
      return {
        title: p.name,
        meta: year(p.endDate || p.startDate),
        printed: 'Recipe',
        slots: [who ? slot('Serves', who) : slot('Made at', at?.name || ''), slot('Time', time(p.startDate, p.endDate, false))],
        ingredients: ingredients(p.keywords, text),
        blocks: [...sentences(p.description), ...rest].map(step),
        note: note && slot('How it turned out', note),
        links: p.url ? [{ label: 'See it', text: plainUrl(p.url), href: p.url }] : [],
      }
    })
    if (side.name)
      list.push({
        title: side.name,
        meta: 'on the side',
        printed: 'Recipe',
        slots: [slot('Serves', has(served[side.name]) || side.description.match(FOR)?.[1] || ''), slot('Time', 'on the side')],
        ingredients: ingredients([], side.description),
        blocks: sentences(side.description).map(step),
        links: side.url ? [{ label: 'See it', text: plainUrl(side.url), href: side.url }] : [],
      })
    return list
  }

  make.skills = () => {
    const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
    const shelf = (title, items) => ({
      title,
      meta: items.length === 1 ? '1 thing' : `${items.length} things`,
      printed: 'Shopping list',
      ingredients: [...new Map(items.map((t) => [keyOf(t), { key: keyOf(t), text: t }])).values()],
      shopping: true,
    })
    return [...skills.filter((k) => k.keywords.length).map((k) => shelf(k.name, k.keywords)), ...(loose.length ? [shelf('Always in the cupboard', loose)] : [])]
  }

  make.education = () =>
    education.map((e) => {
      const took = e.studyType && e.area ? `${e.studyType} in ${e.area}` : e.studyType || e.area
      return {
        title: e.institution,
        meta: year(e.endDate || e.startDate),
        printed: 'Learnt from',
        slots: [slot('Time', time(e.startDate, e.endDate, true))],
        ingredients: took ? ingredients([], took, false) : [],
        note: took && slot('What I took away', took),
        links: e.url ? [{ label: 'See it', text: plainUrl(e.url), href: e.url }] : [],
      }
    })

  make.contact = () =>
    contacts.length ? [{ title: basics.email ? 'Write to me' : 'Find me here', printed: 'Pass it on', contacts, note: extras.next && slot('What I want to make next', extras.next) }] : []

  const wanted = Array.isArray(settings?.sections) ? settings.sections : ORDER
  const sections = [...new Set(wanted)].filter((k) => ORDER.includes(k))
  let n = 0
  const tin = sections
    .map((id) => ({
      id,
      label: has(settings?.labels?.[id]) || LABELS[id],
      cards: make[id]().map((c, i) => ({ blocks: [], ingredients: [], links: [], ...c, slots: (c.slots || []).filter((x) => x.text), id: `${id}-${i}`, section: id, n: n++ })),
    }))
    .filter((x) => x.cards.length)

  // who uses what: ingredient -> the cards that list it
  const uses = new Map()
  for (const d of tin) for (const c of d.cards) for (const i of c.ingredients) uses.set(i.key, [...(uses.get(i.key) || []), c.id])

  return { tin, uses, lid: { name: basics.name, under: [basics.label, place(basics.location)].filter(Boolean), sentence }, rtl: isRtl(basics.name) }
}

/* ---- the two sides of a card ---- */

const FIRST = 6 // ingredients on the front
const STEPS = 5 // steps on the front

// Labelled lines stand side by side unless one of them is long.
export const long = (slots) => slots.some((x) => x.text.length > 30)

// Six ingredients and five steps to a side, or fewer when they are long. What is left goes on the back.
// fit: { lines, chars, stacked }: ruled lines there are under the title, letters to a line, and whether the parts stand below each other.
export function sides(card, fit) {
  const most = card.shopping ? (fit.stacked ? 10 : 12) : FIRST
  const shown = card.ingredients.slice(0, most)
  const rows = (text, chars = fit.chars) => Math.ceil(text.length / chars)
  const across = Math.round(fit.chars * (fit.stacked ? 1 : 1.55))
  const chars = shown.length ? fit.chars : across
  const slots = card.slots.length ? (fit.stacked || long(card.slots) ? card.slots.reduce((n, x) => n + rows(`${x.label} ${x.text}`, across), 0) + fit.gap : 2) : 0
  const listed = shown.length ? 1 + (fit.stacked ? Math.ceil(shown.length / 2) : shown.length) * fit.tap : 0
  const end = (card.note ? 1 + fit.gap + rows(card.note.text, across) : 0) + card.links.length * (fit.tap + fit.gap)
  const cost = (b) => rows(b.text, b.type === 'step' ? chars - 3 : chars)

  // how far down the front the blocks reach
  const reach = (blocks) => {
    const own = blocks.length ? blocks.reduce((n, b) => n + cost(b), 1) : 0
    return slots + (fit.stacked ? listed + own : Math.max(listed, own))
  }
  const steps = card.blocks.filter((b) => b.type === 'step').length
  if (card.ingredients.length <= most && steps <= STEPS && (reach(card.blocks) + end <= fit.lines || card.blocks.length + shown.length === 0)) return [{ ingredients: shown, blocks: card.blocks, from: 1, note: card.note }]

  const front = []
  let count = 0
  for (const b of card.blocks) {
    if (front.length && (count >= STEPS || reach([...front, b]) > fit.lines)) break
    front.push(b)
    if (b.type === 'step') count++
  }
  const back = card.blocks.slice(front.length)
  const more = card.ingredients.slice(most)
  const noteStays = Boolean(card.note) && !back.length && reach(front) + end <= fit.lines
  const noteTurns = Boolean(card.note) && !noteStays
  const first = { ingredients: shown, blocks: front, from: 1, note: noteStays ? card.note : null }
  if (!back.length && !more.length && !noteTurns) return [first]
  return [first, { ingredients: more, blocks: back, from: count + 1, note: noteTurns ? card.note : null }]
}
