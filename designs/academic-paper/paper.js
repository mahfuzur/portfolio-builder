// Turns a résumé into a paper: numbered sections, notes, references, figures and one table.
// Text is a list of pieces: plain strings, and small objects the page turns into marks:
//   { note }  { cite }  { fig }  { star }     a mark that opens beside its line
//   { sec }   { table }                       a plain link to a place in the paper
//   { i }     { b }  { url, text }            italics, bold, an outside link
// Notes and references are numbered in the order they are first read.
import { host, paragraphs, place, plainUrl } from '../../lib/format'
import { andList, closed, count, cut, duration, find, names, overlaps, span, stop, titleCase, upper, when, wordCount } from './words'

export const PARTS = ['introduction', 'background', 'methods', 'skills', 'education', 'discussion', 'figures', 'references']
const ABSTRACT = 150 // words

export function buildPaper(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (k) => wanted.includes(k)
  const side = extras.sideProject.name ? extras.sideProject : null
  const jobs = on('background') ? work : []
  const made = on('methods') ? projects : []
  const schools = on('education') ? education : []
  const families = on('skills') ? skills : []
  const talk = on('discussion')

  // --- numbers that have to be known before the text is written ---
  const table = families.length > 0
  const outside = extras.outside || interests.length > 0
  const discussion = talk && Boolean(side || outside || extras.next || (extras.how && !made.length))
  const loneSkills = table && !made.length && !jobs.length
  const pages = on('references') ? [basics.url && { url: basics.url }, ...basics.profiles].filter(Boolean) : []

  const shows = [...schools, ...jobs, ...made].filter((x) => x.startDate || x.endDate)
  const fig1 = on('figures') && shows.length >= 2 && jobs.length + made.length > 0
  const used = skillUse(families, jobs, made)
  const fig2 = on('figures') && used.links.length >= 2
  const figures = [fig1 && 'time', fig2 && 'skills'].filter(Boolean)
  const figNo = (k) => figures.indexOf(k) + 1

  const range = yearRange([...schools, ...jobs, ...made])
  const working = yearRange([...jobs, ...made])
  const tally = [jobs.length && count(jobs.length, 'position'), made.length && count(made.length, 'project')].filter(Boolean)
  const [abstractText, closing, overflow] = abstract(basics, jobs, made, tally, working)

  const body = [jobs.length && 'background', made.length && 'methods', loneSkills && 'skills', discussion && 'discussion'].filter(Boolean)
  const intro = on('introduction') && Boolean(overflow || extras.why || pages.length || body.length > 1)
  const order = [intro && 'introduction', ...body].filter(Boolean)
  const no = (k) => order.indexOf(k) + 1

  const approach = made.length && extras.how ? 1 : 0
  const jobId = (i) => `ap-position-${i + 1}`
  const jobNo = (i) => `${no('background')}.${i + 1}`
  const madeId = (i) => `ap-project-${i + 1}`
  const madeNo = (i) => `${no('methods')}.${i + 1 + approach}`
  const secRef = (id, number) => ({ sec: id, text: `Section\u00a0${number}` })

  // --- marks ---
  const notes = []
  const refs = []
  const byUrl = new Map()
  let marks = 0
  const mark = (piece) => ({ ...piece, id: `ap-m${++marks}` })
  const note = (pieces, at) => {
    const m = mark({ note: notes.length + 1 })
    notes.push({ n: m.note, back: m.id, at, pieces })
    return m
  }
  const source = (url, title, kind, date = '') => {
    if (url && !byUrl.has(url)) byUrl.set(url, { url, title, kind, when: date, cited: [] })
    return url
  }
  const cite = (urls, at) => {
    const m = mark({ cite: [] })
    for (const url of urls) {
      const r = byUrl.get(url)
      if (!r.n) r.n = refs.push(r)
      r.cited.push({ id: m.id, at })
      m.cite.push(r.n)
    }
    return m
  }
  const fig = (k) => mark({ fig: figNo(k) })

  if (on('references')) {
    made.forEach((p) => source(p.url, p.name, 'Project record', span(p.startDate, p.endDate)))
    if (side && talk) source(side.url, side.name, 'Side project')
    jobs.forEach((w) => source(w.url, w.name, 'Employer', span(w.startDate, w.endDate)))
    schools.forEach((e) => source(e.url, e.institution, 'Place of study', span(e.startDate, e.endDate)))
    if (basics.url) source(basics.url, basics.name, 'Author’s website')
    basics.profiles.forEach((p) => source(p.url, basics.name, [p.network || host(p.url), p.username].filter(Boolean).join(', ')))
  }
  const known = [...byUrl.values()].filter((r) => r.title !== basics.name && r.title.length > 3)

  // A text from the résumé. Where it names something that has a source, the source follows the name.
  const prose = (text, at, own = '') => {
    const hits = known
      .filter((r) => r.url !== own)
      .map((r) => ({ r, i: find(text, r.title) }))
      .filter((h) => h.i >= 0)
      .sort((a, b) => a.i - b.i)
    const out = []
    let from = 0
    for (const { r, i } of hits) {
      if (i < from) continue
      const to = i + r.title.length
      out.push(text.slice(from, to), '\u00a0', cite([r.url], at))
      from = to
    }
    return [...out, text.slice(from)].filter(Boolean)
  }
  // A mark set at the end of a sentence, before its full stop when it is a citation.
  const endCite = (pieces, urls, at) => {
    const list = urls.filter((u) => byUrl.has(u))
    if (!list.length) return pieces
    const last = pieces[pieces.length - 1]
    const point = typeof last === 'string' && last.match(/[.。]$/)
    if (!point) return [...pieces, '\u00a0', cite(list, at)]
    return [...pieces.slice(0, -1), last.slice(0, -1), '\u00a0', cite(list, at), point[0]]
  }

  // --- the first page ---
  const contact = [
    basics.email && { label: 'Email', text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
  ].filter(Boolean)
  const star = contact.length ? mark({ star: true }) : null

  const own = String(settings?.title || '').trim()
  const now = work[0] && !work[0].endDate ? work[0].name : ''
  const history = received(jobs, schools)
  const front = {
    title: own || title(basics, jobs, made, families, tally, working),
    affiliation: [own && basics.label, now, place(basics.location)].filter(Boolean).join(', '),
    dates: history && [history.line, note(history.note, 'the dates')],
    tally: [...tally.map((t, i) => ({ t, n: i ? made.length : jobs.length || made.length }))].map(({ t, n }) => t.replace(/^\S+/, n)),
    abstract: abstractText,
    closing,
    keywords: keywords(made, families),
  }
  if (schools.length) {
    const said = schools.map((e) => {
      const what = [closed([e.studyType, e.area].filter(Boolean).join(' in ')), span(e.startDate, e.endDate)].filter(Boolean).join(', ')
      return endCite([e.institution + (what ? ` (${what})` : '')], [e.url], 'the author note')
    })
    front.authorNote = [`${basics.name} studied at `, ...said.flatMap((s, i) => (i ? [i === said.length - 1 ? ', and at ' : ', ', ...s] : s)), '.']
  }

  // --- the sections ---
  const sections = []
  const p = (pieces, lead) => ({ type: 'p', pieces, lead })

  if (intro) {
    const at = String(no('introduction'))
    const blocks = [...paragraphs(overflow), ...paragraphs(extras.why)].map((t) => p(prose(t, at)))
    if (pages.length) {
      const kinds = [basics.url && 'website', ...basics.profiles.map((x) => x.network || host(x.url))].filter(Boolean)
      blocks.push(p(endCite([`More by the author is online (${kinds.join(', ')}).`], [...new Set(pages.map((x) => x.url))], at)))
    }
    const plan = []
    if (jobs.length) {
      plan.push(secRef('ap-background', no('background')), ` sets out ${count(jobs.length, 'position')}`)
      if (fig1) plan.push(', drawn to scale in ', fig('time'))
      plan.push('. ')
    }
    if (made.length) {
      const full = made.some((x) => x.highlights.length && x.description)
      plan.push(secRef('ap-methods', no('methods')), ` reports ${count(made.length, 'project')}${full ? (made.length > 1 ? ', with the aim, approach and findings of each' : ', with its aim, approach and findings') : ''}. `)
    }
    if (table) {
      plan.push({ table: 1 }, ' lists the skills behind the work')
      if (fig2) plan.push(', and ', fig('skills'), ' joins those skills to the entries that name them')
      plan.push('. ')
    }
    if (discussion) {
      const about = [extras.how && !made.length && 'method', side && 'a side project', outside && 'life outside the work', extras.next && 'what comes next'].filter(Boolean)
      plan.push(secRef('ap-discussion', no('discussion')), ` turns to ${andList(about)}.`)
    }
    if (body.length > 1) blocks.push(p(plan))
    sections.push({ id: 'ap-introduction', no: at, title: 'Introduction', blocks, subs: [] })
  }

  const skillBlocks = (at) => [
    p([{ table: 1 }, ` groups the author’s skills into ${count(families.length, 'family', 'families')}.`, ...(fig2 ? [' ', fig('skills'), ' joins each skill that a project or position names to that entry.'] : [])]),
    { type: 'table', at },
    ...(fig2 ? [{ type: 'fig', n: figNo('skills') }] : []),
  ]

  if (jobs.length) {
    const at = String(no('background'))
    const head = fig1
      ? [`The author has held ${count(jobs.length, 'position')}${jobs.length > 1 ? ', given here with the newest first' : ''}. `, fig('time'), ` places ${jobs.length > 1 ? 'them' : 'it'} in time.`]
      : [`The author has held ${count(jobs.length, 'position')}${jobs.length > 1 ? ', given here with the newest first' : ''}.`]
    const subs = jobs.map((w, i) => {
      const here = jobNo(i)
      const line = [{ i: [closed(w.position), span(w.startDate, w.endDate)].filter(Boolean).join(', ') }]
      const inTime = made.map((x, k) => overlaps(x, w) && k).filter((k) => k !== false)
      const held = duration(w)
      const about = []
      if (held) about.push(`Held for ${held}. `)
      if (inTime.length) {
        about.push(`Its dates overlap ${inTime.length > 1 ? 'those of ' : 'those of '}`)
        inTime.forEach((k, j) => about.push(j ? (j === inTime.length - 1 ? ' and ' : ', ') : '', `${made[k].name} (`, secRef(madeId(k), madeNo(k)), ')'))
        about.push('.')
      }
      const hasLine = Boolean(line[0].i)
      let first = hasLine ? endCite([...line, '.'], [w.url], here) : []
      if (hasLine && about.length) first = [...first, note(about, here)]
      const blocks = hasLine ? [{ type: 'p', pieces: first, line: true }] : []
      paragraphs(w.summary).forEach((t) => blocks.push(p(prose(t, here, w.url))))
      if (w.highlights.length === 1) blocks.push(p(prose(stop(w.highlights[0]), here, w.url)))
      else if (w.highlights.length) blocks.push({ type: 'list', items: w.highlights.map((t) => prose(stop(t), here, w.url)) })
      return { id: jobId(i), no: here, title: w.name, blocks }
    })
    if (table && !made.length) subs.push({ id: 'ap-skills', no: `${at}.${jobs.length + 1}`, title: 'Skills', blocks: skillBlocks(at) })
    sections.push({ id: 'ap-background', no: at, title: 'Background', blocks: [p(head), ...(fig1 ? [{ type: 'fig', n: 1 }] : [])], subs })
  }

  if (made.length) {
    const at = String(no('methods'))
    const subs = []
    if (approach) subs.push({ id: 'ap-approach', no: `${at}.1`, title: 'General approach', blocks: paragraphs(extras.how).map((t) => p(prose(t, `${at}.1`))) })
    made.forEach((x, i) => {
      const here = madeNo(i)
      const dates = span(x.startDate, x.endDate)
      const inTime = jobs.map((w, k) => overlaps(x, w) && k).filter((k) => k !== false)
      const parts = []
      const aim = paragraphs(x.description)
      aim.forEach((t, k) => parts.push([k ? '' : 'Aim.', k ? prose(t, here, x.url) : endCite(prose(stop(t), here, x.url), [x.url], here)]))
      const how = []
      if (x.keywords.length) how.push(`${closed(x.keywords.join('; '))}. `)
      if (dates) how.push(`${/^until/.test(dates) ? 'Carried on' : /to/.test(dates) ? 'Carried out from' : 'Carried out in'} ${dates}.`)
      if (inTime.length) {
        const about = [`These dates overlap the ${inTime.length > 1 ? 'positions' : 'position'} at `]
        inTime.forEach((k, j) => about.push(j ? (j === inTime.length - 1 ? ' and ' : ', ') : '', `${jobs[k].name} (`, secRef(jobId(k), jobNo(k)), ')'))
        how.push(note([...about, '.'], here))
      }
      if (how.length) parts.push(['Approach.', aim.length ? how : endCite(how, [x.url], here)])
      if (x.highlights.length) {
        const found = x.highlights.flatMap((t, k) => [k ? ' ' : '', ...prose(stop(t), here, x.url)])
        parts.push([x.highlights.length > 1 ? 'Findings.' : 'Finding.', found])
      }
      if (!parts.length && x.url) parts.push(['', endCite(['The project has a page of its own.'], [x.url], here)])
      const lone = parts.length === aim.length
      subs.push({ id: madeId(i), no: here, title: x.name, blocks: parts.map(([lead, pieces]) => p(pieces, lone ? '' : lead)) })
    })
    if (table) subs.push({ id: 'ap-skills', no: `${at}.${made.length + approach + 1}`, title: 'Skills', blocks: skillBlocks(at) })
    const head = `${upper(count(made.length, 'project'))} ${made.length > 1 ? 'are' : 'is'} reported${made.length > 1 ? ', in the order the author gives them' : ''}.`
    sections.push({ id: 'ap-methods', no: at, title: 'Methods and results', blocks: [p([head]), ...(fig1 && !jobs.length ? [{ type: 'fig', n: 1 }] : [])], subs })
  }

  if (loneSkills) sections.push({ id: 'ap-skills', no: String(no('skills')), title: 'Skills', blocks: skillBlocks(String(no('skills'))), subs: [] })

  if (discussion) {
    const at = String(no('discussion'))
    const blocks = []
    const add = (lead, texts) => texts.forEach((pieces, i) => blocks.push(p(pieces, i ? '' : lead)))
    if (extras.how && !made.length) add('Approach.', paragraphs(extras.how).map((t) => prose(t, at)))
    if (side) {
      const about = paragraphs(side.description)
      const texts = about.length ? about.map((t, i) => (i ? prose(t, at, side.url) : [{ i: stop(side.name) }, ' ', ...prose(stop(t), at, side.url)])) : [[{ i: stop(side.name) }]]
      texts[0] = endCite(texts[0], [side.url], at)
      add('Side project.', texts)
    }
    if (outside) {
      const given = interests.map((x) => x.name + (x.keywords.length ? ` (${x.keywords.join(', ')})` : '')).join('; ')
      const texts = extras.outside ? paragraphs(extras.outside).map((t) => prose(t, at)) : [[stop(given)]]
      if (extras.outside && given) texts[texts.length - 1] = [...texts[texts.length - 1], note([stop(`Interests as the author lists them: ${given}`)], at)]
      add('Outside the work.', texts)
    }
    if (extras.next) add('Further work.', paragraphs(extras.next).map((t) => prose(t, at)))
    sections.push({ id: 'ap-discussion', no: at, title: 'Discussion', blocks, subs: [] })
  }

  if (refs.length) sections.push({ id: 'ap-references', no: String(order.length + 1), title: 'References', blocks: [{ type: 'refs' }], subs: [] })
  if (notes.length) sections.push({ id: 'ap-notes', no: '', title: 'Notes', blocks: [{ type: 'notes' }], subs: [] })
  if (contact.length) sections.push({ id: 'ap-correspondence', no: '', title: 'Correspondence', blocks: [{ type: 'contact' }], subs: [] })
  front.tally = [...front.tally, refs.length && `${refs.length} reference${refs.length > 1 ? 's' : ''}`].filter(Boolean)

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    front,
    star,
    contact,
    marked: marks > 0,
    sections,
    notes,
    refs,
    figures,
    time: fig1 && { schools: dated(schools), jobs: dated(jobs), projects: dated(made) },
    use: used,
    families: families.map((f, i) => ({
      name: f.name,
      keywords: f.keywords,
      where: used.places.filter((x) => used.links.some((l) => l.family === i && l.place === x.key)).map((x) => ({ name: x.name, sec: x.key[0] === 'j' ? jobId(x.i) : madeId(x.i), no: x.key[0] === 'j' ? jobNo(x.i) : madeNo(x.i) })),
    })),
    range,
  }
}

