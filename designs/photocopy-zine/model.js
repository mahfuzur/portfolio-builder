// Turns a résumé into the pages of the booklet. A part with nothing in it was never stapled in.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const PARTS = ['about', 'work', 'projects', 'skills', 'education', 'extras', 'contact']
const JOB_PAGES = 8
const PER_REVIEW_PAGE = 3
const SCRAP = 520 // letters that fit on one typed scrap before the text carries on to the next

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const day = (d) => (d.length > 4 ? `${MONTHS[+d.slice(5, 7) - 1] || ''} ${d.slice(0, 4)}`.trim() : d)
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

function firstSentence(text) {
  const line = text.replace(/\s+/g, ' ').trim()
  const s = (line.match(/^.*?(?:[.!?](?=\s|$)|[。！？।])/u) || [line])[0]
  return s.length > 190 ? `${s.slice(0, 180).replace(/\s+\S*$/, '')}…` : s
}

// Cuts long text into scraps, between paragraphs first, then sentences, then words.
export function scraps(text, max = SCRAP) {
  const out = [[]]
  let room = max
  const put = (p) => {
    if (p.length > room && out[out.length - 1].length) {
      out.push([])
      room = max
    }
    out[out.length - 1].push(p)
    room -= p.length
  }
  for (const p of Array.isArray(text) ? text : paragraphs(text)) {
    if (p.length <= max) {
      put(p)
      continue
    }
    let line = ''
    for (const s of p.match(/[^.!?。！？।]+[.!?。！？।]*\s*/gu) || [p])
      for (const w of s.length > max ? s.match(/\S{1,60}\s*/g) : [s]) {
        if (line && (line + w).length > max) {
          put(line.trim())
          line = ''
        }
        line += w
      }
    if (line.trim()) put(line.trim())
  }
  return out.filter((s) => s.length)
}

// how long a finished job lasted, when both ends name a month
function span(a, b) {
  if (a.length < 7 || b.length < 7) return ''
  const months = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1
  if (months < 1) return ''
  const y = Math.floor(months / 12)
  return [y && count(y, 'year'), months % 12 && count(months % 12, 'month')].filter(Boolean).join(' ')
}

const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

