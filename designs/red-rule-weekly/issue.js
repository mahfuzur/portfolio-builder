// Turns a résumé into one issue of a weekly review: a list of pieces, each with a headline that claims something.
//
// Two voices, kept apart. Everything about the person is the résumé's own wording ("text").
// The review's own remarks ("ours") are set in italics and say only what can be counted from the résumé.
import { host, paragraphs, period as years, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'outside', 'contact']
const FULL = 8 // numbered pieces in an issue
const BRIEF = 5 // jobs an "In brief" piece holds before the rest become "Earlier"
const LINE = 84 // letters a headline can have and still fit three lines
const LONG = 400 // words after which a piece gets crossheads

/* ---------- words ---------- */

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const inWords = (n) => NUMBERS[n] || String(n)
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const many = (n, one, more = `${one}s`) => `${inWords(n)} ${n === 1 ? one : more}`
const tally = (text, re) => (text.match(re) || []).length

// Which letters a text is mostly written in.
export function scriptOf(text) {
  const all = tally(text, /\p{L}/gu)
  const latin = tally(text, /\p{Script=Latin}/gu)
  const cased = latin + tally(text, /[\p{Script=Cyrillic}\p{Script=Greek}]/gu)
  const rtl = tally(text, /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu)
  return { latin: !all || latin > all / 2, cased: !all || cased > all / 2, rtl: rtl > all / 2 }
}
// Words, or half the letters where a script puts no spaces between words.
const wordCount = (t) => Math.max(t.split(/\s+/).filter(Boolean).length, tally(t, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/gu) / 2)

const bare = (t) => t.replace(/[.。।]$/, '')
// A highlight is a line in a list; in running text it wants a full stop.
const sentence = (t) => (/[\p{L}\p{N})]$/u.test(t) && scriptOf(t).cased ? `${t}.` : t)

// The first sentence of a text and what follows it.
function firstSentence(text) {
  const m = text.match(/^([\s\S]{18,}?[.!?…])\s+([\s\S]+)$/) || text.match(/^([\s\S]+?[。！？؟।])\s*([\s\S]+)$/)
  return m ? [m[1], m[2]] : [text, '']
}

// Words that carry meaning, cut back so that "schoolyards" and "schoolyard" are one word.
const SMALL = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'its', 'our', 'their', 'all', 'new', 'other', 'work', 'working'])
const stems = (text) =>
  (text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !SMALL.has(w)).map((w) => (w.length > 4 ? w.replace(/(ies|y)$/, 'i').replace(/s$/, '') : w))

/* ---------- time ---------- */

function months(a, b) {
  const [ya, ma] = a.split('-').map(Number)
  const [yb, mb] = b.split('-').map(Number)
  return ma && mb ? (yb - ya) * 12 + mb - ma : null
}
// "four years and five months", "three years". Empty when the dates do not say.
function span(a, b) {
  if (!a || !b) return ''
  const m = months(a, b)
  if (m === null) {
    const y = Number(year(b)) - Number(year(a))
    return y > 0 ? many(y, 'year') : ''
  }
  if (m < 1) return ''
  return [Math.floor(m / 12) && many(Math.floor(m / 12), 'year'), m % 12 && many(m % 12, 'month')].filter(Boolean).join(' and ')
}

/* ---------- headlines ---------- */

// A headline is a claim, and the person's own highlights make the best ones: the first that fits three lines,
// passing over any that only repeats a project which has a piece of its own. A long one is cut at its first pause.
function claim(highlights, taken = []) {
  const options = highlights
    .map((h) => {
      const whole = bare(h)
      if (whole.length <= LINE) return { headline: whole, used: h }
      const clause = h.split(/[,;:]\s|\s[–—-]\s|[.!?]\s/)[0]
      return clause.length >= 14 && clause.length <= LINE ? { headline: bare(clause), used: '' } : null
    })
    .filter((o) => o && o.headline.length >= 8)
  const repeats = (o) => {
    const words = new Set(stems(o.headline))
    return taken.some((t) => t.length > 0 && t.every((w) => words.has(w)))
  }
  return options.find((o) => !repeats(o)) || options[0]
}

/* ---------- the issue ---------- */