// In the figure the oldest stands first.
const dated = (list) =>
  list
    .filter((x) => x.startDate || x.endDate)
    .map((x) => ({ name: x.name || x.institution, start: x.startDate || x.endDate, end: x.endDate, text: span(x.startDate, x.endDate) }))
    .sort((a, b) => a.start.localeCompare(b.start))

function yearRange(list) {
  const all = list.flatMap((x) => [x.startDate, x.endDate]).filter(Boolean).map((d) => d.slice(0, 4)).sort()
  if (!all.length) return null
  const open = list.some((x) => x.startDate && !x.endDate)
  return { from: all[0], to: open ? 'the present' : all[all.length - 1], one: !open && all[0] === all[all.length - 1] }
}

// Which skills the text of a project or position names. Nothing is guessed: the words have to be there.
function skillUse(families, jobs, projects) {
  const words = (x) => [x.name, x.position, x.description, x.summary, ...x.highlights, ...(x.keywords || [])].filter(Boolean).join('\n')
  const places = [...projects.map((x, i) => ({ key: `p${i}`, i, name: x.name, text: words(x) })), ...jobs.map((x, i) => ({ key: `j${i}`, i, name: x.name, text: words(x) }))]
  const links = []
  families.forEach((f, family) => {
    for (const skill of f.keywords.length ? f.keywords : [f.name]) for (const x of places) if (names(x.text, skill)) links.push({ family, group: f.name, skill, place: x.key })
  })
  return { links, places: places.filter((x) => links.some((l) => l.place === x.key)).map(({ key, i, name }) => ({ key, i, name })) }
}

