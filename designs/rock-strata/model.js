// Turns a résumé into a measured section: which bed each job is, how thick, what lies in it, and how one bed
// meets the next. Nothing here touches the browser, so the page is the same when it is built and when it is read.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'notes', 'contact']
export const ROCKS = ['sandstone', 'shale', 'mudstone', 'limestone', 'conglomerate', 'siltstone']
const LEAST = 220 // px: no bed is thinner, so its writing fits
const DRAWN = 4 // fossils drawn in one bed; the rest are named in its text
const BARS = 8 // skills the range chart has room for
const BREAK = 2 / 12 // two months, in years: less than this between two posts is not called a break

// ---- time, in years. A date given only as a year could be any day of it, so each end of a span keeps the
// earliest and latest it could be. Breaks and overlaps are only claimed when they are certain.
function at(date, isEnd) {
  if (!date) return null
  const y = +date.slice(0, 4)
  if (date.length < 7) return { nom: y, lo: y, hi: y + 1, exact: false }
  const t = y + (+date.slice(5, 7) - (isEnd ? 0 : 1)) / 12
  return { nom: t, lo: t, hi: t, exact: true }
}

export const monthNow = () => new Date().toISOString().slice(0, 7)

function spanOf(e, now) {
  const start = at(e.startDate, false)
  if (!start) return null
  const end = at(e.endDate || now, true)
  let to = end.nom
  if (to <= start.nom) to = Math.max(end.hi, start.nom + 1 / 12)
  return { from: start.nom, to, start, end, exact: start.exact && end.exact }
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
export function lasted(years) {
  const months = Math.max(1, Math.round(years * 12))
  const y = Math.floor(months / 12)
  return [y && plural(y, 'year'), months % 12 && plural(months % 12, 'month')].filter(Boolean).join(' ')
}
const spell = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n)

