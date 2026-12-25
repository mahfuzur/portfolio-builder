// Turns a résumé and the settings into the pages of the site. Everything the page says about the person comes from here.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const KEYS = ['home', 'work', 'made', 'know', 'school', 'mail']
const PER_PAGE = 10 // projects on one page
const SPLIT = 15 // with more jobs than this the list is cut in two
const RECENT = 8
const LONG = 320 // letters in a part of Home that is too long to stand beside another

// The site's own words. `settings.words` replaces any of them.
const WORDS = {
  welcome: 'Welcome to',
  home: 'Home',
  work: 'My Work',
  made: 'Things I Made',
  know: 'What I Know',
  school: 'School',
  mail: 'Mail Me',
  find: 'Find Me',
  guestbook: 'My Guestbook',
  about: 'About me',
  come: 'Come on in',
  here: 'This is what I have put up so far:',
  why: 'Why I do this',
  how: 'How I work',
  outside: 'When I am not working',
  next: 'What I would like next',
  interests: 'Interests',
  fresh: "What's new",
  new: 'NEW!',
  updated: 'This page was last updated on {date}.',
  news: 'Last updated with news from {date}.',
  construction: 'This site is under construction',
  soon: 'Coming soon',
  back: 'Back',
  recent: 'Recent',
  older: 'Older',
  previous: 'Previous',
  following: 'Next',
  nextPage: 'Next page',
  previousPage: 'Previous page',
  page: 'page {n} of {of}',
  more: 'Read more',
  where: 'Where',
  when: 'When',
  kind: 'Filed under',
  web: 'On the web',
  now: 'now',
  same: 'Around the same time',
  side: 'On the side',
  also: 'And also',
  email: 'Email',
  website: 'Website',
  sign: 'Sign my guestbook',
  close: 'Close the form',
  yourName: 'Your name',
  yourPlace: 'Where you are from (if you like)',
  yourText: 'Your message',
  subject: 'Guestbook',
  send: 'Send it by email',
  signHelp: 'The button writes an email for you to send. Nothing leaves this page before that.',
  sent: 'Your email program should be open now, with your entry in it. Press send there and it is on its way.',
  again: 'Open the email again',
  yours: 'Your entry. Only you can see it here, until it is published.',
  remove: 'Take it away',
  sample: 'sample entry',
  first: 'This is your first visit. Hello!',
  visits: 'You have been here {n} times.',
  counted: 'Counted in your browser only.',
  hello: 'Hello! Glad you came.',
  still: 'Stop the blinking',
  blink: 'Start the blinking',
  badge1: 'Looks fine | at any size',
  badge2: 'Works with | a keyboard',
  badge3: 'No plug-ins | needed',
}

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all)

// Comic Neue covers Western European letters. Any other letter moves the whole title to the rounded sans.
export const face = (text) => (/^[\u0000-\u00ff\u2013\u2014\u2018-\u201d\u2026]*$/.test(text) ? 'comic' : 'round')

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// "2024-06-14" -> "14 June 2024", "2024-06" -> "June 2024", "2024" -> "2024"
export function longDate(date) {
  const [y, m, d] = String(date).split('-')
  return [d && Number(d), m && MONTHS[Number(m) - 1], y].filter(Boolean).join(' ')
}
const DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/