function keywords(projects, families) {
  const all = projects.some((x) => x.keywords.length) ? projects.flatMap((x) => x.keywords) : families.flatMap((f) => (f.keywords.length ? f.keywords.slice(0, 2) : [f.name]))
  const tally = new Map()
  for (const k of all) tally.set(k, (tally.get(k) || 0) + 1)
  return [...tally].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 6)
}

// "Waterfront, Ecology and Public Space in the Work of One Landscape Architect, 2013 to the Present"
function title(basics, jobs, projects, families, tally, range) {
  const who = closed(basics.label || jobs[0]?.position || '')
  const topics = keywords(projects, families).filter((k) => k.length <= 26).slice(0, 3)
  const about = topics.length > 1 ? andList(topics) : tally.length && jobs.length + projects.length > 1 ? upper(andList(tally)) : ''
  const years = range && !range.one ? `, ${range.from} to ${range.to.replace('present', 'Present')}` : range ? `, ${range.from}` : ''
  if (about && who) return titleCase(`${about} in the work of one ${who}`) + years
  if (about) return titleCase(`${about} by one author`) + years
  if (who) return titleCase(`the work of one ${who}`) + (jobs.length + projects.length ? ': A Case Study' : '')
  return 'A Short Account of One Author'
}

function abstract(basics, jobs, projects, tally, range) {
  const years = range && !range.one ? `, from ${range.from} to ${range.to}` : ''
  const only = jobs.length === 1 && !projects.length ? jobs[0] : null
  const told = only ? `one position, ${only.position ? `${only.position} at ` : 'at '}${only.name}` : andList(tally)
  if (!basics.summary) {
    const who = [basics.name, basics.label, place(basics.location)].filter(Boolean).join(', ')
    return [stop(told ? `This paper concerns ${who}, and reports ${told}${years}` : `This paper concerns ${who}`), '', '']
  }
  const close = told ? stop(`This paper reports ${told}${years}`) : ''
  const [first, rest] = cut(basics.summary.replace(/\s+/g, ' '), ABSTRACT - wordCount(close))
  return [stop(first), close, rest]
}

// Received, revised, accepted: the first dated entry, each new position, the newest position.
function received(jobs, schools) {
  const all = [...jobs, ...schools].filter((x) => x.startDate).sort((a, b) => a.startDate.localeCompare(b.startDate))
  if (!all.length) return null
  const first = all[0]
  const later = all.filter((x) => x !== first && jobs.includes(x))
  const newest = later[later.length - 1]
  const between = later.slice(0, -1)
  const name = (x) => x.institution || x.name
  const line = [`Received ${when(first.startDate)}`]
  const say = [`The dates are the author’s own. Received: the first dated entry, at ${name(first)}. `]
  if (between.length) {
    line.push(`revised ${between.length < 3 ? andList(between.map((x) => when(x.startDate))) : `${count(between.length, 'time')}`}`)
    say.push(`Revised: the start of ${between.length > 1 ? 'each later position' : `the position at ${name(between[0])}`}. `)
  }
  if (newest) {
    line.push(`accepted ${when(newest.startDate)}`)
    say.push(`Accepted: the start of the newest position, at ${name(newest)}.`)
  }
  return { line: line.join('; '), note: say }
}
