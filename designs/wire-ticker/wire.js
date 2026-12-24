// Turns a résumé into a roll of dispatches. Nothing here touches the page.
//
// A dispatch is { id, rank, kind, slug, dateline, takes, link, year, age }.
// A take is a list of paragraphs; a paragraph is { intro, lead, href, rank, bits, by, quote }.
// `bits` are the sentences (or the skills) that `by` puts between: a take is cut between two bits.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { BARE, WORDS, fill } from './words'

export const SECTIONS = ['profile', 'next', 'skills', 'work', 'projects', 'education', 'notes', 'contact']
const TAKE = 60 // words in one dispatch before the copy goes on as an add
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']
const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/gu

// The direction most of a text's letters run in. Not the first letter's: a line may open with a date.
export function direction(text) {
  const rtl = (text.match(new RegExp(RTL.source, 'g')) || []).length
  const all = (text.match(/\p{L}/gu) || []).length
  return all ? (rtl * 2 > all ? 'rtl' : 'ltr') : undefined
}

const month = (date) => {
  const [y, m] = date.split('-')
  return m ? `${MONTHS[m - 1]} ${y}` : y
}
// two characters of a script written without spaces count as one word
const count = (t) => t.replace(WIDE, '').split(/\s+/).filter(Boolean).length + Math.ceil((t.match(WIDE) || []).length / 2)
// a full stop, when a sentence was left without one, in the scripts that end one with a dot
const dot = (t) => (/[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hebrew}\p{Script=Arabic}\d)"'’”%]$/u.test(t) ? `${t}.` : t)
const FIRST_PERSON = /\b(I|I['’]\w+|[Mm]y|[Ww]e|[Oo]ur)\b/

// "I worked in St. Orrin. Then I left." is two sentences, not three.
function sentences(text) {
  const out = []
  for (const s of text.split(/(?<=[.!?])\s+|(?<=[。！？])/).filter(Boolean)) {
    const before = out[out.length - 1]
    if (before && /(^|\s)\p{Lu}[\p{L}.]{0,2}\.$/u.test(before)) out[out.length - 1] = `${before} ${s}`
    else out.push(s)
  }
  return out
}
// The first two words of a name, or all of a short one: "Kiln Yard Pocket Park" -> "Kiln Yard".
function short(name) {
  const words = name.split(/\s+/)
  const real = words.filter((w) => /[\p{L}\p{N}]/u.test(w))
  if (real.length <= 3) return name
  const upto = words.indexOf(real[1])
  return words.slice(0, upto + 1).join(' ').replace(/[,;:]$/, '')
}

function served(start, end) {
  if (!/-\d/.test(start) || !/-\d/.test(end)) return ''
  const at = (d) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7))
  const months = at(end) - at(start)
  const [n, unit] = months >= 12 ? [Math.floor(months / 12), 'year'] : [months, 'month']
  return n > 0 ? `${NUMBERS[n] || n} ${unit}${n > 1 ? 's' : ''}` : ''
}

// Paragraphs into takes of sixty words, cut between two bits.
function takes(paras) {
  const out = [[]]
  let used = 0
  for (const p of paras) {
    let into = null
    const lead = p.lead ? count(p.lead) : 0
    const bits = p.bits.flatMap((b) => {
      const words = b.split(/\s+/)
      if (words.length <= TAKE) return [b]
      const cut = []
      while (words.length) cut.push(words.splice(0, TAKE).join(' '))
      return cut
    })
    if (!bits.length) bits.push('')
    for (const bit of bits) {
      const n = count(bit) + (into ? 0 : lead)
      if (used && used + n > TAKE) {
        out.push([])
        used = 0
        if (into) out[out.length - 1].push((into = { ...p, intro: '', lead: '', rank: '', bits: [] }))
      }
      if (!into) out[out.length - 1].push((into = { ...p, bits: [] }))
      if (bit) into.bits.push(bit)
      used += n
    }
  }
  return out
}

