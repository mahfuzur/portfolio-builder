// From a résumé to a puzzle: which words can be answers, how each is clued, and the story behind it.
// Clues are plain descriptions. The setter's own words are used wherever there are any.
import { paragraphs, period, place as placeName, plainUrl, year } from '../../lib/format'
import { BLANK, candidates, squares, words } from './letters'
import { hash, place } from './place'

export const SECTIONS = ['work', 'place', 'projects', 'skills', 'education', 'about', 'contact']
const STORY = 90 // words
const JOBS = 8

const lower = (t) => (/^\p{Lu}[^\p{Lu}]*$/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t)
const stop = (t) => (/[.!?…。！？؟।]["”’)]?$/.test(t) ? t : `${t}.`)
export const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
const sentences = (t) => (String(t).match(/[^.!?。！？।]+(?:[.!?。！？।]+(?!\s|$)[^.!?。！？।]+)*[.!?。！？।]*["”’)]*/gu) || []).map((x) => x.trim()).filter(Boolean)
const count = (t) => t.split(/\s+/).filter(Boolean).length
const since = (x) => (x.startDate && !x.endDate ? `since ${year(x.startDate)}` : period(x.startDate, x.endDate))
// years stay on one line, and in their own order inside right-to-left text
const years = (t) => t.replace(/(\d{4})–(\d{4}|now)/g, '\u2066$1\u2060–\u2060$2\u2069')
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

// the first clause of a sentence, short enough for a clue
function brief(text, max = 74) {
  const one = sentences(text)[0] || ''
  const cut = one.search(/[,;:]\s/)
  const t = (cut >= 24 && cut <= max ? one.slice(0, cut) : one).replace(/[.。।]$/, '')
  if (t.length <= max) return t
  const at = t.lastIndexOf(' ', max)
  return `${t.slice(0, at > 20 ? at : max)}…`
}

// blanks the answer's own words out of a text, so a clue never holds its answer
function hide(text, taken) {
  if (!taken.length) return text
  const gone = new Set(taken)
  let out = ''
  let at = 0
  for (const w of words(text)) {
    if (!gone.has(w.cells.join(''))) continue
    out += text.slice(at, w.start) + BLANK
    at = w.end
  }
  return out + text.slice(at)
}

// the first 90 words are the story; anything longer waits under "Read on"
function hold(blocks) {
  const text = []
  const more = []
  let n = 0
  for (const b of blocks.filter(Boolean)) {
    const fits = []
    const over = []
    for (const x of sentences(b)) {
      if (!over.length && !more.length && (n + count(x) <= STORY || !n)) {
        fits.push(x)
        n += count(x)
      } else over.push(x)
    }
    if (fits.length) text.push(fits.join(' '))
    if (over.length) more.push(over.join(' '))
  }
  return { text, more }
}

// where a skill's word turns up in the setter's own sentences
const VAGUE = /^(desig|space|proje|manag|devel|gener|syste|worki|servi|produ|strat|skill|exper|profe|team|people|other)/
function mentions(name, sources) {
  const roots = words(name)
    .map((w) => w.text.toLowerCase())
    .filter((w) => (w.length > 4 && !VAGUE.test(w)) || /\d|^[^a-z]+$/.test(w) || (words(name).length === 1 && w.length > 1))
    .map((w) => (w.length > 5 ? w.replace(/(ings?|ers?|ed|es|s)$/, '') : w))
  if (!roots.length) return []
  const hit = (text) => words(text).some((w) => roots.some((r) => (r.length > 4 ? w.text.toLowerCase().startsWith(r) : w.text.toLowerCase() === r)))
  const out = []
  for (const s of sources) {
    const line = s.lines.find(hit)
    if (line) out.push(`${s.name}: “${stop(line)}”`)
    else if (s.tags?.some(hit)) out.push(`Also part of ${stop(s.name)}`)
  }
  return out.slice(0, 3)
}

function collect(resume, on) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const pool = []
  const freq = {}
  for (const n of [...work, ...projects].map((x) => x.name)) for (const w of new Set(words(n).map((x) => x.text.toLowerCase()))) freq[w] = (freq[w] || 0) + 1
  const add = (item) => {
    item.cands = candidates(item.name, freq)
    pool.push(item)
  }

  const sources = [
    ...work.map((w) => ({ name: w.name, lines: [...sentences(w.summary), ...w.highlights] })),
    ...projects.map((p) => ({ name: p.name, lines: [...sentences(p.description), ...p.highlights], tags: p.keywords })),
    { name: 'How the setter works', lines: sentences(extras.how) },
  ]

  if (on.has('work'))
    work.forEach((w, i) => {
      const when = since(w)
      add({
        of: `work${i}`,
        kind: 'work',
        name: w.name,
        weight: i < JOBS ? 12 - i * 0.2 : 0,
        must: i < JOBS,
        dir: 'a',
        clue: (rest) =>
          rest
            ? [w.position ? `${w.position} at ${rest}` : `Employer: ${rest}`, when].filter(Boolean).join(', ')
            : [`The setter’s employer${when ? `${when.startsWith('since') ? ' ' : ', '}${when}` : ''}`, w.position && `as ${lower(w.position)}`].filter(Boolean).join(', '),
        story: {
          title: w.name,
          meta: years([w.position, period(w.startDate, w.endDate)].filter(Boolean).join(', ')),
          ...hold([w.summary && stop(w.summary), w.highlights.map(stop).join(' ')]),
          link: w.url,
        },
      })
    })

  const { city, region } = basics.location
  const where = placeName(basics.location)
  if (on.has('place') && (city || region)) {
    const from = sources.flatMap((s) => {
      const line = city && s.lines.find((x) => x.includes(city))
      return line ? [`${s.name}: “${stop(line)}”`] : []
    })
    const side = extras.sideProject
    if (city && side.description.includes(city)) from.push(`${side.name}: “${stop(side.description)}”`)
    const story = { title: where, meta: basics.label, ...hold(from.length ? from.slice(0, 2) : ['This is where to find the setter.']), link: '' }
    if (city) add({ of: 'place', kind: 'place', name: city, weight: 7, dir: 'a', clue: (rest) => `The setter’s town${rest ? `: ${rest}` : ''}`, story })
    if (region) add({ of: 'place', kind: 'place', name: region, weight: 1.5, filler: Boolean(city), dir: 'a', clue: (rest) => `The region the setter lives in${rest ? `: ${rest}` : ''}`, story })
  }

  if (on.has('projects')) {
    const all = [...projects.map((p) => ({ ...p, side: false })), ...(extras.sideProject.name ? [{ ...extras.sideProject, highlights: [], keywords: [], side: true }] : [])]
    all.forEach((p, i) => {
      const when = period(p.startDate, p.startDate && !p.endDate ? p.startDate : p.endDate)
      add({
        of: `project${i}`,
        kind: 'projects',
        name: p.name,
        weight: Math.max((p.side ? 9 : 11.5) - i * 0.7, 4),
        dir: 'd',
        clue: (rest, taken) => {
          const about = brief(p.description)
          const what = about ? hide(about, taken) : [p.side ? 'A side project' : 'A project', when].filter(Boolean).join(', ')
          return rest ? `${rest}: ${/^(A|An|The) [\p{Ll}\d]/u.test(what) ? what[0].toLowerCase() + what.slice(1) : what}` : what
        },
        story: {
          title: p.name,
          meta: years([p.side && 'Side project', when, p.keywords.join(', ')].filter(Boolean).join('. ')),
          ...hold([p.description && stop(p.description), p.highlights.map(stop).join(' ')]),
          link: p.url,
        },
      })
    })
  }

  if (on.has('education'))
    education.forEach((e, i) => {
      const after = e.endDate && [...work].reverse().find((w) => w.startDate && year(w.startDate) >= year(e.endDate))
      const when = period(e.startDate, e.endDate)
      const story = {
        title: degree(e) || e.institution,
        meta: years([degree(e) && e.institution, when].filter(Boolean).join(', ')),
        ...hold([after && `The first post after it: ${[lower(after.position), after.name].filter(Boolean).join(' at ')}, ${since(after)}.`]),
        link: e.url,
      }
      if (e.area)
        add({
          of: `school${i}`,
          kind: 'education',
          name: e.area,
          weight: 6.5 - i,
          dir: '',
          clue: (rest) => [e.studyType ? (rest ? `${e.studyType} in ${rest}` : `Subject of the setter’s ${e.studyType}`) : rest ? `Studied: ${rest}` : 'What the setter studied', when].filter(Boolean).join(', '),
          story,
        })
      add({
        of: `school${i}`,
        kind: 'education',
        name: e.institution,
        weight: e.area ? 4 - i : 6 - i,
        dir: '',
        clue: (rest) => [rest ? `Place of study: ${rest}` : 'Where the setter studied', when].filter(Boolean).join(', '),
        story,
      })
    })

  if (on.has('skills'))
    skills.forEach((g, gi) => {
      const names = g.keywords.length ? g.keywords : [g.name]
      names.forEach((name, i) => {
        const group = g.keywords.length ? g.name : ''
        const others = names.filter((x) => x !== name).map(lower)
        add({
          of: `skill${gi}.${i}`,
          kind: 'skills',
          name,
          group: gi,
          weight: Math.max(5 - i * 0.15 - gi * 0.1, 2),
          dir: '',
          clue: (rest, taken, isPlaced) => {
            const under = group && !hide(group, taken).includes(BLANK) ? `Skill, under ${group}` : 'Skill'
            if (rest) return `${under}: ${lower(rest)}`
            const beside = others.filter((x) => !isPlaced(x)).slice(0, 2)
            return beside.length ? `${under}, with ${listOf(beside)}` : under === 'Skill' ? 'One of the setter’s skills' : under
          },
          story: {
            title: name,
            meta: group && group !== name ? `Skill, under ${group}` : 'Skill',
            ...hold([others.length ? `Listed with ${listOf(others.slice(0, 5))}.` : '', ...mentions(name, sources)]),
            link: '',
          },
        })
      })
    })

  // Words that only go in when the rest are too few to cross well.
  if (on.has('projects')) {
    const seen = new Set()
    projects.forEach((p) =>
      p.keywords.forEach((k) => {
        if (seen.has(k.toLowerCase())) return
        seen.add(k.toLowerCase())
        const has = projects.filter((q) => q.keywords.some((x) => x.toLowerCase() === k.toLowerCase()))
        add({
          of: `theme:${k}`,
          kind: 'theme',
          name: k,
          weight: 1.2,
          filler: true,
          dir: '',
          clue: (rest) => `A thread in the setter’s projects${rest ? `: ${lower(rest)}` : ''}`,
          story: { title: k, meta: 'Runs through the projects', ...hold([`Found in ${listOf(has.map((q) => q.name))}.`]), link: '' },
        })
      })
    )
  }
  const post = work[0]?.position || basics.label
  if (on.has('work') && post)
    add({
      of: 'post',
      kind: 'post',
      name: post,
      weight: 3,
      filler: true,
      dir: '',
      clue: (rest) => (rest ? `The setter’s job: ${lower(rest)}` : 'The setter’s job'),
      story: work[0] ? pool.find((p) => p.of === 'work0').story : { title: post, meta: '', text: [], more: [], link: '' },
    })
  if (on.has('about'))
    interests.forEach((x) =>
      add({
        of: `interest:${x.name}`,
        kind: 'interest',
        name: x.name,
        weight: 1,
        filler: true,
        dir: '',
        clue: (rest) => `Away from work${rest ? `: ${lower(rest)}` : ', one of the setter’s pastimes'}`,
        story: { title: x.name, meta: 'Away from work', ...hold([x.keywords.length ? stop(listOf(x.keywords)) : '', extras.outside]), link: '' },
      })
    )
  return pool
}

// With hardly anything to go on, a long name goes in word by word, as "part of 1 Across".
function split(pool) {
  const out = []
  for (const item of pool) {
    const own = words(item.name)
    if (item.kind !== 'work' || own.length < 2) {
      out.push(item)
      continue
    }
    const singles = candidates(item.name).filter((c) => c.from === c.to)
    singles.forEach((c, n) => out.push({ ...item, cands: [{ ...c, w: 1 }], weight: n ? 5 - n * 0.1 : 10, dir: '', part: n ? c.from : 0, lead: n === 0 }))
    if (!singles.length) out.push(item)
  }
  return out
}

const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']

export function makePuzzle(resume, settings, saved) {
  const chosen = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = new Set(chosen)
  const pool = collect(resume, on)

  const usable = pool.filter((p) => p.weight > 0 && p.cands.length)
  const main = usable.filter((p) => !p.filler)
  let ready = main.length < 13 ? usable : main
  if (ready.length < 5) ready = split(ready)
  let size = ready.length < 5 ? 9 : 13
  if (size === 9 && !ready.every((p) => p.cands.some((c) => c.cells.length <= 9))) size = 13

  const want = Number(settings?.answers)
  const most = Number.isInteger(want) && want >= 1 && want <= 24 ? want : 16
  const key = String(hash(JSON.stringify([size, most, ready.map((p) => p.cands.map((c) => c.cells.join('')))])))
  const spots = saved?.key === key ? saved.spots : place(ready, size, most)

  // number the squares, left to right and top to bottom
  const cells = new Array(size * size).fill(null)
  const entries = spots.map((x) => {
    const item = ready[x.p]
    const cand = item.cands[x.c]
    const step = x.d === 'a' ? 1 : size
    const at = cand.cells.map((_, n) => x.row * size + x.col + n * step)
    return { item, cand, d: x.d, at, answer: cand.cells }
  })
  entries.sort((a, b) => (a.d === b.d ? a.at[0] - b.at[0] : a.d === 'a' ? -1 : 1))
  entries.forEach((e, n) => {
    e.id = n
    e.at.forEach((k, i) => {
      cells[k] = cells[k] || { ch: e.answer[i], num: 0, a: -1, d: -1 }
      cells[k][e.d] = n
    })
  })
  let num = 0
  cells.forEach((c, k) => {
    if (c && entries.some((e) => e.at[0] === k)) c.num = ++num
  })
  const placed = new Set(entries.map((e) => e.answer.join('')))
  const isPlaced = (name) => words(name).some((w) => placed.has(w.cells.join(''))) || placed.has(squares(name).join(''))
  for (const e of entries) {
    e.num = cells[e.at[0]].num
    e.label = `${e.num} ${e.d === 'a' ? 'Across' : 'Down'}`
    e.crosses = e.at.map((k) => cells[k][e.d === 'a' ? 'd' : 'a']).filter((n) => n >= 0)
  }
  for (const e of entries) {
    const { item, cand } = e
    const taken = words(item.name).slice(cand.from, cand.to + 1).map((w) => w.cells.join(''))
    const lead = item.part > 0 && entries.find((x) => x.item.lead && x.item.of === item.of)
    e.clue = lead ? `The ${NTH[item.part] || 'last'} word of the name that starts at ${lead.label}` : item.clue(cand.rest, taken, isPlaced)
    e.clue = years(e.clue)
    e.lengths = cand.lengths.join(',')
    const job = item.kind === 'post' && entries.find((x) => x.item.of === 'work0')
    e.story = job ? { ...item.story, title: item.name, meta: '', text: [`The post held at ${job.label}.`], more: [], link: '' } : item.story
    e.school = item.kind === 'education'
  }

  // what did not fit is listed under "Also", and opens the same way
  const covered = new Set(entries.map((e) => e.item.of))
  const also = []
  const groups = new Map()
  for (const p of pool) {
    if (covered.has(p.of) || p.filler) continue
    covered.add(p.of)
    if (p.kind !== 'skills') also.push({ kind: p.kind, story: p.story })
    else if (groups.has(p.group)) groups.get(p.group).push(p)
    else groups.set(p.group, [p])
  }
  for (const [g, list] of groups) {
    const name = resume.skills[g].name
    also.push({
      kind: 'skills',
      story: list.length === 1 ? list[0].story : { title: name, meta: `${list.length} more skills`, ...hold([stop(listOf(list.map((p) => p.name)))]), link: '' },
    })
  }

  // the pencilled-in answer: short, and near the top of its list so its story is seen
  let starter = -1
  let low = Infinity
  for (const e of entries) {
    const rank = entries.filter((x) => x.d === e.d && x.id < e.id).length
    const v = e.answer.length * 1.4 + rank * 1.6 + (e.d === 'd' ? 1 : 0) + (e.story.text.length ? 0 : 6) + (e.item.part ? 4 : 0)
    if (v < low) [low, starter] = [v, e.id]
  }

  const { basics, extras, interests } = resume
  const say = (t) => paragraphs(t)
  const note = typeof settings?.note === 'string' && settings.note.trim()
  const first = sentences(basics.summary)[0] || ''
  return {
    size,
    cells,
    entries,
    also,
    starter,
    saved: { key, spots },
    label: basics.label,
    note: note || (first.length <= 150 ? first : brief(first, 130)) || (entries.length ? 'Every answer is a word from the setter’s working life.' : ''),
    about: on.has('about')
      ? [
          ...say(basics.summary).map((t) => ['', t]),
          ...say(extras.why).map((t, i) => [i ? '' : 'Why', t]),
          ...say(extras.how).map((t, i) => [i ? '' : 'How', t]),
          ...(say(extras.outside).length ? say(extras.outside) : interests.length ? [stop(listOf(interests.map((x) => x.name)))] : []).map((t, i) => [i ? '' : 'Outside work', t]),
          ...say(extras.next).map((t, i) => [i ? '' : 'Next', t]),
        ]
      : [],
    contact: on.has('contact')
      ? [
          basics.email && ['Email', basics.email, `mailto:${basics.email}`],
          basics.url && ['Website', plainUrl(basics.url), basics.url],
          ...basics.profiles.map((p) => [p.network || 'Profile', plainUrl(p.url), p.url]),
        ].filter(Boolean)
      : [],
    // the other side of the sheet, showing through
    behind: [...say(basics.summary), ...say(extras.why), ...resume.work.flatMap((w) => [w.summary, ...w.highlights]), ...resume.projects.map((p) => p.description)].filter(Boolean),
  }
}
