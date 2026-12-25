// Turns a résumé into cells. Nothing here knows where a cell will sit: that is layout.js.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const CAPTIONS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
export const LIMIT = { experience: 18, projects: 18, skills: 18, education: 3, contact: 18, about: 18 }

const RTL = /[\p{sc=Hebrew}\p{sc=Arabic}\p{sc=Syriac}\p{sc=Thaana}]/gu
const WIDE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u
const count = (text, re) => (text.match(re) || []).length
const isLatin = (text) => count(text, /\p{sc=Latin}/gu) >= count(text, /\p{L}/gu) / 2

// how many average letters wide a text is: an ideograph takes the room of two
export const widthOf = (text) => Array.from(text).reduce((n, c) => n + (WIDE.test(c) ? 1.9 : 1), 0)

const cutTo = (text, max) => {
  let out = ''
  for (const c of Array.from(text)) {
    if (widthOf(out + c) > max - 1) return out + '…'
    out += c
  }
  return out
}

// A label in a cell: two lines of fourteen letters, cut at the end of a word. Other scripts get one line.
export function label(text, max = 14) {
  const lines = isLatin(text) ? 2 : 1
  const words = text.replace(/([-/])(?=\p{L})/gu, '$1 ').split(/\s+/).filter(Boolean)
  // a line that would run from wall to wall is better as two
  const whole = widthOf(text)
  if (lines === 2 && words.length > 1 && whole > 10 && whole <= max) {
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
    const best = cuts.reduce((a, b) => (Math.max(...b.map(widthOf)) < Math.max(...a.map(widthOf)) ? b : a))
    return best.map((l) => l.replace(/([-/]) /g, '$1'))
  }
  const out = ['']
  for (const word of words) {
    const at = out.length - 1
    const glue = out[at] && !/[-/]$/.test(out[at]) ? ' ' : ''
    if (widthOf(out[at] + glue + word) <= max) out[at] += glue + word
    else if (!out[at]) {
      out[at] = cutTo(word, max)
      return out
    } else if (out.length < lines) {
      if (widthOf(word) > max) return [...out, cutTo(word, max)]
      out.push(word)
    } else {
      let line = out[at]
      while (widthOf(line) > max - 1 && line.includes(' ')) line = line.slice(0, line.lastIndexOf(' '))
      line = line.replace(/[\s,;:&–-]+$/, '')
      out[at] = widthOf(line) > max - 1 ? cutTo(line, max) : line + '…'
      return out
    }
  }
  return out
}

// A word too long for any cell may be divided once, after a vowel near its middle.
const divide = (word) => {
  if (!/^\p{sc=Latin}{16,}$/u.test(word)) return word
  const middle = word.length / 2
  let at = 0
  for (const hit of word.matchAll(/[aeiouy](?=[^aeiouy][aeiouy])/gi)) if (!at || Math.abs(hit.index + 1 - middle) < Math.abs(at - middle)) at = hit.index + 1
  return at ? `${word.slice(0, at)}\u00ad${word.slice(at)}` : word
}

