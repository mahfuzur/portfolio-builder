// Turns a résumé into what gets printed on the puzzle, before anything is cut.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'notes', 'contact']
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { oak: '#b98f5e', face: '#f6efdc', ink: '#2a2826', coral: '#dd6146', teal: '#2c7c84', mustard: '#e0ae36' }

const JOBS = 5 // cut into loose pieces; older ones arrive already joined
const PROJECTS = 6 // laid out as small puzzles; the rest are listed on the lid
const SKILLS = 24 // straight-edged border pieces
const PIECE = 30 // words one piece can hold

// How much room a text takes, counted in words. Scripts without spaces are counted by letters.
export function words(text) {
  const t = String(text || '').trim()
  if (!t) return 0
  const dense = (t.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/g) || []).length
  return Math.max(t.split(/\s+/).length, t.length / 7.5, dense / 2.2)
}

// The first sentence, and what is left. A stop after very few letters is taken for an abbreviation.
function firstSentence(text) {
  for (const m of text.matchAll(/[.!?…؟]+["”’)]*\s+|[。！？]+/g)) {
    const end = m.index + m[0].length
    if (end > 24 || /[。！？]/.test(m[0])) return [text.slice(0, end).trim(), text.slice(end).trim()]
  }
  return [text, '']
}

function clip(text, room) {
  if (words(text) <= room) return text
  const spaced = text.split(/\s+/)
  let out = ''
  if (spaced.length > 6) {
    for (const w of spaced) {
      if (words(`${out} ${w}`) > room) break
      out = out ? `${out} ${w}` : w
    }
  }
  if (!out) out = [...text].slice(0, Math.max(8, Math.floor((text.length * room) / words(text)))).join('')
  return `${out.replace(/[,;:.。،]$/, '')}…`
}

// Fits a list of texts into so many words. `more` says that something had to be left for the leaflet.
function fit(texts, room) {
  const shown = []
  let left = room
  for (const t of texts) {
    const n = words(t)
    if (n > left) {
      if (left >= 8 || !shown.length) shown.push(clip(t, Math.max(left, 8)))
      return { shown, more: true }
    }
    shown.push(t)
    left -= n
  }
  return { shown, more: false }
}

function isRtl(text) {
  const right = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g) || []).length
  const left = (text.match(/[a-z\u00c0-\u024f\u0370-\u052f]/gi) || []).length
  return right > left
}

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)

  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k]) ? settings.colors[k] : v]))

  // the starter block takes the first sentence; the four pieces beside it take the rest
  const summary = paragraphs(basics.summary)
  const [first, after] = summary.length ? firstSentence(summary[0]) : ['', '']
  const sentence = clip(first, 40)
  const aboutAll = [sentence === first ? after : summary[0], ...summary.slice(1), ...paragraphs(extras.why)].filter(Boolean)
  const about = on('about') && aboutAll.length ? { ...fit(aboutAll, PIECE * 4), all: aboutAll } : null

  const jobs = (on('experience') ? work : []).map((w, i) => {
    const texts = [w.summary, ...w.highlights].filter(Boolean)
    const { shown, more } = fit(texts, PIECE * 2)
    return {
      id: `job${i}`,
      title: w.position || w.name,
      org: w.position ? w.name : '',
      url: w.url,
      when: period(w.startDate, w.endDate),
      told: Boolean(w.summary),
      texts,
      shown,
      more,
      pieces: shown.reduce((n, t) => n + words(t), 0) > PIECE ? 2 : 1,
    }
  })

  const things = (on('projects') ? projects : []).map((p, i) => {
    const texts = [p.description, ...p.highlights].filter(Boolean)
    const { shown, more } = fit(texts, 52)
    return {
      id: `project${i}`,
      name: p.name || `Project ${i + 1}`,
      when: period(p.startDate, p.endDate),
      url: p.url,
      link: host(p.url),
      keywords: p.keywords,
      said: Boolean(p.description),
      texts,
      shown,
      more,
    }
  })

  const every = (on('skills') ? skills : []).flatMap((g, k) =>
    g.keywords.length ? g.keywords.map((name) => ({ name, group: g.name, k })) : [{ name: g.name, group: '', k }],
  ).filter((x) => x.name)

  const schools = (on('education') ? education : []).map((e, i) => {
    const what = [e.studyType, e.area].filter(Boolean).join(', ')
    return { id: `school${i}`, what: what || e.institution, at: what ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
  })

  const side = extras.sideProject || {}
  const likes = interests.map((x) => x.name).filter(Boolean)
  const notes = (on('notes')
    ? [
        extras.how && { id: 'how', title: 'How I work', text: extras.how },
        extras.outside
          ? { id: 'outside', title: 'Outside work', text: extras.outside }
          : likes.length > 0 && { id: 'outside', title: 'Outside work', text: likes.join(', ') },
        extras.next && { id: 'next', title: 'What I want next', text: extras.next },
        (side.name || side.description) && { id: 'side', title: side.name || 'A side project', text: side.description || '', url: side.url, kicker: side.name ? 'Side project' : '' },
      ]
    : []
  )
    .filter(Boolean)
    .map((n) => {
      const all = paragraphs(n.text)
      return { ...n, all, ...fit(all, 48) }
    })

  const contact = on('contact')
    ? [
        basics.email && { what: 'Email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { what: 'Website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ what: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
      ].filter(Boolean)
    : []

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    sentence,
    about,
    jobs: jobs.slice(0, JOBS),
    older: jobs.slice(JOBS),
    projects: things.slice(0, PROJECTS),
    moreProjects: things.slice(PROJECTS),
    skills: every.slice(0, SKILLS),
    moreSkills: every.slice(SKILLS),
    schools: schools.slice(0, 4),
    moreSchools: schools.slice(4),
    notes,
    contact,
    colors,
    finished: settings?.start === 'finished',
    rtl: isRtl([basics.name, basics.label, basics.summary, ...jobs.map((j) => j.title), ...things.map((t) => t.name)].join(' ')),
    seed: hash(basics.name),
  }
}