export function makeIssue(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const work = on('work') ? resume.work : []
  const projects = on('projects') ? resume.projects : []
  const skills = on('skills') ? resume.skills : []
  const education = on('education') ? resume.education : []

  const everything = [
    basics.name, basics.label, basics.summary, extras.why, extras.how,
    ...work.flatMap((w) => [w.name, w.position, w.summary, ...w.highlights]),
    ...projects.flatMap((p) => [p.name, p.description, ...p.highlights]),
  ].join(' ')
  const script = scriptOf(everything)
  // A span of years never breaks over a line, and reads from left to right in every script.
  const period = (a, b) => {
    const t = years(a, b).replace('–', '\u2060–\u2060')
    return t && script.rtl ? `\u2066${t}\u2069` : t
  }
  const voice = settings?.voice !== false && script.latin
  const ours = (text) => (voice && text ? [{ ours: text }] : [])

  // The owner's own headline for a piece, if they wrote one.
  const own = settings?.headlines && typeof settings.headlines === 'object' ? settings.headlines : {}
  const written = (key) => (Object.hasOwn(own, key) && typeof own[key] === 'string' ? own[key].trim() : '')

  const contacts = on('contact')
    ? [
        basics.email && { text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ text: p.network || host(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  /* number one */
  function leader() {
    const said = on('about') ? paragraphs(basics.summary).map((text) => ({ text })) : []
    const why = on('about') ? paragraphs(extras.why) : []
    let headline = ''
    if (why.length) {
      const [first, rest] = firstSentence(why[0])
      if (bare(first).length <= LINE && (said.length || rest || why.length > 1)) {
        headline = bare(first)
        why.splice(0, 1, ...(rest ? [rest] : []))
      }
    } else if (said.length) {
      const [first, rest] = firstSentence(said[0].text)
      if (bare(first).length <= LINE && (rest || said.length > 1)) {
        headline = bare(first)
        said.splice(0, 1, ...(rest ? [{ text: rest }] : []))
      }
    }
    const body = [...said, ...why.map((text, i) => ({ text, cross: i ? '' : 'The reason' }))]
    if (!body.length) {
      const file = [work.length && many(work.length, 'post'), projects.length && many(projects.length, 'project')].filter(Boolean)
      body.push(
        ...ours(
          file.length
            ? `We have been given ${file.join(' and ')}, and no opening speech. The work will have to speak for itself.`
            : 'We have been given a name and nothing else. It is a start.'
        )
      )
    } else if (work.length + projects.length + skills.length) body.push(...ours('The evidence follows.'))
    return {
      key: 'about',
      id: 'leader',
      size: 'lead',
      kicker: 'Leader',
      byline: basics.name,
      dateline: basics.label,
      note: place(basics.location),
      headline: written('about') || headline || (script.latin ? `The case for ${basics.name}` : basics.name),
      body,
    }
  }

  /* jobs */
  const taken = projects.map((p) => [...new Set(stems(p.name))])
  const isBare = (w) => !w.summary && !w.highlights.length
  function essay(w, i) {
    const last = i === work.length - 1
    const found = claim(w.highlights, taken)
    let summary = paragraphs(w.summary)
    let headline = found?.headline
    if (!headline && summary.length) {
      const [first, rest] = firstSentence(summary[0])
      if (bare(first).length <= LINE && (rest || summary.length > 1)) {
        headline = bare(first)
        summary = [...(rest ? [rest] : []), ...summary.slice(1)]
      }
    }
    if (!headline) {
      const stay = span(w.startDate, w.endDate)
      if (!script.latin) headline = [w.position, w.name].filter(Boolean).join(' · ')
      else if (last && work.length > 1) headline = `The record begins at ${w.name}`
      else if (!w.endDate) headline = `The present post is at ${w.name}`
      else headline = stay ? `${cap(stay)} at ${w.name}` : `A spell at ${w.name}`
    }
    const rest = w.highlights.filter((h) => h !== found?.used)
    const stay = span(w.startDate, w.endDate)
    let close = ''
    if (!w.endDate) close = w.startDate ? 'No end date is given. We take that as a good sign.' : ''
    else if (last && work.length > 1) close = 'Every other post came after.'
    else if (stay) close = `${cap(stay)}, by our count.`
    return {
      key: w.name,
      id: `work ${w.name}`,
      size: 'full',
      kicker: w.name,
      url: w.url,
      note: period(w.startDate, w.endDate),
      dateline: w.position,
      headline: written(w.name) || headline,
      body: [...summary.map((text) => ({ text })), ...rest.map((h, n) => ({ text: sentence(h), cross: n ? '' : 'What was done' })), ...ours(close)],
    }
  }
  const post = (w) => (w.position && script.latin ? `${w.position} at ${w.name}` : [w.position, w.name].filter(Boolean).join(' · '))
  // Jobs with nothing but a title and dates, set as two-line items.
  function inBrief(list) {
    const first = list[0]
    return {
      key: 'brief',
      id: 'in-brief',
      size: 'brief',
      kicker: 'In brief',
      headline: list.length > 1 ? `${cap(many(list.length, 'post'))}, ${first.name} the latest` : post(first),
      note: list.length > 1 ? '' : period(first.startDate, first.endDate),
      items: list.length > 1 ? list.map((w) => ({ head: post(w), url: w.url, text: period(w.startDate, w.endDate) })) : [],
      body: [],
    }
  }
  const runIn = (head, when, texts, url) => ({ lead: head, url, text: [when && `${when}.`, ...texts.map(sentence)].filter(Boolean).join(' ') })
  function earlier(list) {
    const from = year(list[list.length - 1].startDate)
    return {
      key: 'earlier',
      id: 'earlier',
      size: 'full',
      kicker: 'Earlier',
      headline: written('earlier') || `${cap(many(list.length, 'post'))} came before${from ? `, going back to ${from}` : ''}`,
      note: from ? period(list[list.length - 1].startDate, list[0].endDate || list[0].startDate) : '',
      body: [...list.map((w) => runIn(post(w), period(w.startDate, w.endDate), [w.summary, ...w.highlights], w.url)), ...ours('One has to start somewhere, and that is where.')],
    }
  }

  /* projects */
  let pointed = 0
  function briefing(p) {
    const found = p.description ? claim(p.highlights) : undefined
    const when = span(p.startDate, p.endDate)
    // the résumé's link is the best last line there is
    const words = ['See for yourself:', 'Do not take our word for it:', 'The proof is at']
    const close = p.url ? [{ ours: voice ? words[pointed++ % words.length] : '', link: { text: plainUrl(p.url), href: p.url } }] : ours(when && `${cap(when)}, start to finish.`)
    return {
      key: p.name,
      id: `project ${p.name}`,
      size: 'short',
      kicker: 'Briefing',
      subject: written(p.name) || found ? p.name : '',
      note: period(p.startDate, p.endDate || p.startDate),
      dateline: p.keywords.join(', '),
      headline: written(p.name) || found?.headline || p.name,
      body: [...paragraphs(p.description).map((text) => ({ text })), ...p.highlights.filter((h) => h !== found?.used).map((h) => ({ text: sentence(h) })), ...close],
    }
  }
  const more = (list) => ({
    key: 'more',
    id: 'more-briefings',
    size: 'full',
    kicker: 'Briefings',
    headline: written('more') || `${cap(many(list.length, 'more project deserves', 'more projects deserve'))} a line`,
    body: list.map((p) => runIn(p.name, period(p.startDate, p.endDate || p.startDate), [p.description, ...p.highlights, p.keywords.join(', ')], p.url)),
  })

  /* how the work is done, and with what */
  function method() {
    let how = paragraphs(extras.how)
    let headline = ''
    const count = skills.reduce((n, k) => n + (k.keywords.length || 1), 0)
    if (how.length) {
      const [first, rest] = firstSentence(how[0])
      if (bare(first).length <= LINE && (rest || how.length > 1 || skills.length) && wordCount(first) > 3) {
        headline = bare(first)
        how = [...(rest ? [rest] : []), ...how.slice(1)]
      }
    }
    if (!headline) headline = how.length ? 'How the work gets done' : voice ? `${cap(many(count, 'skill'))}, listed without adjectives` : skills.slice(0, 3).map((k) => k.name).join(' · ')
    return {
      key: 'skills',
      id: 'method',
      size: 'full',
      kicker: 'Method',
      headline: written('skills') || headline,
      body: [
        ...how.map((text) => ({ text })),
        ...skills.map((k) => ({ lead: k.name, text: k.keywords.length ? sentence(k.keywords.join(', ')) : '', keywords: [k.name, ...k.keywords] })),
        ...ours(skills.length && how.length ? `That makes ${inWords(count)}. We stopped counting there.` : skills.length ? 'The adjectives we leave to others.' : ''),
      ],
    }
  }

  /* who gets a number */
  const pieces = [leader()]
  const hasMethod = skills.length > 0 || (on('about') && Boolean(extras.how))
  const room = FULL - 1 - (hasMethod ? 1 : 0)

  // jobs in order, with neighbouring bare ones gathered into one unit
  const units = []
  work.forEach((w, i) => {
    const prev = units[units.length - 1]
    if (!isBare(w)) units.push({ jobs: [w], make: () => essay(w, i) })
    else if (prev?.old) prev.jobs.push(w)
    // a full "In brief" with nothing but bare jobs after it hands the rest to "Earlier"
    else if (prev?.brief && prev.jobs.length >= BRIEF && work.length - i > 1 && work.slice(i).every(isBare)) {
      const jobs = [w]
      units.push({ old: true, jobs, make: () => earlier(jobs) })
    } else if (prev?.brief) prev.jobs.push(w)
    else {
      const jobs = [w]
      units.push({ brief: true, jobs, make: () => inBrief(jobs) })
    }
  })
  const forJobs = Math.min(units.length, Math.max(Math.ceil(room / 2), room - projects.length))
  const forProjects = Math.min(projects.length, room - forJobs)
  if (units.length > forJobs) {
    const old = units.slice(forJobs - 1).flatMap((u) => u.jobs)
    units.splice(forJobs - 1, Infinity, { make: () => earlier(old) })
  }
  pieces.push(...units.map((u) => u.make()))
  if (projects.length > forProjects) {
    pieces.push(...projects.slice(0, forProjects - 1).map(briefing))
    if (forProjects) pieces.push(more(projects.slice(forProjects - 1)))
  } else pieces.push(...projects.map(briefing))
  if (hasMethod) pieces.push(method())
  pieces.forEach((p, i) => (p.no = i + 1))

  // A skill's evidence: the numbers of the pieces that mention it.
  const texts = pieces.filter((p) => p.id.startsWith('work ') || p.id.startsWith('project ')).map((p) => ({
    no: p.no,
    words: new Set(stems([p.key, p.headline, p.dateline, ...p.body.map((b) => b.text || '')].join(' '))),
    tags: p.id.startsWith('project ') ? projects.filter((x) => x.name === p.key).flatMap((x) => x.keywords.map(stems)) : [],
  }))
  for (const p of pieces)
    for (const b of p.body)
      if (b.keywords) {
        const wantedWords = b.keywords.map((k) => [...new Set(stems(k))]).filter((k) => k.length)
        b.proof = texts
          .filter((t) => wantedWords.some((k) => (k.length > 1 && k.every((w) => t.words.has(w))) || t.tags.some((tag) => tag.length && tag.every((w) => k.includes(w)))))
          .map((t) => t.no)
        delete b.keywords
      }

  /* the one boxed aside */
  if (on('outside')) {
    const side = extras.sideProject
    const text = extras.outside || resume.interests.map((i) => i.name).join(', ')
    if (text || side.name) pieces[pieces.length - 1].aside = { head: 'Out of hours', paras: paragraphs(sentence(text)), side: side.name ? side : null }
  }

  /* unnumbered: background, and the letters page */
  if (education.length)
    pieces.push({
      key: 'education',
      id: 'background',
      size: 'note',
      label: 'Background',
      headline: 'Background',
      note: education.length === 1 ? period(education[0].startDate, education[0].endDate || education[0].startDate) : '',
      body: education.map((e) => {
        const course = [e.studyType, e.area].filter(Boolean).join(script.latin ? ' in ' : ' ')
        return { lead: e.institution, url: e.url, text: [course, education.length > 1 && period(e.startDate, e.endDate || e.startDate)].filter(Boolean).map((t) => sentence(t)).join(' ') }
      }),
    })
  const next = on('about') ? paragraphs(extras.next) : []
  if (contacts.length || next.length)
    pieces.push({
      key: 'contact',
      id: 'letters',
      size: 'full',
      label: contacts.length ? 'Letters' : 'What next',
      kicker: contacts.length ? 'Letters' : 'What next',
      headline: written('contact') || (!contacts.length ? 'There is more to come' : voice ? 'We have had our say, and the reply is yours' : 'Where to write'),
      body: [...ours(next.length > 0 && (voice ? 'On what should come next, the file is brief and to the point:' : '')), ...next.map((text) => ({ text })), ...ours(contacts.length > 0 && 'Offers, corrections and well-argued objections should be sent to:')],
      contacts,
    })

  /* ids, crossheads, the "next" line */
  const ids = new Set(['contents'])
  for (const p of pieces) {
    const base = slugify(p.id) || 'piece'
    p.id = base
    for (let n = 2; ids.has(p.id); n++) p.id = `${base}-${n}`
    ids.add(p.id)
    crossheads(p)
  }
  for (const p of pieces) for (const b of p.body) if (b.proof) b.proofIds = b.proof.map((n) => pieces[n - 1].id)
  pieces.forEach((p, i) => (p.next = pieces[i + 1] ? { id: pieces[i + 1].id, no: pieces[i + 1].no, headline: pieces[i + 1].headline } : null))

  const numbered = pieces.filter((p) => p.no)
  return {
    name: basics.name,
    label: basics.label,
    script,
    pieces,
    numbered,
    others: pieces.filter((p) => !p.no),
    standfirst: voice && numbered.length > 2 ? `${cap(many(numbered.length, 'piece'))} about one person. If time is short, the headlines alone will do.` : '',
  }
}

// A piece past 400 words is broken by small headings, only where a paragraph already ends.
function crossheads(p) {
  const total = p.body.reduce((n, b) => n + wordCount(b.text || ''), 0)
  const turns = ['To the point', 'Further', 'And then', 'What is more']
  let since = 0
  let turn = 0
  p.body.forEach((b, i) => {
    const named = b.cross
    delete b.cross
    if (total > LONG && i > 0 && b.text && !b.lead && (named || since > 170) && since > 60) {
      b.head = named || turns[turn++ % turns.length]
      since = 0
    }
    since += wordCount(b.text || '')
  })
}
