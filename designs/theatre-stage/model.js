// Turns a résumé into a running order: a title, a prologue, some acts and a curtain call.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'

const SECTIONS = ['education', 'about', 'work', 'projects', 'skills', 'contact']
const COLORS = { house: '#17101a', curtain: '#9c1f2b', gilt: '#d1a94a', spot: '#fff4d2', scenery: '#3f6f73', paper: '#f5eedd' }
const HEX = /^#[0-9a-f]{6}$/i
const NUMERALS = ['I', 'II', 'III', 'IV', 'V']
const FLATS = 5 // jobs that each get a flat of their own
const HOUSES = 12 // jobs the painted street has room for; older ones go into the programme notes
const ON_DOOR = 4 // links the stage door sign has room for; all of them are in the programme

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const count = (n, one, many = `${one}s`) => `${WORDS[n] || n} ${n === 1 ? one : many}`
const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const line = (...parts) => parts.filter(Boolean).join(', ')

// The small line at the top of the board has room for about this much. A longer title opens the text instead.
const HEAD = 62
function billed(act, title, rest, pages) {
  const head = line(title, rest)
  if (pages.length && head.replace(/[\u2060\u2066\u2069]/g, '').length <= HEAD) return { head, pages }
  return { head: act, pages: [[title, rest].filter(Boolean).join('\n'), ...pages] }
}

// Hebrew, Arabic and their neighbours, when they make up most of the letters
function rightToLeft(text) {
  const letters = text.match(/\p{L}/gu) || []
  return letters.filter((c) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(c)).length > letters.length / 2
}

// The first sentence. A full stop after a short run of letters is taken for an abbreviation.
function firstSentence(text) {
  for (const m of text.matchAll(/[.!?…]+["”’)]*\s+|[。！？]+/g)) {
    const end = m.index + m[0].length
    if (end > 24 || /[。！？]/.test(m[0])) return text.slice(0, end).trim()
  }
  return text
}

export function palette(settings) {
  const given = settings?.colors || {}
  return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given[k] || '') ? given[k] : v]))
}

