// Turns a résumé into a newspaper: a banner, a lead story, articles and standing items.
// Every word about the person comes from the résumé. The paper's own words are only labels.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'outlook', 'leisure', 'sideProject']
const FRONT = 6 // articles on the front besides the lead: seven in all

const longDate = (d) => {
  const [y, m] = String(d || '').split('-')
  return m && MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : y || ''
}
const longPeriod = (a, b, current) => {
  const from = longDate(a)
  const to = longDate(b)
  if (!from) return to && `Until ${to}`
  if (!to) return current ? `${from} to now` : from
  return from === to ? from : `${from} to ${to}`
}

const count = (text, re) => (text.match(re) || []).length
// Which letters a text is written in, by majority.
export function scriptOf(text) {
  const all = count(text, /\p{L}/gu)
  const latin = count(text, /\p{Script=Latin}/gu)
  const rtl = count(text, /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu)
  return { latin: !all || latin >= all / 2, rtl: rtl > all / 2 }
}

// The first sentence of a text and what follows it.
function firstSentence(text) {
  const m = text.match(/^([\s\S]{18,}?[.!?…])\s+([\s\S]+)$/) || text.match(/^([\s\S]+?[。！？؟।])\s*([\s\S]+)$/)
  return m ? [m[1], m[2]] : [text, '']
}
// A highlight is a line in a list; in running text it wants a full stop.
const sentence = (t) => (/[\p{L}\p{N})]$/u.test(t) && scriptOf(t).latin ? `${t}.` : t)

// A headline says what changed. A job's own highlights say it best: the first that is short enough,
// up to its first pause. Without one the headline is the post itself, worded in turn so a long run of them does not drum.
function jobHeadline(w, i) {
  for (const h of w.highlights) {
    const clause = h.split(/[,;:]\s|\s[–—-]\s|[.!?]\s/)[0].replace(/[.,;:]$/, '')
    if (clause.length >= 14 && clause.length <= 78) return { headline: clause, whole: clause === h.replace(/\.$/, '') ? h : '', own: true }
  }
  if (!w.position) return { headline: w.name }
  const name = w.name.replace(/\s(\S{1,3})$/, '\u00a0$1') // keep a short last word with the one before it
  if (!scriptOf(w.position + w.name).latin) return { headline: `${w.position} · ${w.name}` }
  return { headline: [`Joins ${name} as ${w.position}`, `${w.position} at ${name}`, `To ${name} as ${w.position}`][i % 3] }
}

function jobArticle(w, i) {
  const { headline, whole, own } = jobHeadline(w, i)
  const when = period(w.startDate, w.endDate)
  return {
    kind: 'job',
    headline,
    label: w.name,
    deck: own ? w.position : '',
    // the résumé gives no town for a job, so the dateline's place is the employer
    dateline: [own && w.name, w.summary || w.highlights.length ? year(w.startDate) || year(w.endDate) : when].filter(Boolean).join(', '),
    blocks: [...paragraphs(w.summary), ...w.highlights.filter((h) => h !== whole).map(sentence)].map((text) => ({ text })),
    record: [
      ['Post', w.position],
      ['At', w.name],
      ['Dates', longPeriod(w.startDate, w.endDate, true)],
      ['Link', w.url && plainUrl(w.url), w.url],
    ].filter(([, v]) => v),
  }
}

function projectArticle(p) {
  return {
    kind: 'project',
    headline: p.name,
    label: p.name,
    deck: p.keywords.join(' · '),
    dateline: period(p.startDate, p.endDate || p.startDate),
    blocks: [...paragraphs(p.description), ...p.highlights.map(sentence)].map((text) => ({ text })),
    record: [
      ['Dates', longPeriod(p.startDate, p.endDate)],
      ['Subjects', p.keywords.join(', ')],
      ['Link', p.url && plainUrl(p.url), p.url],
    ].filter(([, v]) => v),
  }
}

