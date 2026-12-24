// Turns a résumé into the memos in the pile, and a memo into the sheets it needs.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'story', 'contact']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/

const READER = 'Whoever is reading'

// first and last initial: "Linnea Okafor" -> "LO"
export function initials(name) {
  const words = name.split(/[\s-]+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  const first = (w) => (w.match(/[\p{L}\p{N}]/u) || [''])[0].toLocaleUpperCase()
  if (!words.length) return ''
  return words.length === 1 ? first(words[0]) : first(words[0]) + first(words[words.length - 1])
}

// "I design parks. Most of ..." -> ["I design parks.", "Most of ..."]. "1.2 km" stays whole.
const sentences = (text) =>
  text
    .replace(/([.!?]["'”’)]*)\s+/g, '$1\u0000')
    .replace(/([。！？])/g, '$1\u0000')
    .split('\u0000')
    .map((x) => x.trim())
    .filter(Boolean)

const p = (text) => ({ t: 'p', text })
const points = (list) => list.map((text, i) => ({ t: 'point', n: i + 1, text }))

// The stamp a job or a project gets, from its own dates and nothing else.
function dated(x, done, open) {
  if (x.endDate) return { shape: done === 'Filed' ? 'box' : 'round', word: done, year: year(x.endDate) }
  if (x.startDate) return { shape: 'oval', word: open, year: year(x.startDate), since: true }
  return { shape: 'box', word: 'On file' }
}

export function makeDesk(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const from = basics.name
  const where = place(basics.location)
  const memos = []
  const add = (memo) => memos.push({ from, kind: 'memo', ...memo })

  // The first memo always exists: it carries the name.
  {
    const said = on('about') ? paragraphs(basics.summary) : []
    const [lead, ...restOfFirst] = said.length ? sentences(said[0]) : []
    const outside = on('about') ? paragraphs(extras.outside) : []
    const likes = interests.map((i) => i.name).join(', ')
    const blocks = [{ t: 'lead', text: lead || 'Thank you for stopping at this desk. The papers are in the pile.' }]
    if (outside.length) blocks.push({ t: 'note', text: 'Away from the desk:' }, ...outside.map(p))
    else if (on('about') && likes) blocks.push({ t: 'note', text: 'Away from the desk:' }, p(likes))
    add({ id: 'introduction', kind: 'intro', to: READER, date: 'Today', re: 'Introduction', blocks, stamp: { shape: 'box', word: 'Received', today: true } })

    const more = [...(restOfFirst.length ? [restOfFirst.join(' ')] : []), ...said.slice(1), ...(on('about') ? paragraphs(extras.why) : [])]
    if (more.length)
      add({ id: 'further', to: READER, date: 'Today', re: 'Further to the introduction', blocks: more.map(p), stamp: { shape: 'box', word: 'On record' } })
  }

  if (on('story') && extras.how)
    add({ id: 'how', to: READER, date: 'Standing', re: 'How I work', blocks: paragraphs(extras.how).map(p), stamp: { shape: 'oval', word: 'Noted' } })

  if (on('work'))
    work.forEach((w, i) =>
      add({
        id: `work-${i}`,
        to: w.position ? w.name : 'The file',
        toUrl: w.position ? w.url : '',
        date: period(w.startDate, w.endDate),
        re: w.position || w.name,
        blocks: [...paragraphs(w.summary).map(p), ...points(w.highlights)],
        stamp: dated(w, 'Filed', 'In hand'),
      })
    )

  if (on('projects'))
    projects.forEach((x, i) =>
      add({
        id: `project-${i}`,
        to: 'The file',
        date: period(x.startDate, x.endDate),
        re: x.name,
        // the first highlight is the result: it goes on the slip, and is not said twice
        attachment: x.highlights[0],
        blocks: [
          ...paragraphs(x.description).map(p),
          ...points(x.highlights.slice(1)),
          ...(x.keywords.length ? [{ t: 'filed', text: x.keywords.join(', ') }] : []),
          ...(x.url ? [{ t: 'encl', text: plainUrl(x.url), href: x.url }] : []),
        ],
        stamp: dated(x, 'Completed', 'In hand'),
      })
    )

  if (on('skills') && skills.length)
    add({
      id: 'skills',
      kind: 'routing',
      to: 'All departments',
      date: 'Standing',
      re: 'What I work with',
      blocks: skills.flatMap((k) =>
        k.keywords.length
          ? [{ t: 'group', text: k.name }, ...k.keywords.map((text) => ({ t: 'tick', text }))]
          : [{ t: 'tick', text: k.name }]
      ),
      stamp: { shape: 'box', word: 'Circulate' },
    })

  if (on('education') && education.length)
    add({
      id: 'education',
      kind: 'carbon',
      to: 'The file',
      date: education.map((e) => year(e.endDate || e.startDate)).filter(Boolean).sort().pop() || '',
      re: education.length > 1 ? 'Qualifications' : 'Qualification',
      blocks: [
        p('This is to confirm the following:'),
        ...education.map((e) => ({
          t: 'award',
          title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
          text: e.studyType || e.area ? e.institution : '',
          when: period(e.startDate, e.endDate),
          href: e.url,
        })),
      ],
      stamp: { shape: 'box', word: 'File copy' },
    })

  if (on('story') && extras.sideProject.name)
    add({
      id: 'side',
      to: 'The file',
      date: 'Own time',
      re: extras.sideProject.name,
      blocks: [
        ...paragraphs(extras.sideProject.description).map(p),
        ...(extras.sideProject.url ? [{ t: 'encl', text: plainUrl(extras.sideProject.url), href: extras.sideProject.url }] : []),
      ],
      stamp: { shape: 'oval', word: 'Unofficial' },
    })

  if (on('story') && extras.next)
    add({ id: 'next', to: READER, date: 'To be arranged', re: 'What comes next', blocks: paragraphs(extras.next).map(p), stamp: { shape: 'box', word: 'Pending' } })

  const links = [
    basics.email && { k: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { k: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((x) => x.url).map((x) => ({ k: x.network || host(x.url), text: plainUrl(x.url), href: x.url })),
  ].filter(Boolean)
  if (on('contact') && links.length)
    add({ id: 'contact', kind: 'phone', to: READER, date: 'Any day', re: 'Getting in touch', of: where, blocks: links.map((x) => ({ t: 'link', ...x })), stamp: null })

  return {
    memos,
    head: { name: basics.name, label: basics.label, where, initials: initials(basics.name) },
    rtl: RTL.test(basics.name) || RTL.test(basics.summary.slice(0, 80)),
  }
}

// ---- sheets --------------------------------------------------------------------------------

const width = (text) => [...text].reduce((n, c) => n + (WIDE.test(c) ? 1.9 : 1), 0)

// how many typed lines a text takes on a line of `cpl` characters
export function lines(text, cpl) {
  let n = 1
  let at = 0
  for (const word of String(text).split(/\s+/)) {
    const w = width(word)
    if (at && at + 1 + w > cpl) {
      n++
      at = 0
    }
    at += (at ? 1 : 0) + w
    while (at > cpl) {
      n++
      at -= cpl
    }
  }
  return n
}

// the room a block takes, in lines
function tall(b, cpl) {
  if (b.t === 'lead') return lines(b.text, cpl * 0.78) * 1.32 + 0.6
  if (b.t === 'note') return 1.2
  if (b.t === 'point') return lines(b.text, cpl - 3) + 0.4
  if (b.t === 'group') return lines(b.text, cpl) + 0.7
  if (b.t === 'tick') return lines(b.text, cpl - 4) * 1.12
  if (b.t === 'award') return lines(b.title, cpl) + (b.text ? lines(b.text, cpl) : 0) + (b.when ? 1 : 0) + 0.8
  if (b.t === 'link') return 1 + lines(b.text, cpl * 0.95) * 1.35 + 0.35
  if (b.t === 'filed') return lines('Filed under: ' + b.text, cpl) + 0.6
  if (b.t === 'encl') return lines('Encl.: ' + b.text, cpl) + 0.6
  return lines(b.text, cpl) + 0.6
}

// A text too long for one sheet is cut between sentences, or between words when one sentence is too long.
function cut(b, room, cpl) {
  if (!['p', 'point', 'lead'].includes(b.t)) return null
  for (const [parts, glue] of [[sentences(b.text), ' '], [b.text.split(/\s+/), ' ']]) {
    if (parts.length < 2) continue
    let n = 0
    while (n < parts.length && tall({ ...b, text: parts.slice(0, n + 1).join(glue) }, cpl) <= room) n++
    if (n > 0 && n < parts.length) {
      const rest = { ...b, text: parts.slice(n).join(glue), carried: true }
      return [{ ...b, text: parts.slice(0, n).join(glue) }, rest]
    }
  }
  return null
}

// A memo with next to nothing to say is typed on a half sheet, as paper was not wasted.
export const isShort = (memo, { cpl }) =>
  memo.kind === 'memo' && !memo.attachment && memo.blocks.reduce((n, b) => n + tall(b, cpl), 0) <= 3.7

// Splits a memo's blocks over sheets that hold `room` lines of `cpl` characters.
// The heading of a memo takes what it takes, so a long subject leaves less for the first sheet.
// `trim` is what measuring the real sheet showed to be too much.
export function sheets(memo, { cpl, room }, trim = 0) {
  const narrow = memo.kind === 'routing' || memo.kind === 'phone' ? cpl * 0.84 : cpl
  // the printed forms have no letterhead, and the carbon has one line more
  room += memo.kind === 'routing' ? 3 : memo.kind === 'phone' ? 1 : memo.kind === 'carbon' ? -1.5 : 0
  const head = lines(memo.re, narrow - 7) - 1 + (lines(memo.to, narrow - 7) - 1) + (lines(memo.from, narrow - 11) - 1)
  const slip = memo.attachment ? lines(memo.attachment, cpl - 8) + 3.4 : 0
  const out = [[]]
  let left = Math.max(2, room - head - slip - trim)
  const queue = [...memo.blocks]
  while (queue.length) {
    const b = queue.shift()
    const h = tall(b, narrow)
    const page = out[out.length - 1]
    if (h <= left) {
      page.push(b)
      left -= h
      continue
    }
    const two = left >= 3 || !page.length ? cut(b, Math.max(left, 2), narrow) : null
    if (two) {
      page.push(two[0])
      queue.unshift(two[1])
    } else if (page.length) {
      // a heading does not stay behind alone at the foot of a sheet
      const last = page[page.length - 1]
      queue.unshift(b)
      if (page.length > 1 && (last.t === 'group' || last.t === 'note')) queue.unshift(page.pop())
    } else {
      page.push(b)
      left = 0
      continue
    }
    out.push([])
    left = room + 3 // a second sheet has no To, From, Date and Re
  }
  // the slip is clipped to the front sheet, where its room was kept
  if (slip) out[0].push({ t: 'slip', text: memo.attachment })
  return out
}