// "Dr. Ada wrote it. Then…": a full stop after an initial or a short title does not end a sentence
const SHORT = /(^|[\s(])(\p{Lu}\p{L}{0,2}|e\.g|i\.e|etc|approx|no|vs)\.$/u
export function firstSentence(text) {
  const ends = /[.!?؟۔।]+["'”’)\]]*(?=\s)|[。！？]+[”’」』）]*/gu
  for (let m = ends.exec(text); m; m = ends.exec(text)) {
    const end = m.index + m[0].length
    const head = text.slice(0, end)
    const rest = text.slice(end).trim()
    if (SHORT.test(head) || /^\p{Ll}/u.test(rest)) continue
    return [head, rest]
  }
  return [text, '']
}

// A course that says it was passed with honours gets a ribbon.
const HONOURS = /\b(distinction|honou?rs|cum laude|first[- ]class|with merit|valedictorian|gold medal)\b|\(hons?\)/i

// right to left when the résumé has more letters that way than the other
function direction(resume) {
  const all = JSON.stringify([resume.basics.name, resume.basics.label, resume.basics.summary, resume.work.map((w) => [w.name, w.position, w.summary])])
  const right = (all.match(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) || []).length
  return right > (all.match(/\p{L}/gu) || []).length / 2 ? 'rtl' : 'ltr'
}

const years = (x) => (x.startDate ? [Number(x.startDate.slice(0, 4)), x.endDate ? Number(x.endDate.slice(0, 4)) : 9999] : null)
const overlap = (a, b) => {
  const [x, y] = [years(a), years(b)]
  return Boolean(x && y && x[0] <= y[1] && y[0] <= x[1])
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const own = settings?.words && typeof settings.words === 'object' ? settings.words : {}
  const w = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, typeof own[k] === 'string' && own[k] ? own[k] : v]))
  const span = (x) => period(x.startDate, x.endDate).replace(/now$/, w.now)
  const spanLong = (x) => {
    if (!x.startDate) return x.endDate ? longDate(x.endDate) : ''
    if (x.startDate === x.endDate) return longDate(x.startDate)
    return `${longDate(x.startDate)} – ${x.endDate ? longDate(x.endDate) : w.now}`
  }

  // --- small pages: one for each job, one for each project
  const jobs = work.map((x, i) => ({
    ...x,
    id: `work-${i + 1}`,
    title: x.position || x.name,
    employer: x.position ? x.name : '',
    span: span(x),
    spanLong: spanLong(x),
    paras: paragraphs(x.summary),
  }))
  const made = projects.map((x, i) => ({ ...x, id: `made-${i + 1}`, title: x.name, span: span(x), spanLong: spanLong(x), paras: paragraphs(x.description) }))
  const side = extras.sideProject
  if (side.name) {
    made.push({
      ...side,
      id: `made-${made.length + 1}`,
      title: side.name,
      side: true,
      span: '',
      spanLong: '',
      highlights: [],
      keywords: [],
      startDate: '',
      endDate: '',
      paras: paragraphs(side.description),
    })
  }

  // --- guestbook and links
  const book = (Array.isArray(settings?.guestbook) ? settings.guestbook : [])
    .filter((e) => e && typeof e.text === 'string' && e.text.trim())
    .map((e) => ({
      name: typeof e.name === 'string' ? e.name : '',
      from: typeof e.from === 'string' ? e.from : '',
      text: e.text,
      date: DATE.test(e.date) ? longDate(e.date) : '',
      sample: e.sample === true,
    }))
  const links = [
    basics.email && { name: w.email, text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: w.website, text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  // --- which pages there are
  const wanted = Array.isArray(settings?.pages) ? settings.pages : KEYS
  const full = {
    home: true,
    work: jobs.length > 0,
    made: made.length > 0,
    know: skills.length > 0,
    school: education.length > 0,
    mail: links.length + book.length > 0,
  }
  const soon = settings?.emptyPages === 'coming-soon'
  const titles = { ...w, mail: basics.email || !full.mail ? w.mail : links.length ? w.find : w.guestbook }
  const nav = KEYS.filter((k) => k === 'home' || (wanted.includes(k) && (full[k] || soon))).map((k) => ({ id: k, title: titles[k], empty: !full[k] }))
  const has = (k) => nav.some((n) => n.id === k && !n.empty)

  // --- what is new: a job from the day it began, a project from the day it was finished
  const latest = (x) => (x.id.startsWith('work') ? x.startDate || x.endDate : x.endDate || x.startDate)
  const news = [...(has('work') ? jobs : []), ...(has('made') ? made : [])]
    .filter(latest)
    .map((x) => ({ id: x.id, title: x.title, note: x.employer || '', date: latest(x), year: latest(x).slice(0, 4) }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  const updated = DATE.test(settings?.updated || '')
    ? fill(w.updated, { date: longDate(settings.updated) })
    : news.length
      ? fill(w.news, { date: longDate(news[0].date) })
      : ''

  // --- pages in the order a reader without scripts meets them
  const pages = []
  const around = (x, others) => others.filter((o) => overlap(x, o)).slice(0, 6)
  const chain = (list, kind, parentOf) =>
    list.forEach((x, i) =>
      pages.push({
        kind,
        id: x.id,
        parent: kind === 'job' ? 'work' : 'made',
        up: parentOf(i),
        title: x.title,
        item: x,
        before: list[i - 1],
        after: list[i + 1],
      }),
    )

  for (const n of nav) {
    if (n.empty) {
      pages.push({ kind: 'soon', id: n.id, title: n.title })
    } else if (n.id === 'work') {
      const parts =
        jobs.length > SPLIT
          ? [
              { id: 'work-recent', title: w.recent, jobs: jobs.slice(0, RECENT) },
              { id: 'work-older', title: w.older, jobs: jobs.slice(RECENT) },
            ]
          : [{ id: '', title: '', jobs }]
      pages.push({ kind: 'work', id: 'work', title: n.title, parts })
      chain(
        jobs.map((j) => ({ ...j, around: has('made') ? around(j, made) : [] })),
        'job',
        () => 'work',
      )
    } else if (n.id === 'made') {
      const of = Math.ceil(made.length / PER_PAGE)
      const at = (p) => (p === 0 ? 'made' : `made-page-${p + 1}`)
      for (let p = 0; p < of; p++) {
        pages.push({
          kind: 'made',
          id: at(p),
          parent: 'made',
          title: n.title,
          list: made.slice(p * PER_PAGE, (p + 1) * PER_PAGE),
          n: p + 1,
          of,
          prev: p > 0 && at(p - 1),
          next: p < of - 1 && at(p + 1),
        })
      }
      chain(
        made.map((m) => ({ ...m, around: has('work') ? around(m, jobs) : [] })),
        'thing',
        (i) => at(Math.floor(i / PER_PAGE)),
      )
    } else pages.push({ kind: n.id, id: n.id, title: n.title })
  }

  // --- home
  const [opening, ...others] = paragraphs(basics.summary)
  const [first, rest] = opening ? firstSentence(opening) : ['', '']
  const now = jobs.find((j) => !j.endDate)
  const sentence = first || basics.label || (now ? [now.position, now.name].filter(Boolean).join(', ') : '')
  const city = place(basics.location)
  const line = [first ? basics.label : '', city].filter(Boolean).join(', ')
  const about = [rest, ...others].filter(Boolean)
  const parts = [
    [w.why, paragraphs(extras.why)],
    [w.how, paragraphs(extras.how)],
    [w.outside, paragraphs(extras.outside), interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))],
    [w.next, paragraphs(extras.next)],
  ]
    .map(([title, paras, list = []]) => ({ title, paras, list }))
    .filter((p) => p.paras.length || p.list.length)
  // They stand two by two. A long one, and one with nobody beside it, takes the whole width.
  const long = (p) => p && [...p.paras, ...p.list].join(' ').length > LONG
  for (let i = 0; i < parts.length; i++) {
    if (long(parts[i]) || !parts[i + 1] || long(parts[i + 1])) parts[i].wide = true
    else i++
  }

  // --- skills: groups with a list of their own, then the single ones together
  const groups = skills.filter((g) => g.keywords.length).map((g) => ({ title: g.name, list: g.keywords }))
  const single = skills.filter((g) => !g.keywords.length).map((g) => g.name)
  if (single.length) groups.push({ title: groups.length ? w.also : '', list: single })

  return {
    w,
    dir: direction(resume),
    name: basics.name,
    // the longest piece that cannot be broken, in letters: the heading is never set wider than this allows
    longest: Math.max(...basics.name.split(/[\s-]+/).map((t) => [...t].length)),
    size: basics.name.length > 32 ? 'small' : basics.name.length > 18 ? 'medium' : 'large',
    sentence,
    updated,
    nav,
    pages,
    // an address inside a page, such as #guestbook, opens the page it is in
    inside: { guestbook: 'mail', 'work-recent': 'work', 'work-older': 'work' },
    news: news.slice(0, 4),
    newest: news[0]?.id,
    home: { line, about, parts },
    groups,
    school: education.map((e) => {
      const course = [e.studyType, e.area].filter(Boolean).join(', ')
      return { title: course || e.institution, at: course ? e.institution : '', url: e.url, span: span(e), ribbon: HONOURS.test(course) }
    }),
    links,
    book,
    hasBook: has('mail') && Boolean(basics.email || book.length),
    email: basics.email,
  }
}