export function makeEdition(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const work = on('work') ? resume.work : []
  const projects = on('projects') ? resume.projects : []
  const where = place(basics.location)

  const contacts = [
    basics.email && { head: 'Letters', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { head: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ head: p.network || host(p.url), text: p.username || host(p.url), href: p.url })),
  ].filter(Boolean)

  const jobs = work.map(jobArticle)
  const features = projects.map(projectArticle)

  // The lead: everything the person says about themself and their work.
  const story = on('about')
    ? [
        ...paragraphs(basics.summary).map((text) => ({ text })),
        ...paragraphs(extras.why).map((text, i) => ({ text, head: i ? '' : 'The reason' })),
        ...paragraphs(extras.how).map((text, i) => ({ text, head: i ? '' : 'The method' })),
      ]
    : []
  const label = on('about') ? basics.label : ''
  let lead
  if (story.length) {
    lead = { kind: 'about', label: `About ${basics.name}`, blocks: story, record: [], byline: basics.name }
    const [first, rest] = firstSentence(story[0].text)
    const line = first.replace(/[.。।]$/, '')
    if (line.length <= 96 && story.length + (rest ? 1 : 0) > 1) {
      lead.headline = line
      lead.role = label
      lead.blocks = [...(rest ? [{ text: rest }] : []), ...story.slice(1)]
    } else lead.headline = label || jobs[0]?.headline || line
  } else {
    // nothing said about the person: the newest story takes the lead
    lead = jobs.shift() || features.shift() || { kind: 'about', headline: label || where, blocks: [], record: [] }
    if (lead.headline !== label) lead.role = label
    lead.byline = lead.kind === 'about' ? '' : basics.name
  }
  // it opens with one human sentence, set large
  if (lead.blocks.length) {
    const [first, rest] = firstSentence(lead.blocks[0].text)
    lead.opening = first
    lead.blocks = [...(rest ? [{ text: rest }] : []), ...lead.blocks.slice(1)]
  }
  lead.id = 'lead'

  const nFeatures = Math.min(features.length, Math.max(3, FRONT - jobs.length))
  const nJobs = Math.min(jobs.length, FRONT - nFeatures)
  const ids = new Set(['lead'])
  const tag = (a, i) => {
    const base = slugify(`${a.kind} ${a.label}`) || a.kind
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return { ...a, id, age: i }
  }
  const allJobs = jobs.map(tag)
  allJobs.forEach((a, i) => (a.newer = allJobs[i - 1]))
  const allFeatures = features.map(tag)
  const mix = (a, b) => a.slice(0, 1).concat(b.slice(0, 1), a.slice(1), b.slice(1))
  const front = mix(allJobs.slice(0, nJobs), allFeatures.slice(0, nFeatures))
  const two = [...allJobs.slice(nJobs), ...allFeatures.slice(nFeatures)]

  // Standing items: short, always printed whole.
  const side = extras.sideProject
  const leisure = extras.outside ? [extras.outside] : resume.interests.length ? [resume.interests.map((i) => i.name).join(', ')] : []
  const standing = [
    on('sideProject') && side.name && { kind: 'side', id: 'after-hours', title: 'After Hours', headline: side.name, text: side.description, url: side.url },
    on('outlook') && extras.next && { kind: 'outlook', id: 'outlook', title: 'Outlook', paras: paragraphs(extras.next) },
    on('leisure') && leisure.length > 0 && { kind: 'leisure', id: 'leisure', title: 'Hours of Leisure', paras: leisure.flatMap(paragraphs) },
    on('education') &&
      resume.education.length > 0 && {
        kind: 'notices',
        id: 'notices',
        title: 'Notices',
        entries: resume.education.map((e) => ({ name: e.institution, url: e.url, text: [[e.studyType, e.area].filter(Boolean).join(', '), period(e.startDate, e.endDate || e.startDate)].filter(Boolean).join(', ') })),
      },
  ].filter(Boolean)

  const skills = on('skills') ? resume.skills : []
  const articles = [lead, ...front, ...two]
  const inside = skills.length || articles.length > 1 ? { kind: 'inside', id: 'inside-today', skills, articles } : null

  const starts = [...work, ...projects].map((w) => Number(year(w.startDate))).filter(Boolean)
  const firstWork = work.map((w) => Number(year(w.startDate))).filter(Boolean)
  const all = [basics.name, basics.summary, ...work.flatMap((w) => [w.name, w.summary]), ...projects.flatMap((p) => [p.name, p.description])].join(' ')

  return {
    name: basics.name,
    where,
    contacts,
    lead,
    front,
    two,
    standing,
    inside,
    counts: { posts: work.length, projects: projects.length },
    first: Math.min(...(firstWork.length ? firstWork : starts)), // Infinity when nothing is dated
    script: scriptOf(all),
    nameScript: scriptOf(basics.name),
    // what the reverse of the sheet is printed with
    reverse: [basics.name, ...story.map((b) => b.text), ...jobs.concat(features).flatMap((a) => [a.headline, ...a.blocks.map((b) => b.text)])].join(' '),
  }
}

// Where a closed article breaks off. Whole paragraphs while there is room, then whole sentences, then words.
// Something is always held back when there is more than one paragraph, so "Continued" keeps its promise.
export function breakOff(blocks, room) {
  const shown = []
  let left = room
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    const last = i === blocks.length - 1 && i > 0
    if (b.text.length <= left * 1.15 && !last) {
      shown.push(b)
      left -= b.text.length
      continue
    }
    if (i > 0 && (last || left < room * 0.4)) return { shown, held: blocks.slice(i) }
    let at = 0
    for (const m of b.text.matchAll(/[.!?。！？؟।]\s*/g)) if (m.index + m[0].length <= left) at = m.index + m[0].length
    if (at < left * 0.35) at = b.text.lastIndexOf(' ', left)
    if (at < left * 0.35) at = Math.floor(left)
    if (at >= b.text.length) return { shown: [...shown, b], held: blocks.slice(i + 1) }
    return {
      shown: [...shown, { ...b, text: b.text.slice(0, at).trim() }],
      held: [{ text: b.text.slice(at).trim(), runOn: true }, ...blocks.slice(i + 1)],
    }
  }
  return { shown, held: [] }
}

// The name on the plate: blackletter when it can be, condensed capitals on two lines when it is long.
export function nameplate(name, script) {
  if (!script.latin) return { face: 'noto', lines: [name] }
  const plain = /^[\u0020-\u00ff\u2018\u2019]*$/.test(name)
  if (plain && name.length <= 22) return { face: 'blackletter', lines: [name] }
  if (name.length <= 22) return { face: 'condensed', lines: [name] }
  const cuts = [...name.matchAll(/\s/g)].map((m) => [m.index, m.index + 1])
  if (!cuts.length) cuts.push(...[...name.matchAll(/-/g)].map((m) => [m.index + 1, m.index + 1]))
  if (!cuts.length) return { face: 'condensed', lines: [name] }
  const [a, b] = cuts.reduce((best, c) => (Math.max(c[0], name.length - c[1]) < Math.max(best[0], name.length - best[1]) ? c : best))
  return { face: 'condensed', lines: [name.slice(0, a), name.slice(b)], glue: a === b ? '' : ' ' }
}

export function roman(n) {
  let out = ''
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']])
    while (n >= v) {
      out += r
      n -= v
    }
  return out
}
