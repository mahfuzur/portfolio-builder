// Turns a résumé into mountains, passes, huts, tarns and the notes that belong to them.
// Every word and number a note holds comes from here. Nothing in this file reads the clock:
// the page is built once and must come out the same on any later day.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['education', 'skills', 'work', 'projects', 'about', 'contact']
export const TOPS = 5 // triangles on one mountain; further achievements are listed in the note

export const isRtl = (text) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(text)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// "2016-08" -> "August 2016"
const spell = (date) => {
  const [y, m] = String(date).split('-')
  return m ? `${MONTHS[+m - 1] || ''} ${y}`.trim() : y
}
// a date as a number of years. A date given only as a year is taken as the middle of that year.
const years = (date, end) => {
  if (!date) return null
  const [y, m, d] = String(date).split('-').map(Number)
  if (!m) return y + 0.5
  return y + (m - 1 + (d ? d / 31 : end ? 1 : 0)) / 12
}
const months = (date) => {
  const [y, m] = String(date).split('-').map(Number)
  return m ? y * 12 + m : null
}

// earliest first; a list without a date for every entry keeps the order of the résumé, turned round
const oldestFirst = (list, date) => {
  const turned = [...list].reverse()
  return turned.every((x) => date(x) !== null) ? turned.map((x, i) => [x, i]).sort((a, b) => date(a[0]) - date(b[0]) || a[1] - b[1]).map((x) => x[0]) : turned
}

/* ---------- what belongs to what ---------- */

