// What the page says, worked out from the résumé and the settings. No drawing here.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { pickForms } from './kit'

export const WORDS = {
  hello: "Hello, I'm",
  how: 'and this is how I',
  verbs: ['plan', 'make', 'check'],
  about: 'About',
  why: 'Why I do this',
  experience: 'Experience',
  earlier: 'Earlier',
  next: 'What comes next',
  projects: 'Projects',
  more: 'Show all projects',
  visit: 'Visit',
  skills: 'Skills',
  approach: 'How I work',
  outside: 'Outside work',
  side: 'On the side',
  contact: 'Contact',
  email: 'Email',
  website: 'Website',
  pause: 'Pause',
  play: 'Play',
  seam: 'Seam between the plan and the finished thing',
  drawing: 'Drawing',
  picture: 'A toy marble run: a wheel lifts marbles to a ramp, they roll through three hoops, bounce off two drums and come back down five steps. On one side of the seam it is built and solid, on the other it is still a line drawing.',
}
export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'extras', 'contact']
const MOST = 12 // tiles on the track

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const isRtl = (text) => (text.match(RTL) || []).length > (text.match(/\p{L}/gu) || []).length / 2

const text = (v, fallback) => (typeof v === 'string' && v.trim() ? v.trim() : fallback)
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
export const colour = (v) => (typeof v === 'string' && HEX.test(v) ? v : undefined)

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const set = settings || {}

  const words = { ...WORDS }
  for (const k of Object.keys(WORDS)) if (k !== 'verbs') words[k] = text(set.words?.[k], WORDS[k])
  const verbs = set.words?.verbs
  if (Array.isArray(verbs) && verbs.length === 3 && verbs.every((v) => text(v))) words.verbs = verbs.map((v) => v.trim())

  const wanted = Array.isArray(set.sections) ? set.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  // Chapters run oldest first: school, then every job, then what comes next.
  let chapters = [
    ...[...education].reverse().map((e) => ({
      kind: 'school',
      title: degree(e) || e.institution,
      place: degree(e) ? e.institution : '',
      url: e.url,
      when: period(e.startDate, e.endDate),
      text: [],
      points: [],
    })),
    ...[...work].reverse().map((w) => ({
      kind: 'job',
      title: w.position || w.name,
      place: w.position ? w.name : '',
      url: w.url,
      when: period(w.startDate, w.endDate),
      text: paragraphs(w.summary),
      points: w.highlights,
    })),
  ]
  const most = extras.next ? MOST - 1 : MOST
  if (chapters.length > most) {
    const old = chapters.slice(0, chapters.length - most + 1)
    const years = old.map((c) => c.when).filter(Boolean)
    const from = years[0]?.slice(0, 4)
    const to = years.at(-1)?.slice(-4)
    chapters = [
      { kind: 'earlier', title: words.earlier, place: '', when: from && to && from !== to ? `${from}–${to}` : from || '', text: [], points: [], list: old },
      ...chapters.slice(old.length),
    ]
  }
  const forms = pickForms(chapters, set.objects)
  chapters = chapters.map((c, i) => ({ ...c, form: forms[i] }))
  if (chapters.length && extras.next) chapters.push({ kind: 'next', title: words.next, place: '', when: '', text: paragraphs(extras.next), points: [] })

  const contact = [
    basics.email && { label: words.email, text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: words.website, text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const [lead = '', ...rest] = paragraphs(basics.summary)
  const outside = extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []
  const notes = {
    how: paragraphs(extras.how),
    outside,
    side: extras.sideProject?.name ? extras.sideProject : null,
    // with no track to put it on, what comes next is told here
    next: chapters.length && on('experience') ? [] : paragraphs(extras.next),
  }

  const direction = ['ltr', 'rtl'].includes(set.direction) ? set.direction : isRtl(`${basics.name} ${basics.label} ${basics.summary}`) ? 'rtl' : 'ltr'
  const seam = Number.isFinite(set.seam) && set.seam >= 10 && set.seam <= 90 ? set.seam / 100 : 0.56

  return {
    words,
    direction,
    seam,
    cursor: set.marbleCursor !== false,
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    lead,
    rest,
    why: paragraphs(extras.why),
    chapters,
    projects,
    skills,
    notes,
    contact,
    show: {
      about: on('about') && Boolean(lead || extras.why),
      experience: on('experience') && chapters.length > 0,
      projects: on('projects') && projects.length > 0,
      skills: on('skills') && skills.length > 0,
      extras: on('extras') && Boolean(notes.how.length || notes.outside.length || notes.side || notes.next.length),
      contact: on('contact'),
    },
  }
}

// Rough width of a text in em at weight 600, wide enough to be safe. Used to
// size the name before any script runs, so it never has to be measured.
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/u
const ems = (t) =>
  [...t].reduce((n, c) => {
    if (WIDE.test(c)) return n + 1.02
    if (/[\u0300-\u036f]/u.test(c)) return n
    if (/[ijlI.,'’|:;!]/u.test(c)) return n + 0.27
    if (/[ftr\s()-]/u.test(c)) return n + 0.36
    if (/[mwMW]/u.test(c)) return n + 0.86
    if (/\p{Lu}/u.test(c)) return n + 0.68
    return n + 0.55
  }, 0)

// Stacks the words of a name into lines no wider than `room` em where it can.
// A word that is still too long is only ever broken at its own hyphens.
export function stack(name, room) {
  const bits = name.split(/\s+/).flatMap((w) => (ems(w) > room ? w.split(/(?<=-)(?=\S)/).map((p, i) => ({ t: p, glue: i > 0 })) : [{ t: w, glue: false }]))
  const lines = []
  for (const { t, glue } of bits) {
    const last = lines.at(-1)
    const joined = last && last.t + (glue ? '' : ' ') + t
    if (last && ems(joined) <= room) last.t = joined
    else lines.push({ t, glue })
  }
  return {
    lines: lines.map((l, i) => l.t + (i < lines.length - 1 && !lines[i + 1].glue ? ' ' : '')),
    width: Math.max(...lines.map((l) => ems(l.t.trim()))),
  }
}
