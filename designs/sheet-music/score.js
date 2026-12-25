// From a résumé to a score: which movements there are, what is sung in each bar, and the programme notes.
import { host, paragraphs, period as span, place, plainUrl, year } from '../../lib/format.js'
import { BAR, cadence, develop, keyOf, KEYS, setText, silent } from './music.js'
import { isRtl, words } from './text.js'

export const PARTS = ['about', 'education', 'work', 'projects', 'skills', 'coda', 'contact']
const LONGEST = 160 // bars in the whole strip, before the earliest movements are cut short
const ROMAN = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
const roman = (n) => {
  let out = ''
  for (const [v, s] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], ...ROMAN]) while (n >= v) [out, n] = [out + s, n - v]
  return out
}
const letter = (i) => (i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26))
// years that stay on one line
const period = (a, b) => span(a, b).replace('–', '\u2060–\u2060')
// lines that each end like a sentence
const sentences = (list) => list.filter(Boolean).map((x) => (/[.!?…。！？؟:;]['"”’)]*$/.test(x) ? x : `${x}.`)).join(' ')
const join = (list, by = ', ') => list.filter(Boolean).join(by)

// The longer somebody stayed, the slower the movement. A job that goes on has no length yet: it is taken
// up to the latest date in the résumé, and is never among the two fastest.
const TEMPI = [[1, 'Presto', 152], [2, 'Vivace', 138], [3, 'Allegro', 126], [5, 'Allegretto', 112], [8, 'Moderato', 100], [99, 'Andante', 88]]
const months = (d) => (d ? Number(d.slice(0, 4)) * 12 + (Number(d.slice(5, 7)) || 1) - 1 : null)
function tempo(entry, latest) {
  const from = months(entry.startDate)
  if (from === null) return ['Tempo giusto', 108]
  const years = Math.max(entry.endDate ? 0 : 2, ((months(entry.endDate) ?? latest) - from) / 12)
  return TEMPI.find(([most]) => years < most).slice(1)
}

// Résumés list the newest first. A score starts at the beginning.
const oldest = (list) => {
  const up = [...list].reverse()
  return up.every((x) => x.startDate) ? up.sort((a, b) => a.startDate.localeCompare(b.startDate)) : up
}

// A break between two jobs that the dates themselves show.
function gapBefore(jobs, i) {
  const past = jobs.slice(0, i)
  const next = jobs[i].startDate
  if (!i || !next || past.some((j) => !j.endDate)) return null
  const end = past.map((j) => j.endDate).sort().pop()
  const exact = end.length > 4 && next.length > 4
  const open = exact ? months(next) - months(end) > 3 : Number(year(next)) - Number(year(end)) > 1
  return open ? { from: end, to: next } : null
}

export function compose(resume, settings) {
  const s = settings && typeof settings === 'object' ? settings : {}
  const shown = Array.isArray(s.sections) ? PARTS.filter((p) => s.sections.includes(p)) : PARTS
  const on = (p) => shown.includes(p)
  const loud = new Set((Array.isArray(s.loud) ? s.loud : []).filter((x) => typeof x === 'string').map((x) => x.trim().toLowerCase()))
  const isLoud = (name) => loud.has(name.toLowerCase())
  const { basics, extras } = resume
  const jobs = on('work') ? oldest(resume.work) : []
  const projects = on('projects') ? oldest(resume.projects) : []
  const schools = on('education') ? oldest(resume.education) : []
  const skills = on('skills') ? resume.skills : []
  const side = on('coda') && extras.sideProject.name ? extras.sideProject : null
  const two = projects.length > 0 && jobs.length > 0
  const key = KEYS[s.key] ? s.key : keyOf(basics.name)
  const pace = Number(s.pace) >= 0.5 && Number(s.pace) <= 2 ? Number(s.pace) : 1
  const latest = Math.max(0, ...[...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [months(x.startDate) || 0, months(x.endDate) || 0]))

  const parts = []
  let letters = 0
  let id = 0
  const block = (b) => ({ id: id++, paras: [], points: [], tags: [], ...b })
  const add = (part) => parts.push({ blocks: [], phrases: [], numeral: '', title: '', sub: '', ...part })

  // Lays phrases one after another on a stave: each gets the bars its text needs, or its share of what there is.
  function lay(phrases, most) {
    let want = phrases.map((p) => setText(p.text, p.most || most, p.loud).length)
    while (want.reduce((a, b) => a + b, 0) > most && Math.max(...want) > 1) {
      const i = want.lastIndexOf(Math.max(...want))
      want = want.map((n, k) => (k === i ? n - 1 : n))
    }
    const bars = []
    const laid = phrases.map((p, i) => {
      const from = bars.length
      bars.push(...setText(p.text, want[i], p.loud))
      return { ...p, text: undefined, from, to: bars.length }
    })
    return { bars, laid }
  }

  // Puts the two staves together, works the upper one out to length and closes with the home chord.
  function movement(upper, lower, { least = 4, most = 12, late = 1, close = true, ...part }) {
    const room = most - (close ? 1 : 0)
    const up = lay(upper, Math.max(room, upper.length))
    const low = lay(lower, Math.max(room - late, lower.length))
    const n = Math.max(up.bars.length, low.bars.length ? low.bars.length + late : 0, least - (close ? 1 : 0))
    const top = up.bars.length ? [...up.bars, ...develop(up.bars, n - up.bars.length)] : Array.from({ length: n }, silent)
    const bottom = Array.from({ length: n }, (_, i) => low.bars[i - late] || silent())
    const bars = top.map((b, i) => (two ? { upper: b, lower: bottom[i] } : { upper: b }))
    if (close) bars.push(two ? { upper: cadence(true), lower: cadence(false) } : { upper: cadence(true) })
    const last = up.laid[up.laid.length - 1]
    if (last) last.to = bars.length
    return {
      ...part,
      bars,
      phrases: [...up.laid.map((p) => ({ ...p, stave: 'upper' })), ...low.laid.map((p) => ({ ...p, stave: 'lower', from: p.from + late, to: p.to + late }))],
    }
  }

  // ---- the introduction: always four bars
  const about = on('about')
  const opening = (about && basics.summary) || (about && basics.label) || basics.name
  const summary = about ? paragraphs(basics.summary) : []
  const hello = block({ title: basics.label && about ? basics.label : '', lead: true, paras: summary })
  const introBlocks = [hello]
  if (about && extras.why) introBlocks.push(block({ title: 'Why', paras: paragraphs(extras.why) }))
  if (skills.length) introBlocks.push(block({ title: 'Instruments', groups: skills }))
  add({
    ...movement([{ text: opening, block: hello.id }], [], { least: 4, most: 4, close: false }),
    kind: 'intro',
    title: 'Introduction',
    tempo: ['Moderato', 104],
    heading: basics.name,
    blocks: introBlocks,
  })

  // ---- the prelude: studies
  if (schools.length) {
    const blocks = []
    const upper = []
    const lower = []
    const each = Math.max(1, Math.min(4, Math.floor(11 / schools.length)))
    for (const e of schools) {
      const degree = join([e.studyType, e.area], /[a-z]/i.test(e.area) ? ' in ' : ', ')
      const b = block({ title: degree || e.institution, at: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url, loud: isLoud(e.institution) })
      blocks.push(b)
      const more = { block: b.id, loud: b.loud, most: each }
      if (two) {
        upper.push({ ...more, text: e.institution })
        lower.push({ ...more, text: degree })
      } else upper.push({ ...more, text: join([degree, e.institution], ' ') })
    }
    const one = schools.length === 1
    add({
      ...movement(upper, lower, { least: 4, most: Math.max(8, schools.length + 1), late: 0 }),
      kind: 'prelude',
      title: 'Prelude',
      sub: one ? blocks[0].title : '',
      at: one ? join([blocks[0].at, blocks[0].when], ', ') : join([year(schools[0].startDate || schools[0].endDate), year(schools[schools.length - 1].endDate)].filter((y, i, a) => a.indexOf(y) === i), '\u2060–\u2060'),
      loud: blocks.some((b) => b.loud),
      tempo: ['Andante', 92],
      blocks,
    })
  }

  // ---- the jobs, each with the projects that began while it lasted
  const projectBlock = (p) =>
    block({ letter: letter(letters++), title: p.name, when: period(p.startDate, p.endDate), paras: paragraphs(p.description), points: p.highlights, tags: p.keywords, url: p.url, loud: isLoud(p.name) })
  const phraseOf = (p, b, most) => ({ text: p.description ? sentences([p.name, p.description]) : p.name, block: b.id, letter: b.letter, name: p.name, loud: b.loud, most })
  const under = jobs.map(() => [])
  projects.forEach((p, i) => {
    let at = -1
    if (p.startDate) jobs.forEach((j, k) => j.startDate && j.startDate.slice(0, p.startDate.length) <= p.startDate && (at = k))
    if (at < 0) at = p.startDate && jobs.some((j) => j.startDate) ? 0 : Math.floor((i * jobs.length) / projects.length)
    if (jobs.length) under[at].push(p)
  })
  const own = jobs.map((job, i) => {
    const title = job.position || job.name
    const b = block({ title: job.position ? job.name : '', when: '', paras: paragraphs(job.summary), points: job.highlights, url: job.url, loud: isLoud(job.name) })
    return { job, title, b, below: under[i].map((p) => [p, projectBlock(p)]) }
  })
  const cast = own.map(({ job, title, b, below }, i) => (short) => {
    const name = join([job.position, job.name], ' ')
    const text = short || !(job.summary || job.highlights.length) ? name : sentences([job.summary, ...job.highlights])
    const alone = jobs.length === 1
    return {
      ...movement(
        [{ text, block: b.id, loud: b.loud }],
        below.map(([p, pb]) => (short ? { ...phraseOf(p, pb, 1), text: p.name } : phraseOf(p, pb))),
        short ? { least: 4, most: Math.max(4, below.length + 2) } : { least: alone ? 16 : jobs.length > 4 ? 4 : 8, most: alone ? 16 : Math.max(12, below.length + 2) }
      ),
      kind: 'job',
      numeral: roman(i + 1),
      title,
      at: join([job.position ? job.name : '', period(job.startDate, job.endDate)], ', '),
      loud: b.loud,
      tempo: tempo(job, latest),
      blocks: [b, ...below.map(([, pb]) => pb)],
    }
  })
  let played = cast.map((c) => c(false))
  const rest = 4 + (parts[1]?.bars.length || 0) + 12
  for (let i = 0; i < cast.length - 1 && rest + played.reduce((n, p) => n + p.bars.length, 0) > LONGEST; i++) played[i] = cast[i](true)
  played.forEach((p, i) => {
    const gap = gapBefore(jobs, i)
    if (gap) {
      add({
        kind: 'pause',
        title: 'A pause',
        at: period(gap.from, gap.to),
        tempo: ['', 72],
        bars: [two ? { upper: silent(), lower: silent(), pause: true } : { upper: silent(), pause: true }],
        blocks: [block({ paras: [] })],
      })
    }
    add(p)
  })

  // ---- projects of somebody without jobs sing on the one stave
  if (projects.length && !jobs.length) {
    const list = projects.map((p) => [p, projectBlock(p)])
    add({
      ...movement(list.map(([p, b]) => phraseOf(p, b, 4)), [], { least: 4, most: Math.max(12, Math.min(48, list.length * 4)) }),
      kind: 'works',
      numeral: roman(1),
      title: 'Projects',
      tempo: ['Allegretto', 112],
      blocks: list.map(([, b]) => b),
    })
  }

  // ---- the coda: what a résumé has no place for
  if (on('coda')) {
    const outside = extras.outside || join(resume.interests.map((x) => x.name))
    const items = [['How I work', extras.how], ['Away from work', outside], ['Next', extras.next]].filter(([, t]) => t)
    const blocks = items.map(([title, text]) => block({ title, paras: paragraphs(text) }))
    const upper = items.map(([, text], i) => ({ text, block: blocks[i].id, most: 4 }))
    const lower = []
    if (side) {
      const b = block({ letter: letter(letters++), title: side.name, note: 'Side project', paras: paragraphs(side.description), url: side.url, loud: isLoud(side.name) })
      blocks.push(b)
      ;(two ? lower : upper).push({ text: side.description ? sentences([side.name, side.description]) : side.name, block: b.id, letter: b.letter, name: side.name, loud: b.loud, most: 6 })
    }
    if (blocks.length) add({ ...movement(upper, lower, { least: 4, most: 12, late: upper.length && lower.length ? 1 : 0 }), kind: 'coda', title: 'Coda', tempo: ['Più mosso', 120], blocks })
  }

  // ---- after the last double bar
  const links = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  const where = on('contact') ? place(basics.location) : ''
  const dated = [...jobs, ...projects, ...schools]
  const first = dated.map((x) => year(x.startDate) || year(x.endDate)).filter(Boolean).sort()[0]
  const now = dated.some((x) => x.startDate && !x.endDate)
  const end = now ? 'now' : dated.map((x) => year(x.endDate) || year(x.startDate)).filter(Boolean).sort().pop()
  const date = links.length || where ? join([first, end !== first && end], '\u2060–\u2060') : ''

  // number the bars, and let each know its movement
  const bars = []
  parts.forEach((p, n) => {
    p.start = bars.length
    p.bpm = Math.round(p.tempo[1] * pace)
    p.bars.forEach((b, i) => bars.push({ ...b, part: n, first: i === 0, last: i === p.bars.length - 1 }))
    p.phrases = p.phrases.map((f) => ({ ...f, from: f.from + p.start, to: f.to + p.start }))
  })
  // dynamics are only written where they change
  const level = { upper: '', lower: '' }
  const mark = (stave, isF, soft) => {
    const next = isF ? 'f' : soft
    if (level[stave] === next || (!level[stave] && stave === 'lower' && !isF)) return ''
    level[stave] = next
    return next
  }
  for (const p of parts) {
    if (p.kind === 'pause') continue
    p.dynamic = mark('upper', p.loud, 'mp')
    for (const f of p.phrases) if (f.stave === 'lower' || f.letter) f.dynamic = mark(f.stave, f.loud, 'mp')
  }

  const sentence = summary[0]?.match(/^.+?[.!?。！？؟](?=\s|$)/su)?.[0] || summary[0] || ''
  return {
    name: basics.name,
    dedication: about ? (words(sentence).length > 34 ? basics.label : sentence || basics.label) : '',
    label: about ? basics.label : '',
    rtl: isRtl(basics.summary || resume.work[0]?.position || basics.name),
    key,
    keyName: `${key === 'Bb' ? 'B flat' : key} major`,
    named: key !== s.key, // the key was chosen by the name
    two,
    skills,
    parts,
    bars,
    end: links.length || where ? { links, where, date } : null,
  }
}

// For checking: what is wrong with the music, if anything. Each stave of each bar must add up to four beats.
export function faults(score) {
  const out = []
  score.bars.forEach((b, i) => {
    for (const stave of score.two ? ['upper', 'lower'] : ['upper']) {
      let at = 0
      for (const n of b[stave].notes) {
        if (n.at !== at) out.push(`bar ${i + 1} ${stave}: a note at ${n.at}, expected ${at}`)
        if (![1, 2, 4, 6, 8, 12, 16].includes(n.len)) out.push(`bar ${i + 1} ${stave}: a length of ${n.len}`)
        if (n.degs?.some((d) => !(d >= 0 && d < 5))) out.push(`bar ${i + 1} ${stave}: a pitch outside the scale`)
        at += n.len
      }
      if (at !== BAR) out.push(`bar ${i + 1} ${stave}: ${at} of ${BAR}`)
    }
  })
  return out
}
