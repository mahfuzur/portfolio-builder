// Turns a résumé into five apps and a dock. A part with nothing in it gets no app.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import defaults from './design.json'

export const APPS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education' }
export const FIRST = 9 // thumbnails shown before "All projects" is offered
const DOCK = 4 // round buttons in the dock; any further links are listed in About

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const letters = (text) => Array.from(String(text)).filter((c) => /[\p{L}\p{N}]/u.test(c))
export const initial = (text) => (letters(text)[0] || '').toUpperCase()

// "Mar 2021", or "2021" when the résumé gives no month
const month = (date) => [MONTHS[Number(String(date).slice(5, 7)) - 1], year(date)].filter(Boolean).join(' ')
export function span(start, end) {
  if (!start) return month(end)
  const [a, b] = [month(start), end ? month(end) : 'now']
  return a === b ? a : `${a} to ${b}`
}

// the first sentence, in any script; a dot inside "1.2" or "e.g." does not end one
export function firstSentence(text) {
  const line = (paragraphs(text)[0] || '').replace(/\s+/g, ' ')
  const m = line.match(/^.{12,}?(?:[.!?؟।](?=\s|$)|[。！？])/u)
  return m ? m[0] : line
}

// two letters for each profile, never two buttons with the same pair
function monograms(names) {
  const used = new Set()
  return names.map((name) => {
    const [a = '?', ...rest] = letters(name)
    const pick = rest.map((b) => a.toUpperCase() + b.toLowerCase()).find((m) => !used.has(m)) || a.toUpperCase()
    used.add(pick)
    return pick
  })
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const rgb = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c) : hex.slice(1).match(/../g)).map((c) => parseInt(c, 16))
export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
// ink or cream, whichever reads better on this colour
const on = (bg) => (contrast(bg, '#14161c') >= contrast(bg, '#f6efe4') ? '#14161c' : '#f6efe4')

function palette(wanted) {
  const c = { ...defaults.settings.colors }
  for (const k of Object.keys(c)) if (HEX.test(wanted?.[k] || '')) c[k] = wanted[k]
  const base = on(c.wallpaper)
  const vars = {
    '--wall': c.wallpaper,
    '--text': contrast(c.wallpaper, c.text) >= 4.5 ? c.text : base,
    '--handset': c.handset,
    '--on-handset': on(c.handset),
    '--desk': c.desk,
    '--dock': c.dock,
    '--on-dock': on(c.dock),
  }
  for (const k of Object.keys(APPS)) {
    vars[`--${k}`] = c[k]
    vars[`--on-${k}`] = on(c[k])
  }
  // Skills is a dark page with its rows on the given colour
  vars['--skills-page'] = mix(c.skills, '#14161c', 0.74)
  vars['--on-skills-page'] = on(vars['--skills-page'])
  return { ...c, vars }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const contact = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}`, kind: 'mail' },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url, kind: 'site' },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url, kind: 'profile' })),
  ].filter(Boolean)
  const marks = monograms(contact.map((c) => c.name))
  contact.forEach((c, i) => (c.mark = marks[i]))

  const note = {
    lead: [...paragraphs(basics.summary), ...paragraphs(extras.why)],
    parts: [
      ['How I work', paragraphs(extras.how)],
      ['What I want next', paragraphs(extras.next)],
      ['Away from work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
    ].filter(([, text]) => text.length),
    links: contact.length > DOCK ? contact : [],
  }

  const jobs = work.map((w, i) => ({
    ...w,
    id: `job-${i}`,
    title: w.position || w.name,
    at: w.position ? w.name : '',
    when: span(w.startDate, w.endDate),
    big: year(w.startDate || w.endDate) || initial(w.name),
    now: Boolean(w.startDate && !w.endDate),
  }))
  const shots = projects.map((p, i) => ({ ...p, id: `project-${i}`, when: period(p.startDate, p.endDate), scheme: i }))
  const side = extras.sideProject.name
    ? { ...extras.sideProject, id: 'project-side', highlights: [], keywords: [], when: '', scheme: projects.length }
    : null
  const passes = education.map((e, i) => ({
    ...e,
    id: `pass-${i}`,
    title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
    from: e.studyType || e.area ? e.institution : '',
    when: period(e.startDate, e.endDate),
  }))

  const has = {
    about: note.lead.length + note.parts.length + note.links.length > 0,
    experience: jobs.length > 0,
    projects: shots.length > 0 || Boolean(side),
    skills: skills.length > 0,
    education: passes.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(APPS)
  const words = basics.name.split(/\s+/)

  return {
    name: basics.name,
    // a name steps down in size as it, or its longest word, gets longer
    size: Math.max(basics.name.length / 2.6, ...words.map((w) => Array.from(w).length)),
    initials: words.map(initial).join('') || basics.name,
    line: firstSentence(basics.summary || extras.why || extras.how),
    role: [basics.label, place(basics.location)].filter(Boolean),
    rtl: RTL.test(letters(basics.name)[0] || ''),
    apps: [...new Set(wanted)].filter((k) => APPS[k] && has[k]),
    dock: contact.slice(0, DOCK),
    note,
    jobs,
    shots,
    side,
    skills,
    passes,
    colors: palette(settings?.colors),
  }
}
