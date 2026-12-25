// Turns a résumé into what is on the linen. Every word here comes from the résumé, apart from headings.
import { paragraphs, period, place, plainUrl, host, slugify } from '../../lib/format'
import { MOTIFS, assign } from './motifs'
import { capital, capitalWidth, figures, setName } from './alphabet'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const MOST = 18 // cells in one section; past that the last is a basket
export const CELL = 31

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTERS = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length

// "2016–21", "2021–" for a job that goes on, "2019": as many small figures as fit in a cell
function stitchedYears(start, end) {
  const [a, b] = period(start, end).split('–')
  return b ? `${a}–${b === 'now' ? '' : b.slice(2)}` : a
}

// the picture in the middle of its cell, with the years in the bottom five rows when there are any
function cellPicture(motif, years) {
  const at = (px, dx, dy) => px.map(([x, y, c]) => [x + dx, y + dy, c])
  const dx = Math.round((CELL - motif.w) / 2)
  if (!years) return [at(motif.px, dx, 28 - motif.h)]
  const y = figures(years, 'I')
  return [at(motif.px, dx, 24 - motif.h), at(y.px, Math.round((CELL - y.w) / 2), 26)]
}

function basketed(items) {
  if (items.length <= MOST) return items
  const rest = items.slice(MOST - 1)
  return [...items.slice(0, MOST - 1), { label: `${rest.length} more`, title: `${rest.length} more`, rest, art: cellPicture(MOTIFS.basket) }]
}

// the opening of a text: whole sentences, until there is enough to stand alone
function opening(text) {
  const parts = text.match(/[^.!?。！？؟]+(?:[.!?。！？؟]+(?=\s|$|[^\x00-\x7f])|[.!?]+\S*|$)/g) || [text]
  let out = ''
  for (const p of parts) {
    out += p
    if (out.trim().length >= 28 && /[.!?。！？؟]$/.test(out.trim())) break
  }
  return out.trim()
}

