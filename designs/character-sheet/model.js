// Fills in the form: turns a résumé into the entries on the sheet and counts every figure on it.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { drawingFor } from './drawings'
import { names } from './words'

export const SECTIONS = ['posts', 'tally', 'quests', 'attributes', 'inventory', 'background', 'message']
export const LINES = 10 // lines printed on the first sheet, for posts and for quests
const SLOTS = 12
const AREAS = 6

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const listed = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

// ---- time. A month is a whole number: year times twelve, plus the month from nought.

const at = (date) => Number(date.slice(0, 4)) * 12 + (date.length > 4 ? Number(date.slice(5, 7)) - 1 : 0)
export const monthNow = () => {
  const d = new Date()
  return d.getFullYear() * 12 + d.getMonth()
}
const say = (month) => `${MONTHS[((month % 12) + 12) % 12]} ${Math.floor(month / 12)}`
const sayDate = (date) => (date.length > 4 ? say(at(date)) : date)
function dates(start, end, open) {
  if (!start) return end ? sayDate(end) : ''
  if (!end) return open ? `${sayDate(start)} to now` : sayDate(start)
  return start === end ? sayDate(start) : `${sayDate(start)} to ${sayDate(end)}`
}

// The months a post fills, from a up to but not including b. The first and last month both count, and the month we
// are in does not, because it is not over. A date with only a year means January, unless the post also began that
// year: then it ran to December.
function span(post, now) {
  if (!post.startDate) return null
  const { startDate: s, endDate: e } = post
  const a = at(s)
  let b = now
  if (e.length > 4) b = Math.min(at(e) + 1, now + 1)
  else if (e) b = Math.min(e.slice(0, 4) === s.slice(0, 4) ? at(e) + 12 : at(e), now)
  return { a, b: Math.max(a, b), rough: s.length === 4 || e.length === 4 }
}

function reckon(work, now) {
  const spans = work.map((w) => span(w, now))
  const order = spans.map((_, i) => i).filter((i) => spans[i]).sort((i, j) => spans[i].a - spans[j].a || spans[i].b - spans[j].b)
  const seen = new Set()
  const before = {}
  const adds = {}
  for (const i of order) {
    before[i] = seen.size
    for (let m = spans[i].a; m < spans[i].b; m++) seen.add(m)
    adds[i] = seen.size - before[i]
  }
  const all = [...seen]
  return {
    total: seen.size,
    // the dates as they are written, not as they are counted: a post that ended "2025" is not said to end in January
    over: order.length ? `${sayDate(work[order[0]].startDate)} to ${order.some((i) => !work[i].endDate) ? 'now' : sayDate(order.map((i) => work[i].endDate).sort().pop())}` : '',
    rough: spans.some((x) => x?.rough),
    posts: spans.map((x, i) => x && { ...x, own: x.b - x.a, tail: work[i].endDate ? sayDate(work[i].endDate) : '', adds: adds[i], before: before[i], by: all.filter((m) => m < x.b).length }),
  }
}

// ---- text

// the first sentence, and what is left after it
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  const lead = cut ? cut[0] : first
  if (lead.length > 190) return ['', [first, ...rest]]
  return [lead, [first.slice(lead.length).trim(), ...rest].filter(Boolean)]
}

// roughly how many ems wide a text is in the pencil face, so a long name can be written smaller
const ems = (text) => Array.from(text).reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.05 : /[\p{Lu}mw]/u.test(c) ? 0.6 : 0.44), 0)