export function booklet(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings.sections) ? settings.sections : PARTS
  const on = (k) => wanted.includes(k)
  const own = settings.underneath && typeof settings.underneath === 'object' ? settings.underneath : {}
  // the owner's own line for what lies under a thing, by that thing's name
  const under = (name, otherwise) => (typeof own[name] === 'string' && own[name].trim() ? { is: 'note', text: own[name].trim(), told: true } : otherwise)

  const now = work.find((w) => !w.endDate) || work[0]
  const job = now ? [now.position, now.name].filter(Boolean).join(', ') : ''
  const sentence = basics.summary ? firstSentence(basics.summary) : on('work') || !basics.label ? job : ''
  const whole = basics.summary.replace(/\s+/g, ' ').trim()

  const pages = []
  const add = (type, part, title, rest) => pages.push({ type, part, title, n: pages.length + 2, ...rest })

  if (on('about')) {
    const summary = whole && whole !== sentence ? scraps(basics.summary) : []
    const why = scraps(extras.why)
    const how = scraps(extras.how)
    if (summary.length + why.length + how.length) add('about', 'About', 'About', { summary, why, how, under: under('about', basics.label ? { is: 'note', text: basics.label } : null) })
  }

  if (on('work') && work.length) {
    const jobs = work.map((w, i) => {
      const before = work[i + 1]
      const title = w.position || w.name
      const earlier = before && (before.position && before.position !== title ? before.position : before.name !== title ? before.name : '')
      const lasted = span(w.startDate, w.endDate)
      const precise = [w.startDate, w.endDate].some((d) => d.length > 4)
      return {
        ...w,
        title,
        at: w.position ? w.name : '',
        years: period(w.startDate, w.endDate),
        text: scraps(w.summary),
        points: chunk(w.highlights, Math.max(1, Math.ceil(w.highlights.length / 3))),
        under: {
          title: under(w.name, earlier ? { is: 'crossed', text: earlier } : null),
          text: lasted ? { is: 'note', text: `${lasted}, all told` } : null,
          years: precise ? { is: 'note', text: w.endDate ? `${day(w.startDate)} to ${day(w.endDate)}` : `since ${day(w.startDate)}` } : null,
        },
      }
    })
    jobs.slice(0, JOB_PAGES).forEach((j, i) => add('job', 'Work', j.title, { job: j, i }))
    const rest = jobs.slice(JOB_PAGES)
    if (rest.length) add('back', 'Back issues', 'Back issues', { lists: chunk(rest, 8) })
  }

  if (on('projects') && projects.length) {
    const reviews = projects.map((p) => {
      const from = +p.startDate.slice(0, 4), to = +(p.endDate || p.startDate).slice(0, 4)
      const jobPage = from && pages.find((g) => g.type === 'job' && g.job.startDate && +g.job.startDate.slice(0, 4) <= from && (!g.job.endDate || +g.job.endDate.slice(0, 4) >= to))
      return {
        ...p,
        years: period(p.startDate, p.endDate),
        under: under(p.name, jobPage ? { is: 'note', text: `same years as p. ${jobPage.n}` } : p.keywords.length ? { is: 'note', text: p.keywords[0] } : null),
      }
    })
    const sets = chunk(reviews, PER_REVIEW_PAGE)
    sets.forEach((set, i) => add('reviews', 'Projects', i ? 'More projects' : 'Projects', { set, i }))
  }

  if (on('skills') && skills.length) {
    // groups with nothing under them become one list of their own
    const pads = skills.filter((k) => k.keywords.length)
    const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
    if (loose.length) pads.push({ name: '', keywords: loose })
    add('skills', 'Skills', 'Can do', { pads: pads.map((k) => ({ ...k, under: under(k.name, { is: 'note', text: `${k.keywords.length} ticked` }) })) })
  }

  if (on('education') && education.length)
    add('school', 'Education', 'Education', {
      slips: education.map((e) => ({
        ...e,
        title: [e.studyType, e.area].filter(Boolean).join(', '),
        out: e.startDate,
        back: e.endDate,
        under: under(e.institution, null),
      })),
    })

  if (on('extras')) {
    const side = extras.sideProject
    const outside = scraps(extras.outside)
    const next = scraps(extras.next)
    if (outside.length || next.length || side.name || interests.length)
      add('loose', 'Loose ends', 'Loose ends', { outside, next, side: side.name ? { ...side, under: under(side.name, null) } : null, interests })
  }

  if (on('contact')) {
    const lines = [
      basics.email && ['Email', basics.email, `mailto:${basics.email}`],
      basics.url && ['Website', plainUrl(basics.url), basics.url],
      ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
    ].filter(Boolean)
    if (lines.length) add('contact', 'Write back', 'Write back!', { lines, name: basics.name, where: place(basics.location) })
  }

  // the list on the cover: one line for each part, with its first and last page
  const inside = []
  for (const p of pages) {
    const line = inside.find((l) => l.part === p.part)
    if (line) line.to = p.n
    else inside.push({ part: p.part, from: p.n, to: p.n })
  }

  const has = (type) => pages.some((p) => p.type === type)
  const tally = [has('job') && count(work.length, 'job'), has('reviews') && count(projects.length, 'project'), has('school') && count(education.length, 'school')].filter(Boolean)

  return {
    cover: { name: basics.name, label: basics.label, where: place(basics.location), sentence, inside, under: { name: under('name', null), sentence: under('sentence', tally.length ? { is: 'note', text: `${tally.join(', ')}. all in here` } : null), label: under('label', job && job !== sentence ? { is: 'note', text: job } : null) } },
    pages,
  }
}
