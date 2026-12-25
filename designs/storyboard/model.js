// Turns a résumé into sheets of shots. Nothing here is drawn, and nothing is made up: every note is the
// résumé's own words, cut where a sentence or a clause ends.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { hash } from './pen'
import { pick, SHOTS } from './shots'

const WORDS = 20 // what the ruled lines under a frame hold
const PER_SHEET = 6
const JOBS = 9 // jobs with a sheet of their own, before the earlier ones go on a stack
export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim()
const CJK = /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/g
// words, counting two and a half signs of a script without spaces as one
const count = (t) => {
  const wide = (t.match(CJK) || []).length
  return Math.ceil(wide / 2.5) + t.replace(CJK, ' ').split(' ').filter(Boolean).length
}

// A text as notes of at most twenty words: whole sentences where they fit, then clauses, then a plain cut.
export function notes(text) {
  const out = []
  let open = ''
  const add = (piece) => {
    if (open && count(open) + count(piece) <= WORDS) open += (/[\u3002\uff01\uff1f\uff0c\u3001]$/.test(open) ? '' : ' ') + piece
    else {
      if (open) out.push(open)
      open = piece
    }
  }
  for (const para of paragraphs(text)) {
    for (const s of clean(para).split(/(?<=[.!?…؟।])\s+|(?<=[。！？])/).filter(Boolean)) {
      if (count(s) <= WORDS) add(s)
      else {
        for (const c of s.split(/(?<=[,;:،])\s+|(?<=[，、；：])|\s(?=[–—]\s)/)) {
          if (count(c) <= WORDS) {
            add(c)
            continue
          }
          // no clause to cut at
          const words = c.split(' ')
          if (words.length > 1) for (let i = 0; i < words.length; i += WORDS) add(words.slice(i, i + WORDS).join(' ') + (i + WORDS < words.length ? ' …' : ''))
          else for (let i = 0; i < c.length; i += 50) add(c.slice(i, i + 50))
        }
      }
    }
    if (open) out.push(open)
    open = ''
  }
  return out
}

// right-to-left when most of the letters are
const isRtl = (t) => {
  const r = (t.match(/[\u0590-\u08ff\ufb1d-\ufefc]/g) || []).length
  return r > 20 ? r > t.length * 0.35 : r > t.replace(/[^\p{L}]/gu, '').length / 2
}

const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase()
const named = (text, name) => clean(name).length > 3 && clean(text).toLowerCase().includes(clean(name).toLowerCase())
const months = (d, end) => {
  if (!d) return end ? 1e6 : null
  const [y, m] = d.split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}
// only a job without an end is still going on; a project or a school with one date gets that one year
const span = (x) => period(x.startDate, x.endDate || x.startDate)
// The job a project was made in: the setting, or a job whose text names it, or the one it shares most time with.
function jobOf(p, work, from) {
  const set = from?.[p.name]
  if (set) {
    const i = work.findIndex((w) => same(w.name, set))
    if (i >= 0) return i
  }
  const said = work.findIndex((w) => named([w.summary, ...w.highlights].join(' '), p.name))
  if (said >= 0) return said
  if (!p.startDate && !p.endDate) return -1
  const a = months(p.startDate || p.endDate)
  const b = months(p.endDate || p.startDate, true)
  let best = -1
  let most = 0
  work.forEach((w, i) => {
    if (!w.startDate) return
    const both = Math.min(b, months(w.endDate, true)) - Math.max(a, months(w.startDate)) + 1
    if (both > most) [best, most] = [i, both]
  })
  return best
}

// ---------- the lettered name ----------
export function nameFrames(name) {
  const words = clean(name).split(' ')
  if (words.length < 3 || [...name].length < 23) return [name]
  // three frames: as even as the words allow
  let best = null
  for (let i = 1; i < words.length - 1; i++)
    for (let j = i + 1; j < words.length; j++) {
      const cut = [words.slice(0, i), words.slice(i, j), words.slice(j)].map((w) => w.join(' '))
      const worst = Math.max(...cut.map((c) => c.length))
      if (!best || worst < best.worst) best = { cut, worst }
    }
  return best.cut
}