// ---- does a job's own text mention a skill?
const DULL = new Set('a an and the of in on at to for with by from as or work working skill tool general other use using based'.split(' '))
function stem(word) {
  let w = word.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 6 && (w.endsWith('er') || w.endsWith('ed'))) return w.slice(0, -2)
  return w
}
const wordsOf = (text) => (String(text).match(/[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}+#.]*/gu) || []).map((w) => w.replace(/\.+$/, ''))
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u

// The pieces of a bed's text that a skill can be found in: one title, sentence, point or keyword each.
function pieces(bed) {
  const said = [bed.position, bed.summary, ...bed.highlights, ...bed.projects.flatMap((p) => [p.name, p.description, ...p.highlights])]
  const tags = bed.projects.flatMap((p) => p.keywords)
  const texts = [...said.flatMap((t) => String(t).split(/(?<=[.!?;])\s+/)), ...tags].filter(Boolean)
  return { texts: texts.map((t) => ({ t: t.toLowerCase(), stems: new Set(wordsOf(t).map(stem)) })), tags: new Set(tags.map((t) => t.toLowerCase())) }
}
// Every part of a phrase must be found together in one piece. "Grading and drainage" is two phrases.
function mentions(phrase, { texts, tags }) {
  return phrase.split(/\s*(?:,|&|\/|\band\b)\s*/i).some((part) => {
    const p = part.trim().toLowerCase()
    if (!p) return false
    if (tags.has(p)) return true
    if (UNSPACED.test(p)) return texts.some((x) => x.t.includes(p))
    const need = wordsOf(p).map(stem).filter((w) => !DULL.has(w))
    if (!need.length || need.join('').length < 3) return false // "C" or "Go" is only trusted as a keyword
    return texts.some((x) => need.every((w) => x.stems.has(w)))
  })
}

// "Working in rain" stays whole when there is no full stop; a very long opening is left for the topsoil.
function firstSentence(text) {
  const m = text.match(/^[\s\S]{12,}?(?:[.!?؟](?=\s|$)|[。！？])/u)
  const first = (m ? m[0] : text).trim()
  return first.length <= 220 && !/\n\s*\n/.test(first) ? first : ''
}

const isRtl = (text) => {
  const rtl = (text.match(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/gu) || []).length
  return rtl > (text.match(/\p{L}/gu) || []).length / 2
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export function build(resume, settings, now) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = Object.fromEntries(SECTIONS.map((k) => [k, wanted.includes(k)]))
  const perYear = settings?.yearHeight >= 60 && settings?.yearHeight <= 300 ? Number(settings.yearHeight) : 120

  // ---- the beds, newest at the top
  const beds = (on.experience ? resume.work : []).map((job, i) => {
    const span = spanOf(job, now)
    const years = span ? span.to - span.from : 0
    const rock = ROCKS[i % ROCKS.length]
    return { ...job, i, id: `bed-${i + 1}`, rock, span, years, projects: [], when: period(job.startDate, job.endDate) }
  })
  for (const b of beds) {
    if (!b.span) b.when = b.endDate ? `until ${year(b.endDate)}` : ''
    const whole = Math.round(b.years)
    b.length = !b.span ? '' : b.span.exact ? lasted(b.years) : b.when.includes('–') && whole ? `about ${plural(whole, 'year')}` : ''
    b.trueHeight = Math.round(b.years * perYear)
    // with no dates there is nothing to measure: a lone bed is drawn deep, others at the least thickness
    b.height = Math.max(b.trueHeight, LEAST, !b.span && beds.length === 1 ? 460 : 0)
    b.toScale = Boolean(b.span) && b.trueHeight >= LEAST
    b.ticks = []
    if (b.span) {
      const { from, to } = b.span
      // a year that begins exactly at the top of a bed is marked by the bed above, whose foot it is
      for (let y = Math.ceil(to - 1e-6) - 1; y >= from - 1e-6; y--) b.ticks.push({ year: y, at: Math.min(1, Math.max(0, (to - y) / (to - from))) })
    }
  }

  // ---- fossils go to the bed they share most time with; without a date, or outside every bed, they are loose
  const loose = []
  for (const p of on.projects ? resume.projects : []) {
    const a = p.startDate || p.endDate
    const find = { ...p, when: p.startDate && p.endDate ? period(p.startDate, p.endDate) : year(a) }
    let best = null
    let mid = 0
    if (a) {
      const from = at(a, false).lo
      const last = at(p.endDate || a, true)
      const to = Math.max(last.hi, from + 1 / 12)
      let most = 0
      for (const b of beds) {
        const shared = b.span ? Math.min(to, b.span.to) - Math.max(from, b.span.from) : 0
        if (shared > most + 1e-6) {
          most = shared
          best = b
          mid = (Math.min(to, b.span.to) + Math.max(from, b.span.from)) / 2
        }
      }
    }
    // how far down its bed the middle of a project's own years lies, 0 to 1
    if (best) best.projects.push({ ...find, depth: Math.round(((best.span.to - mid) / best.years) * 1000) / 1000 })
    else loose.push(find)
  }
  let n = 0
  const number = (p) => ({ ...p, n: n++ })
  const split = (list) => ({ fossils: list.slice(0, DRAWN).map(number), others: list.slice(DRAWN) })
  const finds = split(loose)
  for (const b of beds) Object.assign(b, split(b.projects.sort((p, q) => p.depth - q.depth)))

  // ---- how each bed meets the one above it
  beds.forEach((b, i) => {
    const up = beds[i - 1]
    b.contact = { kind: 'plain' }
    if (!up?.span || !b.span) return
    const from = b.span.end.hi
    const to = up.span.start.lo
    const both = Math.min(b.span.end.lo, up.span.end.lo) - Math.max(up.span.start.hi, b.span.start.hi)
    const covered = beds.some((o) => o !== b && o !== up && o.span && o.span.from < to - 0.01 && o.span.to > from + 0.01)
    const sure = b.span.end.exact && up.span.start.exact
    if (to - from >= BREAK - 0.01 && !covered) b.contact = { kind: 'break', text: `Break of ${sure ? '' : 'at least '}${lasted(to - from)}` }
    else if (both >= BREAK - 0.01) b.contact = { kind: 'overlap', text: `Laid down together for ${sure ? '' : 'at least '}${lasted(both)}` }
  })

  // ---- the basement
  const education = (on.education ? resume.education : []).map((e) => ({
    ...e,
    title: [e.studyType, e.area].filter(Boolean).join(' in ') || e.institution,
    where: e.studyType || e.area ? e.institution : '',
    when: e.startDate ? (e.endDate ? period(e.startDate, e.endDate) : `from ${year(e.startDate)}`) : year(e.endDate),
  }))
  let baseContact = { kind: 'plain' }
  if (education.length && beds.length && beds.every((b) => b.span) && education.every((e) => e.endDate)) {
    const ends = education.map((e) => at(e.endDate, true))
    const last = Math.max(...ends.map((e) => e.hi))
    const first = Math.min(...beds.map((b) => b.span.start.lo))
    const sure = ends.every((e) => e.exact) && beds.every((b) => b.span.start.exact)
    if (first - last >= BREAK - 0.01) baseContact = { kind: 'break', text: `Break of ${sure ? '' : 'at least '}${lasted(first - last)}` }
  }

  // ---- the range chart. One group of many keywords says nothing as one bar, so its keywords become the bars.
  let groups = on.skills ? resume.skills : []
  if (groups.length === 1 && groups[0].keywords.length > 1) groups = groups[0].keywords.map((name) => ({ name, keywords: [] }))
  const texts = beds.map(pieces)
  const given = settings?.ranges && typeof settings.ranges === 'object' ? settings.ranges : {}
  const skills = groups.map((g, k) => {
    const said = Array.isArray(given[g.name]) ? given[g.name].map((x) => String(x).toLowerCase()) : null
    const used = beds
      .filter((b, i) => (said ? said.includes(b.name.toLowerCase()) || said.includes(b.position.toLowerCase()) : [g.name, ...g.keywords].some((w) => mentions(w, texts[i]))))
      .map((b) => b.i)
    let range = ''
    if (beds.length) {
      if (!used.length) range = 'Listed, but not named in any post'
      else {
        const dated = used.map((i) => beds[i]).filter((b) => b.span)
        const first = dated.length === used.length ? Math.floor(Math.min(...dated.map((b) => b.span.from)) + 1e-6) : ''
        const open = dated.some((b) => !b.endDate)
        const last = open ? 'now' : dated.length ? Math.max(...dated.map((b) => +year(b.endDate))) : ''
        range = `Used in ${spell(used.length)} post${used.length === 1 ? '' : 's'}${first ? (first === last ? `, in ${first}` : `, from ${first} to ${last}`) : ''}`
      }
    }
    return { ...g, id: `skill-${k + 1}`, used, range }
  })
  const bars = beds.length ? [...skills.filter((s) => s.used.length), ...skills.filter((s) => !s.used.length)].slice(0, BARS) : []

  // in the key, many skills that no post names and that have nothing more to say share one line
  const quiet = beds.length ? skills.filter((s) => !s.used.length && !s.keywords.length) : []
  const legend = quiet.length > 2 ? [...skills.filter((s) => !quiet.includes(s)), { ...quiet[0], name: quiet.map((s) => s.name).join(', ') }] : skills

  // ---- words
  const about = on.about ? basics.summary : ''
  const lead = firstSentence(about)
  const rest = paragraphs(about.slice(lead.length))
  const notes = !on.notes
    ? []
    : [
        ['Why I do it', extras.why],
        ['How I work', extras.how],
        ['Away from work', extras.outside || resume.interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')).join(', ')],
        ['The next layer', extras.next],
      ]
        .map(([title, text]) => ({ title, text: paragraphs(text) }))
        .filter((x) => x.text.length)
  if (on.notes && extras.sideProject.name) {
    const { name, description, url } = extras.sideProject
    notes.push({ title: 'On the side', name, url, text: paragraphs(description) })
  }
  const links = !on.contact
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const colors = {}
  for (const k of ['paper', 'ink', 'sandstone', 'shale', 'clay', 'bedrock']) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  return {
    name: basics.name,
    word: Math.max(4, ...basics.name.split(/[\s-]+/).map((w) => (UNSPACED.test(w) ? 0 : [...w].length))),
    label: [basics.label, place(basics.location)].filter(Boolean),
    lead,
    rest,
    beds,
    finds,
    education,
    baseContact,
    skills,
    legend,
    bars,
    notes,
    links,
    colors,
    perYear,
    rtl: isRtl([basics.name, basics.label, basics.summary].join(' ')),
    jumps: [
      ...beds.map((b) => ({ href: `#${b.id}`, text: b.when || b.name, years: Boolean(b.when), title: [b.position, b.name].filter(Boolean).join(', ') })),
      education.length > 0 && { href: '#basement', text: 'Basement', title: 'Education' },
      { href: '#key', text: 'Key', title: links.length ? 'Key and contact' : 'Key' },
    ].filter(Boolean),
  }
}