export function build(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const on = (k) => wanted.includes(k)

  const count = reckon(work, now)
  const about = count.rough ? 'about ' : ''

  // ---- posts held
  const posts = on('posts')
    ? work.map((w, i) => {
        const c = count.posts[i]
        const running = Boolean(w.startDate && !w.endDate)
        const facts = []
        if (c) {
          const rough = c.rough ? 'about ' : ''
          const shared = c.own - c.adds
          if (!c.own) facts.push('Its first month is not over yet, so it adds nothing to the tally so far.')
          else if (!shared) facts.push(`Adds ${rough}${plural(c.own, 'month')} to the tally.`)
          else if (!c.adds) facts.push(`Held for ${rough}${plural(c.own, 'month')}, all of them already counted under an earlier post.`)
          else facts.push(`Held for ${rough}${plural(c.own, 'month')}. ${shared} of them are already counted under an earlier post, so it adds ${c.adds}.`)
          facts.push(`${about ? 'About ' : ''}${plural(c.by, 'month')} of experience ${running ? 'so far, with this post still going' : 'by the end of this post'}.`)
        } else if (count.total) facts.push('No start date is given, so it adds nothing to the tally.')
        return {
          id: `post-${i}`,
          kind: 'post',
          name: w.name,
          role: w.position,
          when: period(w.startDate, w.endDate),
          count: c,
          running,
          until: c ? (running ? now : c.b) : null,
          note: {
            label: running ? 'Post held now' : 'Post held',
            head: w.position || w.name,
            sub: [w.position && w.name, dates(w.startDate, w.endDate, true)].filter(Boolean),
            paras: paragraphs(w.summary),
            points: w.highlights,
            facts,
            link: w.url,
          },
        }
      })
    : []

  // ---- quest log
  const quests = on('quests')
    ? projects.map((p, i) => {
        const [lead] = opening(p.description)
        return {
          id: `quest-${i}`,
          kind: 'quest',
          name: p.name,
          when: period(p.startDate, p.endDate),
          goals: p.highlights,
          outcome: lead || paragraphs(p.description)[0] || '',
          note: {
            label: p.startDate && !p.endDate ? 'Quest, still open' : 'Quest',
            head: p.name,
            sub: [dates(p.startDate, p.endDate, true)].filter(Boolean),
            paras: paragraphs(p.description),
            points: p.highlights,
            tags: p.keywords,
            facts: [],
            link: p.url,
          },
        }
      })
    : []
  const side = extras.sideProject
  const sideQuest =
    on('quests') && side.name
      ? {
          id: 'side',
          kind: 'side',
          name: side.name,
          when: '',
          goals: [],
          outcome: opening(side.description)[0] || side.description,
          note: { label: 'Side quest', head: side.name, sub: [], paras: paragraphs(side.description), points: [], facts: [], link: side.url },
        }
      : null

  // ---- attributes: how many posts and quests name an area, or one of the things in it
  const sources = [
    ...work.map((w, i) => ({ kind: 'post', name: w.name, lines: [w.position, w.summary, ...w.highlights], from: w.startDate ? at(w.startDate) : null, c: count.posts[i] })),
    ...projects.map((p) => ({ kind: 'quest', name: p.name, lines: [p.name, p.description, ...p.highlights, ...p.keywords], from: p.startDate || p.endDate ? at(p.startDate || p.endDate) : null })),
  ]
  const given = settings?.uses && typeof settings.uses === 'object' ? settings.uses : {}
  const usedBy = (terms) => {
    const told = terms.map((t) => given[t]).filter(Array.isArray).flat()
    return sources.filter((x) => told.includes(x.name) || terms.some((t) => !Array.isArray(given[t]) && names(x.lines, t)))
  }
  const usage = (used) =>
    ['post', 'quest']
      .map((k) => [k, [...new Set(used.filter((u) => u.kind === k).map((u) => u.name))]])
      .filter(([, l]) => l.length)
      .map(([k, l]) => `${k === 'post' ? (l.length > 1 ? 'Posts' : 'Post') : l.length > 1 ? 'Quests' : 'Quest'}: ${listed(l)}.`)

  const areas = skills.length > AREAS ? [...skills.slice(0, AREAS - 1), { name: 'Other', keywords: skills.slice(AREAS - 1).flatMap((k) => [k.name, ...k.keywords]), merged: skills.slice(AREAS - 1) }] : skills
  let attributes = on('attributes')
    ? areas.map((k, i) => {
        const used = usedBy(k.merged ? k.keywords : [k.name, ...k.keywords])
        return {
          id: `attribute-${i}`,
          kind: 'attribute',
          name: k.name,
          value: used.length,
          used,
          note: {
            label: 'Attribute',
            head: k.merged ? 'Other skills' : k.name,
            sub: [],
            paras: k.merged ? k.merged.map((x) => (x.keywords.length ? `${x.name}: ${x.keywords.join(', ')}` : x.name)) : k.keywords.length ? [k.keywords.join(', ')] : [],
            points: [],
            facts: used.length ? [`Used in ${used.length} of the ${plural(sources.length, 'line')} under posts and quests.`, ...usage(used)] : sources.length ? ['No post or quest names it outright, so the count is left open.'] : [],
          },
        }
      })
    : []
  // with nothing to count, the windows would all be blank: list the areas without them
  const most = attributes.reduce((n, a) => Math.max(n, a.value), 0)

  // ---- inventory: the things listed under each area, one to a slot
  const things = []
  const have = new Set()
  if (on('inventory'))
    for (const k of skills)
      for (const t of k.keywords) {
        if (have.has(t.toLowerCase())) continue
        have.add(t.toLowerCase())
        things.push({ name: t, area: k.name })
      }
  const kept = things.length > SLOTS ? things.slice(0, SLOTS - 1) : things
  const taken = new Set()
  const inventory = kept.map((t, i) => {
    const used = usedBy([t.name])
    const beside = things.filter((x) => x.area === t.area && x !== t).map((x) => x.name)
    return {
      id: `item-${i}`,
      kind: 'item',
      name: t.name,
      drawing: drawingFor(t.name, taken, settings?.drawings),
      note: { label: 'Inventory', head: t.name, sub: [`Kept under ${t.area}`], paras: beside.length ? [`Beside ${listed(beside)}.`] : [], points: [], facts: used.length ? ['Used in', ...usage(used)] : [] },
    }
  })
  if (things.length > kept.length) {
    const rest = things.slice(kept.length)
    inventory.push({ id: 'item-more', kind: 'item', name: `${rest.length} more`, drawing: 'satchel', note: { label: 'Inventory', head: `${rest.length} more in the satchel`, sub: [], paras: [], points: rest.map((t) => t.name), facts: [] } })
  }

  // ---- background and training
  const [motto, rest] = opening(basics.summary)
  const hobbies = interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name))
  const outline = [
    ['Reason', extras.why, 'Why this work'],
    ['Method', extras.how, 'How the work gets done'],
    ['Off duty', extras.outside || listed(hobbies), 'Away from work', extras.outside ? hobbies : []],
    ['Next aim', extras.next, 'What comes next'],
  ]
    .filter(([, text]) => on('background') && text)
    .map(([label, text, head, tags = []], i) => ({ id: `line-${i}`, kind: 'line', label, name: text, note: { label, head, sub: [], paras: paragraphs(text), points: [], tags, facts: [] } }))
  const training = on('background')
    ? education.map((e, i) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(', ')
        return {
          id: `training-${i}`,
          kind: 'training',
          name: degree || e.institution,
          role: degree ? e.institution : '',
          when: period(e.startDate, e.endDate),
          note: { label: 'Training', head: degree || e.institution, sub: [degree && e.institution, dates(e.startDate, e.endDate, true)].filter(Boolean), paras: [], points: [], facts: [], link: e.url },
        }
      })
    : []
  const account = on('background') ? rest : []

  // ---- the foot of the sheet
  const links = on('message')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const asked = settings?.direction
  return {
    name: basics.name,
    nameEms: Math.max(ems(basics.name), 6),
    role: basics.label || work[0]?.position || '',
    where: place(basics.location),
    motto,
    rtl: asked === 'rtl' || (asked !== 'ltr' && RTL.test(basics.name)),
    count,
    tally: on('tally') && on('posts') && count.total > 0,
    posts,
    quests,
    sideQuest,
    attributes,
    most,
    inventory,
    slots: inventory.length > 6 ? SLOTS : 6,
    account,
    outline,
    training,
    links,
  }
}

// How many of an attribute's posts and quests had begun by the end of a given post
export const usedUntil = (attribute, until) => (until === null ? attribute.value : attribute.used.filter((u) => u.from !== null && u.from < until).length)

// What the tally says beside its windows
export function caption(m, post) {
  const work = m.count.rough ? 'months of work, give or take,' : 'months of work'
  if (post?.count) {
    if (post.running) return { lead: `${work} so far, and still counting at`, name: post.name, tail: '' }
    return { lead: `${work} by the end of`, name: post.name, tail: post.count.tail }
  }
  return { lead: `${work} in all`, name: '', tail: m.count.over }
}