export function buildModel(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const own = settings.drawings && typeof settings.drawings === 'object' ? settings.drawings : {}

  const used = {}
  let recent = []
  const sheets = []
  // points: [{ note, tag, shot }]. Longer lists run on to a second sheet.
  const add = (s, points) => {
    const picks = [own[s.name], own[s.head]].flat().filter((k) => SHOTS[k])
    const list = points.length ? points : [{ note: '' }]
    const made = []
    // six to a sheet, but never a last sheet with a single frame left over
    const many = Math.ceil(list.length / PER_SHEET)
    const each = Math.ceil(list.length / many)
    for (let n = 0; n < many; n++) {
      const here = []
      const shots = list.slice(n * each, (n + 1) * each).map((p, i) => {
        const seed = hash(`${s.head}/${s.name}/${n}/${i}/${p.note}`) % 9973
        const shot = p.shot || picks[n * each + i] || pick(p.note, `${s.head || ''} ${s.name || ''} ${s.about || ''}`, { used, near: [...here, ...recent.slice(-2)], first: i === 0 && n === 0, seed })
        here.push(shot)
        used[shot] = (used[shot] || 0) + 1
        return { note: p.note, tag: p.tag || '', shot, seed, letters: p.letters }
      })
      recent = [...recent, ...here]
      const sheet = { ...s, shots, part: many > 1 ? n + 1 : 0, last: n === many - 1, id: sheets.length }
      sheets.push(sheet)
      made.push(sheet.id)
    }
    return made
  }

  const cells = [] // what hangs on the wall, in order
  const where = place(basics.location)
  const said = notes(basics.summary)
  const why = notes(extras.why)
  const job = work[0]
  const jobLine = job ? [job.position, job.name].filter(Boolean).join(', ') : ''
  const opening = said[0] || basics.label || jobLine

  // ---------- the title sheet ----------
  const row = []
  let told = 1
  const label = opening === basics.label ? '' : basics.label
  let whoNote = label
  if (on('about') && said[1] && count(`${label} ${said[1]}`) <= WORDS) {
    whoNote = label ? `${label}. ${said[1]}` : said[1]
    told = 2
  }
  if (whoNote) row.push({ tag: 'Who', note: whoNote, shot: 'portrait' })
  if (where) row.push({ tag: 'Where', note: where, shot: 'town' })
  if (on('about') && why[0]) row.push({ tag: 'Why', note: why[0], shot: own.why && SHOTS[own.why] ? own.why : undefined })
  add({ kind: 'title', head: basics.name, name: 'title' }, [{ note: opening, shot: 'end', letters: 1 }, ...row])
  cells.push({ kind: 'title', sheets: [0] })

  // ---------- the typed breakdown ----------
  const groups = skills.map((k) => ({ name: k.name, items: k.keywords }))
  if (interests.length) groups.push({ name: 'Interests', items: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')) })
  if (on('skills') && groups.length) cells.push({ kind: 'list', groups })

  // ---------- jobs, with their projects pinned to the corner ----------
  const insert = (p) => {
    const points = [...notes(p.description), ...p.highlights.flatMap(notes)].map((note) => ({ note }))
    return add({ kind: 'insert', head: p.name, name: p.name, sub: '', dates: span(p), about: p.keywords.join(' '), keywords: p.keywords, url: p.url }, points)
  }
  const shown = on('projects') ? projects : []
  const home = on('experience') ? shown.map((p) => jobOf(p, work, settings.from)) : shown.map(() => -1)
  const full = work.length > JOBS + 1 ? JOBS : work.length
  const jobSheets = (w) => {
    const points = [...notes(w.summary), ...w.highlights.flatMap(notes)].map((note) => ({ note }))
    const head = w.position || w.name
    // with nothing more to say, the employer is the note
    const bare = !points.length
    const sub = w.position && !bare ? w.name : ''
    return add({ kind: 'job', head, name: w.name, sub, dates: period(w.startDate, w.endDate), url: w.url, about: '' }, bare ? [{ note: w.position ? w.name : '' }] : points)
  }
  if (on('experience')) {
    work.slice(0, full).forEach((w, i) => {
      const own = jobSheets(w)
      const pinned = shown.filter((_, k) => home[k] === i).flatMap(insert)
      cells.push({ kind: 'job', sheets: own, pinned })
    })
    if (full < work.length) {
      const stack = work.slice(full).flatMap(jobSheets)
      cells.push({ kind: 'stack', sheets: stack, count: work.length - full })
    }
  }
  // projects of the stacked jobs, and those that belong to no job, hang by themselves
  const side = extras.sideProject
  const loose = shown.filter((_, k) => home[k] < 0 || home[k] >= full)
  for (const p of loose) {
    const from = work[home[shown.indexOf(p)]]
    const ids = insert(p)
    if (from) ids.forEach((i) => (sheets[i].sub = from.name))
    cells.push({ kind: 'insert', sheets: ids })
  }
  if (on('projects') && side.name)
    cells.push({ kind: 'insert', sheets: add({ kind: 'insert', tag: 'Side project', head: side.name, name: side.name, sub: '', dates: '', url: side.url, keywords: [] }, notes(side.description).map((note) => ({ note }))) })

  // ---------- more about the person ----------
  if (on('about')) {
    const more = [
      ...said.slice(told).map((note) => ({ note, tag: '' })),
      ...why.slice(1).map((note) => ({ note, tag: 'Why' })),
      ...notes(extras.how).map((note) => ({ note, tag: 'How I work' })),
      ...notes(extras.outside).map((note) => ({ note, tag: 'Outside work' })),
      ...notes(extras.next).map((note) => ({ note, tag: 'What next' })),
    ]
    if (more.length) cells.push({ kind: 'about', sheets: add({ kind: 'about', head: 'About me', name: 'about', sub: '', dates: '' }, more) })
  }

  // ---------- school ----------
  if (on('education') && education.length) {
    const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
    const points =
      education.length === 1
        ? [
            { note: [education[0].institution, span(education[0])].filter(Boolean).join(', '), shot: 'lesson' },
            ...(degree(education[0]) ? [{ note: degree(education[0]) }] : []),
          ]
        : education.map((e) => ({ note: [[e.institution, degree(e)].filter(Boolean).join(': '), span(e)].filter(Boolean).join(', ') }))
    cells.push({ kind: 'school', sheets: add({ kind: 'school', head: 'Flashback', name: 'education', sub: 'Education', dates: '', about: 'school study', url: education.length === 1 ? education[0].url : '' }, points) })
  }

  // ---------- the end ----------
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && links.length) {
    const ids = add({ kind: 'end', head: 'Contact', name: 'contact', sub: '', dates: '', links }, [{ note: '', shot: 'end', letters: 2 }])
    cells.push({ kind: 'end', sheets: ids })
  }

  const all = [basics.name, basics.summary, extras.why, ...work.flatMap((w) => [w.position, w.summary, ...w.highlights])].join(' ')
  return { name: basics.name, frames: nameFrames(basics.name), sheets, cells, rtl: isRtl(all), total: sheets.reduce((n, s) => n + s.shots.length, 0) }
}

export const describe = (x) => (x.letters === 1 ? 'the name lettered in pencil capitals' : SHOTS[x.shot].say)