function skillLetters(skills) {
  const all = skills.flatMap((g) => (g.keywords.length ? g.keywords.map((k) => ({ skill: k, group: g.name })) : [{ skill: g.name, group: '' }])).filter((x) => x.skill)
  const shelves = {}
  for (const x of all) {
    const c = x.skill.trim().normalize('NFD')[0].toUpperCase()
    ;(shelves[/[A-Z]/.test(c) ? c : '*'] ||= []).push(x)
  }
  // mostly another script: an alphabet of Latin capitals is no way in, so the skills are listed
  if (!all.length || (shelves['*'] || []).length > all.length / 2) return null
  const threads = ['R', 'I', 'M', 'G']
  return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...(shelves['*'] ? ['*'] : [])].map((c, i) => ({
    c,
    skills: shelves[c] || [],
    label: c === '*' ? 'Other skills' : c,
    title: c === '*' ? 'Skills that begin with another sign' : `Skills that begin with ${c}`,
    art: [capital(c).map(([x, y]) => [x + Math.round((7 - capitalWidth(c)) / 2), y + 2, threads[i % 4]])],
  }))
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const order = [...new Set(wanted)].filter((k) => PARTS.includes(k))
  const has = (k) => order.includes(k)

  const link = (url) => (url ? [{ text: plainUrl(url), url }] : [])
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

  // ---- about ----
  const summary = paragraphs(basics.summary)
  const why = paragraphs(extras.why)
  const outside = paragraphs(extras.outside)
  const label = basics.label || (!basics.summary && work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : '')
  const tag = has('about') ? { label, line: summary[0] ? opening(summary[0]) : '', where: place(basics.location) } : { label: '', line: '', where: '' }
  const notes = !has('about')
    ? []
    : [
        (why.length > 0 || summary.join(' ') !== tag.line) &&
          summary.length + why.length > 0 && { label: 'A personal note', title: 'A personal note', paras: [...summary, ...why], motif: 'house' },
        extras.how && { label: 'How I work', title: 'How I work', paras: paragraphs(extras.how), motif: 'scissors' },
        (outside.length > 0 || interests.length > 0) && {
          label: 'Outside work',
          title: 'Outside work',
          paras: outside,
          points: outside.length ? [] : interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')),
          motif: 'tree',
        },
        extras.next && { label: 'What comes next', title: 'What comes next', paras: paragraphs(extras.next), motif: 'bird' },
      ]
        .filter(Boolean)
        .map((n) => ({ ...n, art: cellPicture(MOTIFS[n.motif]) }))

  // ---- the rows of cells ----
  const picture = (items, set, dated) => {
    const motifs = assign(items.map((i) => i.title), set)
    return basketed(items.map((i, n) => ({ ...i, art: cellPicture(motifs[n], dated && stitchedYears(i.start, i.end)) })))
  }
  const jobs = has('experience')
    ? picture(
        work.map((w) => ({
          label: w.name || w.position,
          title: w.name || w.position,
          sub: w.name ? w.position : '',
          when: period(w.startDate, w.endDate),
          start: w.startDate,
          end: w.endDate,
          paras: paragraphs(w.summary),
          points: w.highlights,
          links: link(w.url),
        })),
        'building',
        true
      )
    : []
  const side = extras.sideProject
  const things = has('projects')
    ? picture(
        [
          ...projects.map((p) => ({
            label: p.name,
            title: p.name,
            when: p.startDate || p.endDate ? period(p.startDate, p.endDate) : '',
            paras: paragraphs(p.description),
            points: p.highlights,
            tags: p.keywords,
            links: link(p.url),
          })),
          ...(side?.name || side?.description ? [{ label: side.name || 'Side project', title: side.name || 'Side project', sub: side.name ? 'Side project' : '', paras: paragraphs(side.description), links: link(side.url) }] : []),
        ],
        'object',
        false
      )
    : []
  const courses = has('education')
    ? picture(
        education.map((e) => ({
          label: degree(e) || e.institution,
          title: degree(e) || e.institution,
          sub: degree(e) ? e.institution : '',
          when: period(e.startDate, e.endDate),
          start: e.startDate,
          end: e.endDate,
          links: link(e.url),
        })),
        'book',
        true
      )
    : []

  const letters = has('skills') ? skillLetters(skills) : null
  const contact = !has('contact')
    ? []
    : [
        basics.email && { kind: 'Email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: plainUrl(p.url), url: p.url })),
      ].filter(Boolean)

  // ---- the name, once for each width of the linen; if one of them cannot be stitched, none is ----
  const rooms = { wide: 187, middle: 91, narrow: 58 }
  const set = Object.fromEntries(Object.entries(rooms).map(([k, room]) => [k, setName(basics.name, room)]))
  const names = Object.values(set).every(Boolean) ? set : null

  // the corner where a stitcher signs: first and last initial between two narrow bands
  const words = basics.name.trim().split(/\s+/)
  const initials = names && setName([...new Set([words[0], words[words.length - 1]])].map((w) => [...w.normalize('NFC')][0]).join(''), 29)
  const accented = initials?.h > 14 // marks over a letter take the place of the upper band
  const mark = initials
    ? initials.letters.flatMap((l) => l.px.map(([x, y]) => [x + l.x + Math.round((CELL - initials.w) / 2), y + l.y + (accented ? 19 - initials.h : 4), 'R']))
    : MOTIFS.heart.px.map(([x, y, c]) => [x + 7, y + 6, c])
  const bands = (accented ? [20] : [1, 20]).flatMap((y) => [...Array(29)].flatMap((_, x) => [...(x % 4 === 2 ? [[x + 1, y, 'G']] : []), [x + 1, y + 1, 'I']]))
  const signature = [mark, bands]

  const words2 = [basics.name, basics.summary, basics.label].join(' ')
  const auto = count(words2, RTL) > count(words2, LETTERS) / 2 ? 'rtl' : 'ltr'
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : auto

  const give = (prefix, items) => items.map((x, i) => ({ ...x, id: `${prefix}-${i}` }))
  return {
    name: basics.name,
    names,
    tag,
    notes: give('note', notes),
    rows: { experience: give('job', jobs), projects: give('project', things), education: give('course', courses) },
    letters: letters && letters.map((l) => ({ ...l, id: `letter-${l.c === '*' ? 'other' : slugify(l.c)}` })),
    skills: has('skills') ? skills.filter((g) => g.name || g.keywords.length) : [],
    contact,
    signature,
    order,
    dir,
  }
}