// The sentence on the cap, and what is left for underneath it.
function opening(summary) {
  const all = paragraphs(summary)
  if (!all.length) return { line: '', rest: [] }
  const [first, ...others] = all
  const hit = first.match(/^.+?(?:[.!?…]["'”’)]*(?=\s+["'“‘(]?[\p{Lu}\p{Lo}\p{N}])|[。！？])/su)
  const line = hit ? hit[0] : first
  if (widthOf(line) > 210) {
    const short = isLatin(line) ? line.slice(0, 170).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') : cutTo(line, 170).slice(0, -1)
    return { line: short + '…', rest: all }
  }
  return { line, rest: [first.slice(line.length).trim(), ...others].filter(Boolean) }
}

// Months since year 0. A date without a month counts from January or to December, and a project from its midsummer.
const months = (date, month) => {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m || month) - 1
}
const plain = (text) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const names = (text, name) => plain(name).trim().length > 3 && plain(text).includes(plain(name))

// The job a project is set against: the one the owner names in the settings, or else the one whose
// text names the project (or the other way round), or else the one under way when the project began.
function origin(project, work, chosen) {
  const wanted = chosen?.[project.name]
  if (typeof wanted === 'string') {
    const i = work.findIndex((w) => w.name.toLowerCase() === wanted.trim().toLowerCase())
    return i >= 0 ? { job: i, how: 'named' } : null
  }
  const about = (x) => [x.summary, x.description, ...x.highlights].filter(Boolean).join('\n')
  const named = work.findIndex((w) => names(about(w), project.name) || names(about(project), w.name))
  if (named >= 0) return { job: named, how: 'named' }
  const began = months(project.startDate, 7)
  if (began === null) return null
  let best = -1
  work.forEach((w, i) => {
    const from = months(w.startDate, 1)
    const to = w.endDate ? months(w.endDate, 12) : Infinity
    if (from === null || began < from || began > to) return
    if (best < 0 || from > months(work[best].startDate, 1)) best = i
  })
  return best >= 0 ? { job: best, how: 'dates' } : null
}

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const has = (k) => asked.includes(k)
  const captions = { ...CAPTIONS }
  for (const k of SECTIONS) {
    const own = settings?.labels?.[k]
    if (typeof own === 'string' && own.trim()) captions[k] = own.trim()
  }

  const { line, rest } = has('about') ? opening(basics.summary) : { line: '', rest: [] }

  const likes = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
  const notes = !has('about')
    ? []
    : [
        extras.why && { title: 'Why this work', text: paragraphs(extras.why) },
        extras.how && { title: 'How I work', text: paragraphs(extras.how) },
        (extras.outside || likes.length > 0) && {
          title: extras.outside ? 'Outside work' : 'Interests',
          text: paragraphs(extras.outside),
          tags: likes,
        },
        extras.next && { title: 'What is next', text: paragraphs(extras.next) },
      ]
        .filter(Boolean)
        .map((n, i) => ({ id: `about-${i}`, section: 'about', lines: label(n.title), kicker: captions.about, ...n }))

  const jobs = !has('experience')
    ? []
    : work.map((w, i) => ({
        id: `experience-${i}`,
        section: 'experience',
        lines: label(w.name),
        sub: period(w.startDate, w.endDate),
        kicker: captions.experience,
        title: w.position || w.name,
        under: w.position ? w.name : '',
        when: period(w.startDate, w.endDate),
        text: paragraphs(w.summary),
        points: w.highlights,
        url: w.url,
        kin: [],
      }))

  const things = !has('projects')
    ? []
    : projects.map((p, i) => {
        const from = jobs.length ? origin(p, work, settings?.grewFrom) : null
        return {
          id: `projects-${i}`,
          section: 'projects',
          lines: label(p.name),
          // a job with no end goes on; of a project with no end nobody has said so, and only its start is given
          sub: p.endDate ? period(p.startDate, p.endDate) : year(p.startDate),
          kicker: captions.projects,
          title: p.name,
          when: p.endDate ? period(p.startDate, p.endDate) : year(p.startDate),
          text: paragraphs(p.description),
          points: p.highlights,
          tags: p.keywords,
          url: p.url,
          job: from ? jobs[from.job].id : null,
          kin: from ? [{ id: jobs[from.job].id, title: work[from.job].name, how: from.how }] : [],
        }
      })
  for (const p of things) if (p.job) jobs.find((j) => j.id === p.job).kin.push({ id: p.id, title: p.title, how: p.kin[0].how })
  const side = extras.sideProject
  if (has('projects') && side.name)
    things.push({ id: 'projects-side', section: 'projects', lines: label(side.name), kicker: 'Side project', title: side.name, text: paragraphs(side.description), points: [], url: side.url, job: null, kin: [] })

  // one cluster of small cells for each group; skills listed without words of their own share one
  const groups = []
  if (has('skills')) {
    const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
    for (const k of skills) if (k.keywords.length) groups.push({ name: k.name, words: k.keywords })
    if (loose.length) groups.push({ name: groups.length ? 'Other skills' : '', words: loose })
  }
  const skillGroups = groups.map((g, i) => ({
    id: `skills-${i}`,
    name: g.name,
    items: g.words.map((text, n) => {
      const longest = Math.max(...text.split(/[\s-]+/).map(widthOf))
      const total = widthOf(text)
      // what is too long for a small cell gets a whole one, so that every word is there to read
      const size = longest > 13 || total > 30 ? 'full' : longest > 10 || total > 21 ? 'tight' : 'small'
      return { id: `skills-${i}-${n}`, section: `skills-${i}`, text, lid: text.split(' ').map(divide).join(' '), size }
    }),
  }))

  const schools = !has('education')
    ? []
    : education.map((e, i) => {
        const title = [e.studyType, e.area].filter(Boolean).join(' in ')
        return {
          id: `education-${i}`,
          section: 'education',
          lines: label(e.area || e.studyType || e.institution),
          sub: period(e.startDate, e.endDate),
          kicker: captions.education,
          title: title || e.institution,
          under: title ? e.institution : '',
          when: period(e.startDate, e.endDate),
          text: [],
          points: [],
          url: e.url,
          kin: [],
        }
      })

  const links = !has('contact')
    ? []
    : [
        basics.email && { name: 'Email', detail: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', detail: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), detail: p.username || plainUrl(p.url), href: p.url })),
      ]
        .filter(Boolean)
        .map((c, i) => ({ id: `contact-${i}`, section: 'contact', lines: label(c.name, 13), ...c }))

  const written = [basics.name, basics.label, basics.summary].join(' ')
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && count(written, RTL) > count(written, /\p{L}/gu) / 2)

  return {
    rtl,
    captions,
    name: basics.name,
    role: basics.label,
    where: place(basics.location),
    line,
    rest,
    notes,
    jobs,
    projects: things,
    skillGroups,
    schools,
    links,
  }
}