// words that say little on their own: "Site supervision" must not match every job that has a site
const WEAK = new Set('and of the for with in on to a an design work working site space physical digital basic advanced modern general project team people skill tool'.split(' '))
const stem = (w) => (w.length > 5 ? w.replace(/(ings?|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w)
const words = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}+#]+/u).filter(Boolean)
const mentions = (skill, text) =>
  skill.split(/\s(?:and|&)\s|[/,]/i).some((part) => {
    const strong = words(part).filter((w) => !WEAK.has(w) && !WEAK.has(stem(w))).map(stem)
    return strong.length > 0 && strong.every((w) => text.has(w))
  })
const says = (text, name) => name.length > 3 && ` ${words(text).join(' ')} `.includes(` ${words(name).join(' ')} `)

const gapBetween = (a, b) => {
  const [end, start] = [months(a.endDate), months(b.startDate)]
  if (end !== null && start !== null) {
    const n = start - end
    const span = (k) => (k < 24 ? `${k} month${k === 1 ? '' : 's'}` : `${Math.floor(k / 12)} years${k % 12 ? ` and ${k % 12} month${k % 12 === 1 ? '' : 's'}` : ''}`)
    if (n === 0) return 'One ended and the other began in the same month.'
    if (n === 1) return 'One ended and the other began the month after.'
    return n > 1 ? `There were ${span(n - 1)} between the two.` : `The second began before the first ended. They overlapped for ${span(1 - n)}.`
  }
  if (!a.endDate || !b.startDate) return a.startDate && !a.endDate ? 'The first has not ended.' : ''
  const n = Number(b.startDate.slice(0, 4)) - Number(a.endDate.slice(0, 4))
  if (n === 0) return 'One ended and the other began in the same year.'
  return n > 0 ? `The other began ${n === 1 ? 'the year after' : `${n} years later`}.` : 'The second began before the first ended.'
}

// a few whole words of an achievement, to letter beside its triangle
export const brief = (text, room = 40) => {
  const whole = text.split(/[,;:.()–—]\s|[,;:.]$/)[0].trim()
  if ([...whole].length <= room) return whole === text.replace(/[.]$/, '') ? whole : `${whole}…`
  const list = whole.split(/\s+/)
  let out = ''
  for (const w of list) {
    if ([...(out ? `${out} ${w}` : w)].length > room) break
    out = out ? `${out} ${w}` : w
  }
  if (!out) return `${[...whole].slice(0, room - 1).join('')}…`
  const bits = out.split(' ')
  while (bits.length > 2 && bits[bits.length - 1].length < 6 && /^(a|an|the|in|on|of|by|so|to|for|with|and|or|at|from|that|which|every|into|as|its|their)$/i.test(bits[bits.length - 1])) bits.pop()
  return `${bits.join(' ').replace(/[,;:]$/, '')}…`
}

/* ---------- the whole story ---------- */

export function makeStory(resume, settings) {
  const { basics, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => asked.includes(k)
  const work = on('work') ? resume.work : []
  const projects = on('projects') ? resume.projects : []
  const skills = on('skills') ? resume.skills : []
  const education = on('education') ? resume.education : []

  // the newest day the résumé speaks of stands for today
  const known = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [years(x.startDate), years(x.endDate, true)]).filter((n) => n !== null)
  const today = known.length ? Math.max(...known, ...resume.work.filter((w) => w.startDate && !w.endDate).map((w) => years(w.startDate) + 1)) : null

  // one mountain a job, earliest first. Without a date for every job, the order of the résumé is kept.
  let mountains = [...work].reverse().map((job) => ({ job, from: years(job.startDate), to: job.endDate ? years(job.endDate, true) : job.startDate ? today : null }))
  const dated = mountains.length > 0 && mountains.every((m) => m.to !== null)
  if (dated) mountains = mountains.map((m, i) => ({ m, i })).sort((a, b) => a.m.to - b.m.to || (a.m.from ?? a.m.to) - (b.m.from ?? b.m.to) || a.i - b.i).map((x) => x.m)
  mountains.forEach((m, i) => {
    m.i = i
    m.now = Boolean(m.job.startDate && !m.job.endDate)
    m.when = period(m.job.startDate, m.job.endDate)
    m.height = m.to === null ? '' : m.now ? 'now' : String(m.job.endDate).slice(0, 4)
    m.huts = []
    m.letters = []
  })

  // a hut stands on the mountain that names it, or on the one whose years it shares most of
  const loose = []
  for (const p of oldestFirst(projects, (q) => years(q.endDate, true) ?? years(q.startDate))) {
    let at = mountains.find((m) => says([m.job.summary, ...m.job.highlights].join(' \n '), p.name))
    const named = Boolean(at)
    if (!at) {
      const a = years(p.startDate) ?? years(p.endDate, true)
      const b = p.endDate ? years(p.endDate, true) : p.startDate ? today : a
      let most = 0
      if (a !== null)
        for (const m of mountains) {
          if (m.to === null) continue
          const shared = Math.min(b, m.to) - Math.max(a, m.from ?? m.to - 1) + 0.02
          if (shared > 0 && shared >= most) [most, at] = [shared, m]
        }
    }
    const hut = { p, named, level: p.endDate ? years(p.endDate, true) : years(p.startDate), when: period(p.startDate, p.endDate) }
    if (at) at.huts.push(hut)
    else loose.push(hut)
  }

  // a skill is lettered on the first mountain whose own words, or whose huts' words, hold it
  const texts = mountains.map((m) => new Set(words([m.job.position, m.job.summary, ...m.job.highlights, ...m.huts.flatMap(({ p }) => [p.name, p.description, ...p.highlights, ...p.keywords])].join(' ')).map(stem)))
  const common = []
  const taken = new Set()
  for (const g of skills)
    for (const k of g.keywords.length ? g.keywords : [g.name]) {
      if (taken.has(k.toLowerCase())) continue
      taken.add(k.toLowerCase())
      const at = mountains.find((m) => mentions(k, texts[m.i]))
      if (at) at.letters.push(k)
      else common.push(k)
    }

  /* ---------- the stops, in the order the path meets them ---------- */

  const stops = []
  const add = (s) => stops.push({ ...s, no: stops.length }) && stops.length - 1

  const water = oldestFirst(education, (e) => years(e.endDate, true) ?? years(e.startDate))
  const TARNS = 4
  water.slice(0, TARNS).forEach((e, i) => {
    const course = [e.studyType, e.area].filter(Boolean).join(' in ')
    add({
      kind: 'tarn',
      i,
      say: 'Tarn',
      name: e.institution,
      title: e.institution,
      url: e.url,
      facts: [course, period(e.startDate, e.endDate)].filter(Boolean),
      text: i === 0 ? ['The dashed path begins at this water.'] : [],
      list: i === Math.min(water.length, TARNS) - 1 ? water.slice(TARNS).map((x) => [x.institution, [x.studyType, x.area].filter(Boolean).join(' in '), period(x.startDate, x.endDate)].filter(Boolean).join(', ')) : [],
    })
  })
  if (skills.length) {
    const placed = mountains.some((m) => m.letters.length)
    add({
      kind: 'common',
      say: 'Skills',
      name: 'Common land',
      title: 'Common land',
      facts: [],
      text: [
        !mountains.length ? '' : placed && common.length ? 'A skill that a job mentions is lettered on the slope of the first mountain to use it. The rest are lettered here, because no date is known for them.' : placed ? 'Each of these is lettered on the slope of the first mountain to use it.' : 'Lettered on common ground, because no date is known for them.',
      ].filter(Boolean),
      groups: skills.map((g) => [g.name, g.keywords.join(', ')]),
    })
  }
  const hutStop = (hut, m) => ({
    kind: 'hut',
    m: m ? m.i : -1,
    level: hut.level,
    say: 'Hut',
    name: hut.p.name,
    title: hut.p.name,
    url: hut.p.url,
    facts: [hut.when, m ? `${hut.named ? 'on the slope of' : 'in the years of'} ${m.job.name}` : mountains.length ? (hut.when ? 'off the path' : 'off the path, because no date ties it to a mountain') : ''].filter(Boolean),
    text: paragraphs(hut.p.description),
    list: hut.p.highlights,
    tags: hut.p.keywords,
  })
  // huts that belong to no mountain stand in the valley. With mountains to walk first, they come on the way back.
  if (!mountains.length) for (const h of loose) add(hutStop(h, null))
  mountains.forEach((m, i) => {
    const { job } = m
    const facts = [job.position, m.when].filter(Boolean)
    const tops = job.highlights.slice(0, TOPS)
    const rest = job.highlights.slice(TOPS)
    const count = Math.max(1, tops.length)
    for (let j = 0; j < count; j++)
      add({
        kind: 'summit',
        m: i,
        j,
        count,
        say: 'Summit',
        name: job.name,
        title: job.name,
        url: job.url,
        facts,
        height: m.height,
        label: tops[j] ? brief(tops[j]) : '',
        lead: tops[j] || '',
        text: paragraphs(job.summary),
        list: j === count - 1 ? rest : [],
        listTitle: 'Also achieved here',
        letters: m.letters,
      })
    for (const h of m.huts) add(hutStop(h, m))
    const next = mountains[i + 1]
    if (next) {
      const swap = next.job.startDate || job.endDate
      add({
        kind: 'pass',
        m: i,
        say: 'Pass',
        name: `${job.name} to ${next.job.name}`,
        title: `${job.name} to ${next.job.name}`,
        height: swap ? swap.slice(0, 4) : '',
        facts: [],
        sides: [
          [job.name, [job.position, job.endDate ? `until ${spell(job.endDate)}` : job.startDate ? `since ${spell(job.startDate)}` : ''].filter(Boolean).join(', ')],
          [next.job.name, [next.job.position, next.job.startDate ? `from ${spell(next.job.startDate)}` : ''].filter(Boolean).join(', ')],
        ],
        text: [gapBetween(job, next.job)].filter(Boolean),
        letters: next.letters,
        lettersTitle: 'Lettered on the slope ahead',
      })
    }
  })

  // the view from the end of the path: the person in their own words
  const contact = on('contact')
    ? [
        basics.email && ['email', basics.email, `mailto:${basics.email}`],
        basics.url && ['web', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => ['web', p.network || host(p.url), p.url]),
      ].filter(Boolean)
    : []
  // the first sentence stands in the title block
  const summary = paragraphs(basics.summary)
  const cut = summary[0]?.match(/^.{12,}?[.!?。؟](?=\s|$)/u)?.[0] || summary[0] || ''
  const side = extras.sideProject
  const outside = extras.outside || resume.interests.map((i) => i.name).join(', ')
  if (on('about')) {
    const parts = [
      ['', [summary[0]?.slice(cut.length).trim(), ...summary.slice(1)].filter(Boolean)],
      ['Why', paragraphs(extras.why)],
      ['How', paragraphs(extras.how)],
      ['Next', paragraphs(extras.next)],
      ['Away from work', paragraphs(outside)],
    ].filter(([, t]) => t.length)
    if (parts.length || side.name) add({ kind: 'view', say: 'Viewpoint', name: 'The view from here', title: 'The view from here', facts: [], text: [], parts, side: side.name ? side : null })
  }
  if (mountains.length) for (const h of loose) add(hutStop(h, null))

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    line: on('about') ? cut : '',
    rtl: isRtl(basics.name),
    contact,
    mountains,
    common,
    dated,
    stops,
    tarns: Math.min(water.length, TARNS),
    loose: loose.length,
  }
}