export function runningOrder(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const shows = (key) => asked.includes(key)
  const inOrder = (list) => (settings?.order === 'oldest' ? [...list].reverse() : list)
  const where = place(basics.location)
  const acts = []
  const rtl = rightToLeft([basics.name, basics.label, basics.summary].join(' '))
  // a pair of years never breaks across two lines, and still runs from left to right in Hebrew or Arabic
  const period = (a, b) => {
    const text = years(a, b).replace('–', '\u2060–\u2060')
    return rtl && text ? `\u2066${text}\u2069` : text
  }

  acts.push({
    key: 'title',
    place: 'front',
    items: [{ art: 'title', title: basics.name, head: 'Tonight', pages: [[basics.label, where].filter(Boolean).join('\n') || 'The show is about to begin.'] }],
  })

  if (shows('education') && education.length) {
    acts.push({
      key: 'education',
      place: 'front',
      name: 'Prologue',
      title: 'Education',
      setting: `Before the curtain. ${capital(count(education.length, 'placard'))}`,
      items: inOrder(education).map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
        const when = period(e.startDate, e.endDate)
        return {
          art: 'placard',
          title: degree || e.institution,
          sub: degree ? e.institution : '',
          when,
          url: e.url,
          head: 'Prologue, Education',
          pages: [[degree || e.institution, line(degree && e.institution, when)].filter(Boolean).join('\n')],
        }
      }),
    })
  }

  const texts = [
    ['chair', line(basics.name, where).length <= HEAD ? line(basics.name, where) : 'About', basics.summary],
    ['lamp', 'Why', extras.why],
    ['ladder', 'How the work gets done', extras.how],
    ['coats', 'Offstage', extras.outside],
    ['blank', 'Next', extras.next],
  ].filter(([, , text]) => text)
  const side = extras.sideProject
  const engaged = inOrder(work.slice(0, HOUSES))
  const earlier = shows('work') ? work.slice(HOUSES) : []

  const stage = {
    about: () =>
      texts.length > 0 && {
        place: 'bare',
        title: 'About',
        setting: 'A bare stage and a single chair',
        items: texts.map(([art, head, text], i) => ({ art: i ? art : 'chair', title: head, head, pages: paragraphs(text) })),
      },
    work: () =>
      engaged.length > 0 && {
        place: engaged.length === 1 ? 'set' : engaged.length <= FLATS ? 'flats' : 'street',
        title: 'Experience',
        setting:
          engaged.length === 1
            ? 'One full set, a street running down to a harbour'
            : engaged.length <= FLATS
              ? capital(count(engaged.length, 'painted flat'))
              : `A painted street of ${count(engaged.length, 'house')}${earlier.length ? '. Older posts are in the notes' : ''}`,
        items: engaged.map((w) => {
          const when = period(w.startDate, w.endDate)
          const title = w.position || w.name
          const sub = w.position ? w.name : ''
          const pages = [...paragraphs(w.summary), ...w.highlights]
          return { art: 'job', title, sub, when, url: w.url, ...billed('Experience', title, line(sub, when), pages) }
        }),
      },
    projects: () => {
      const items = inOrder(projects).map((p) => {
        const when = period(p.startDate, p.endDate)
        const pages = [...paragraphs(p.description), ...p.highlights, p.keywords.join(' · ')].filter(Boolean)
        return { art: 'prop', title: p.name, when, url: p.url, ...billed('Projects', p.name, when, pages) }
      })
      if (side.name || side.description)
        items.push({ art: 'side', title: side.name || 'On the side', url: side.url, ...billed('On the side', side.name, '', paragraphs(side.description)) })
      const n = projects.length
      return (
        items.length > 0 && {
          place: 'table',
          title: 'Projects',
          setting: n ? `A long table set with ${count(n, 'prop')}${items.length > n ? ', and a small table to the side' : ''}` : 'A small table and one prop',
          items,
        }
      )
    },
  }
  const wanted = [...new Set(asked)].filter((k) => stage[k])
  let n = 0
  for (const key of wanted) {
    const act = stage[key]()
    if (act) acts.push({ key, numeral: NUMERALS[n], name: `Act ${NUMERALS[n++]}`, ...act })
  }

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => p.url && { label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url }),
  ].filter(Boolean)
  const cast = shows('skills') ? skills : []
  const contact = shows('contact') ? links : []
  if (contact.length) {
    acts.push({
      key: 'contact',
      place: 'front',
      name: 'Curtain call',
      title: 'Contact',
      setting: 'The curtain falls. A door at the side of the house',
      items: [
        {
          art: 'door',
          title: 'Stage door',
          links: contact.slice(0, ON_DOOR),
          more: contact.length - ON_DOOR,
          head: 'Curtain call',
          pages: [`The links are on the stage door.${cast.length ? '\nThe cast is listed in the programme.' : ''}`],
        },
      ],
    })
  }

  // every stop of the spotlight, in order
  const stops = acts.flatMap((a, act) => a.items.map((_, item) => ({ act, item })))

  return {
    name: basics.name,
    label: basics.label,
    where,
    synopsis: firstSentence(paragraphs(basics.summary)[0] || ''),
    rtl,
    acts,
    stops,
    cast,
    earlier: earlier.map((w) => ({ title: w.position || w.name, sub: line(w.position && w.name, period(w.startDate, w.endDate)), text: [w.summary, ...w.highlights].filter(Boolean).join(' ') })),
    interval: shows('about') ? interests.map((i) => i.name + (i.keywords.length ? ` (${i.keywords.join(', ')})` : '')) : [],
    links: contact,
  }
}

// ---- the surtitle board: lines of at most 48 characters, two to a page

const CHARS = 48
const graphemes = (text) => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(text)].map((g) => g.segment) : [...text])

// `width(text)` measures a line; `room` is how wide one may be
export function typeset(text, width, room) {
  const fits = (t) => t.length <= CHARS && width(t) <= room
  const lines = []
  for (const para of text.split('\n')) {
    let now = ''
    // scripts written without spaces may break after any character
    const words = para.split(/\s+/).flatMap((w) => (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(w) ? graphemes(w).map((g, i) => [g, i === 0]) : [[w, true]]))
    for (const [word, spaced] of words) {
      const next = now ? now + (spaced ? ' ' : '') + word : word
      if (fits(next)) {
        now = next
        continue
      }
      if (now) lines.push(now)
      now = ''
      for (const g of fits(word) ? [word] : graphemes(word)) {
        if (now && !fits(now + g)) {
          lines.push(now)
          now = ''
        }
        now += g
      }
    }
    if (now) lines.push(now)
  }
  return lines
}

export function boardPages(item, width, room) {
  return item.pages.flatMap((text) => {
    const lines = typeset(text, width, room)
    const pages = []
    for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2))
    return pages
  })
}