export function makeWire(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS)
  const sample = `${basics.name} ${basics.summary.slice(0, 60)}`
  const rtl = RTL.test(sample)
  const w = { ...WORDS, ...(rtl ? BARE : {}) }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in WORDS && typeof v === 'string') w[k] = v
  const places = settings?.places && typeof settings.places === 'object' ? settings.places : {}
  const placeOf = (name) => (Object.hasOwn(places, name) && typeof places[name] === 'string' ? places[name] : '')
  const here = place(basics.location)

  // the person's own words are quoted when they are in the first person
  const copy = (text) => paragraphs(text).map((t) => ({ bits: sentences(dot(t.replace(/\s+/g, ' '))), by: ' ', quote: FIRST_PERSON.test(t) }))
  const facts = (list) => ({ bits: list.filter(Boolean).map(dot), by: ' ' })
  // a name the slug already gives in full is not printed twice
  const longer = (name) => (short(name) === name ? '' : name)
  const dateline = (...parts) => parts.filter(Boolean).join(', ')
  const full = (paras) => paras.filter((p) => p.bits.length || p.lead)

  // every dated or undated thing that happened
  const news = []
  if (on.has('work'))
    work.forEach((j, i) => {
      const who = { name: basics.name, post: j.position, title: short(j.name) }
      const start = j.startDate || ''
      const over = Boolean(j.endDate)
      const from = placeOf(j.name)
      const outcome = facts(j.highlights)
      news.push({
        item: j,
        order: i,
        step: 0,
        key: start,
        rank: 'bulletin',
        kind: w.post,
        slug: fill(w.joins, who),
        name: j.name,
        dateline: dateline(j.name, from, start && month(start)),
        paras: full([
          facts([fill(j.position ? w.begins : w.beginsBare, who)]),
          ...copy(j.summary),
          ...(over && start ? [] : [outcome]),
          facts([!over && start ? w.still : '']),
        ]),
      })
      if (over)
        news.push({
          item: j,
          order: i,
          step: 1,
          key: j.endDate < start ? start : j.endDate,
          rank: 'routine',
          kind: w.postEnds,
          slug: fill(w.leaves, who),
          name: j.name,
          dateline: dateline(j.name, from, month(j.endDate)),
          paras: full([facts([fill(!j.position ? w.endsBare : served(start, j.endDate) ? w.endsAfter : w.ends, { ...who, time: served(start, j.endDate) })]), ...(start ? [outcome] : [])]),
          // a job with only an end date sends one dispatch
          drop: !start,
        })
    })
  // with only an end date the job is news on the day it ended
  for (const n of news.filter((x) => x.drop)) {
    const begin = news.find((x) => x.item === n.item && x.step === 0)
    begin.key = n.key
    begin.dateline = n.dateline
    begin.slug = n.slug
    begin.kind = n.kind
    begin.paras = full([...n.paras, ...begin.paras.slice(1)])
  }
  if (on.has('projects'))
    projects.forEach((p, i) => {
      const result = p.highlights.length ? p.highlights[p.highlights.length - 1] : ''
      const date = p.endDate || p.startDate
      news.push({
        item: p,
        order: i,
        step: 2,
        // a project dated only by its year is reported when that year is over
        key: date && date.length === 4 ? `${date}-99` : date,
        rank: 'urgent',
        kind: w.project,
        slug: short(p.name),
        name: p.name,
        dateline: dateline(longer(p.name), placeOf(p.name), period(p.startDate, p.endDate)),
        paras: full([...copy(p.description), facts(p.highlights.slice(0, -1)), { bits: p.keywords, by: ' / ' }, facts([result])]),
      })
    })
  if (on.has('education'))
    education.forEach((e, i) =>
      news.push({
        item: e,
        order: i,
        step: 3,
        key: e.startDate || e.endDate,
        rank: 'routine',
        kind: w.school,
        slug: short(e.institution),
        name: e.institution,
        old: true,
        dateline: dateline(longer(e.institution), placeOf(e.institution), period(e.startDate, e.endDate)),
        paras: full([facts([[e.studyType, e.area].filter(Boolean).join(', ')])]),
      })
    )
  const events = news.filter((n) => !n.drop)

  // one flash at most, and only when the person names it
  const pick = typeof settings?.flash === 'string' ? settings.flash.trim().toLowerCase() : ''
  const flash = pick && events.find((n) => n.name.toLowerCase() === pick)
  if (flash) flash.rank = 'flash'

  const dated = events
    .filter((n) => n.key)
    .sort((a, b) => (a.key !== b.key ? (a.key < b.key ? 1 : -1) : a.step > 1 || b.step > 1 ? b.step - a.step || a.order - b.order : a.order - b.order || b.step - a.step))
  let undated = events.filter((n) => !n.key)

  const finish = (n) => ({ ...n, year: year(n.key), takes: takes(n.paras), link: n.item?.url && !(n.step === 1) ? n.item.url : '' })
  const latest = dated.length ? [finish(dated[0])] : []
  const past = dated.slice(1).map(finish)
  if (latest[0]) latest[0].top = true

  // standing copy: true today, so it is filed from where the person is now
  const own = sentences(paragraphs(basics.summary)[0]?.replace(/\s+/g, ' ') || '')
  const intro = own.length ? dot(own[0]) : ''
  const standing = []
  const file = (slug, kind, paras, more) => {
    const kept = full(paras)
    if (kept.length) standing.push({ rank: 'routine', kind, slug, dateline: here, takes: takes(kept), link: '', year: '', ...more })
  }
  if (on.has('profile')) {
    const rest = paragraphs(basics.summary).slice(1).join('\n\n')
    file(w.profile, w.background, [...copy(own.slice(1).join(' ')), ...copy(rest), ...copy(extras.why)])
  }
  if (on.has('next')) file(w.next, w.background, copy(extras.next))
  if (on.has('skills')) {
    const groups = skills.filter((k) => k.keywords.length)
    const alone = skills.filter((k) => !k.keywords.length).map((k) => k.name)
    file(w.skills, w.advisory, [...groups.map((k) => ({ lead: `${k.name}:`, bits: k.keywords, by: ' / ' })), { bits: alone, by: ' / ' }])
  }

  const foot = []
  const alone = undated.length === 1 ? undated : undated.filter((n) => n.rank === 'flash')
  foot.push(...alone.map(finish))
  undated = undated.filter((n) => !alone.includes(n))
  if (undated.length) {
    const paras = undated.flatMap((n) => {
      const [first, ...rest] = n.paras.length ? n.paras : [{ bits: [], by: ' ' }]
      return [{ ...first, lead: `${n.name}.`, href: n.item.url, rank: n.rank === 'routine' ? '' : n.rank }, ...rest]
    })
    foot.push({ rank: 'routine', kind: w.advisory, slug: w.undated, dateline: fill(w.undatedLine, { n: undated.length }), takes: takes(paras), link: '', year: '' })
  }
  if (on.has('notes')) {
    const lead = (text, paras) => paras.map((p, i) => (i || !text ? p : { ...p, lead: text }))
    const side = extras.sideProject
    const away = extras.outside ? copy(extras.outside) : interests.length ? [{ bits: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')), by: ' / ' }] : []
    const paras = full([
      ...lead(w.how, copy(extras.how)),
      ...lead(w.outside, away),
      ...(side.name ? [{ intro: w.side, lead: `${side.name}.`, href: side.url, bits: side.description ? sentences(dot(side.description)) : [], by: ' ' }] : []),
    ])
    if (paras.length) foot.push({ rank: 'routine', kind: w.background, slug: w.notes, dateline: here, takes: takes(paras), link: '', year: '' })
  }

  // With nothing dated, the first dispatch there is gets to be the latest news.
  const all = [...latest, ...standing, ...past, ...foot]
  const years = all.filter((d) => d.year).map((d) => Number(d.year))
  const [newest, oldest] = [Math.max(...years), Math.min(...years)]
  all.forEach((d, i) => {
    d.no = String(all.length - i).padStart(3, '0')
    d.id = `nr-${d.no}`
    // the ink fades with the years
    d.age = d.old ? 1 : d.year && newest > oldest ? (0.7 * (newest - Number(d.year))) / (newest - oldest) : 0
  })
  // dispatches of one year stand together beside its number
  const groups = []
  for (const d of all) {
    const last = groups[groups.length - 1]
    if (last && last.year === d.year) last.items.push(d)
    else groups.push({ year: d.year, items: [d] })
  }

  const tally = ['flash', 'bulletin', 'urgent', 'routine']
    .map((r) => [r, all.filter((d) => d.rank === r).length + (r === 'routine' ? 0 : undated.filter((n) => n.rank === r).length)])
    .filter(([, n]) => n)

  const contact = on.has('contact')
    ? [
        basics.email && [w.email, basics.email, `mailto:${basics.email}`],
        basics.url && [w.website, plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  return { name: basics.name, role: [basics.label, here].filter(Boolean), intro, groups, total: all.length, tally, contact, rtl, w }
}
