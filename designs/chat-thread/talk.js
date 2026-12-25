// Turns a résumé into a conversation: questions the visitor can ask, and the
// messages that answer them. Both the thread and the plain page are drawn from this.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const LIMIT = 280 // characters in one bubble at most
const RECENT = 3 // jobs that get a bubble of their own; the rest are in the full list
const CARDS = 4 // projects shown before "What else have you made?" is offered
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export const TOPICS = ['who', 'work', 'made', 'skills', 'study', 'why', 'how', 'side', 'outside', 'next', 'reach']

// what each answer leads on to, when those are there and not yet asked
const LEADS = {
  who: ['why', 'outside'],
  skills: ['how', 'made'],
  study: ['work'],
  why: ['how', 'next'],
  how: ['made', 'why'],
  side: ['outside'],
  outside: ['side', 'why'],
  next: ['reach'],
}

/* ---------- words ---------- */

const ABBREVIATION = /(?:^|\s)(?:\p{Lu}|Dr|Mr|Mrs|Ms|St|Prof|Sr|Jr|No|vs|approx|e\.g|i\.e)\.$/u

// "One. Two! 三。四。" -> four sentences. "Dr. Moss" and "1.2 km" stay whole.
export function sentences(text) {
  const out = []
  const parts = text
    .replace(/\s+/g, ' ')
    .replace(/([.!?…؟۔]["'”’)\]]*)\s+/g, '$1\u0000 ')
    .replace(/([。！？]["”’」』）]*)/g, '$1\u0000')
    .split('\u0000')
  for (const part of parts) {
    const last = out[out.length - 1]
    if (last && (ABBREVIATION.test(last) || /^\s*\p{Ll}/u.test(part))) out[out.length - 1] = last + part
    else if (part.trim()) out.push(part)
  }
  return out.map((x) => x.trim())
}

// a run of text cut so that every piece fits one bubble, at a space when there is one
function cut(text) {
  const out = []
  let rest = text
  while (rest.length > LIMIT) {
    const at = rest.lastIndexOf(' ', LIMIT)
    let n = at > LIMIT / 2 ? at : LIMIT
    if (/[\uD800-\uDBFF]/.test(rest[n - 1])) n -= 1 // never through the middle of one character
    out.push(rest.slice(0, n).trim())
    rest = rest.slice(n).trim()
  }
  return rest ? [...out, rest] : out
}

// each paragraph is a bubble; a long one is split at sentence ends
export function bubbles(text) {
  return paragraphs(text).flatMap((p) => {
    const flat = p.replace(/\s+/g, ' ')
    if (flat.length <= LIMIT) return [flat]
    const out = []
    for (const s of sentences(flat).flatMap(cut)) {
      const last = out[out.length - 1]
      if (last && last.length + s.length < LIMIT) out[out.length - 1] = `${last} ${s}`
      else out.push(s)
    }
    return out
  })
}

// Ordinary words a job title starts with. Only these are put in lower case inside a
// sentence, so "CTO", "German teacher" and "Java developer" stay as they were written.
const COMMON =
  /^(accountant|actor|administrator|advisor|analyst|animator|architect|artist|assistant|associate|author|baker|barista|bookkeeper|builder|business|buyer|carpenter|chef|chemist|civil|clerk|coach|community|composer|consultant|content|cook|copywriter|curator|customer|dancer|data|dentist|deputy|designer|developer|director|doctor|editor|electrician|engineer|event|farmer|film|finance|freelance|front-end|full-stack|garden|gardener|general|graduate|graphic|head|illustrator|independent|industrial|intern|interior|journalist|junior|landscape|lawyer|lead|lecturer|librarian|machinist|maker|manager|marketing|mechanic|midwife|musician|nurse|office|operations|painter|pharmacist|photographer|physiotherapist|pilot|planner|plumber|potter|principal|producer|product|professor|programmer|project|researcher|sales|scientist|secretary|senior|shop|social|software|staff|student|surveyor|teacher|teaching|technician|therapist|trainee|translator|tutor|urban|vet|veterinary|visual|waiter|web|writer)$/i
const vowel = (w) => (/^[A-Z][A-Z]|^[A-Z][a-z]?[A-Z]/.test(w) ? /^[AEFHILMNORSX]/.test(w) : /^[aeiou]/i.test(w))
const article = (w) => (vowel(w) ? `an ${w}` : `a ${w}`)

// "Junior designer" -> "a junior designer". Empty when the title is better left alone.
function role(title) {
  const words = title.split(/\s+/)
  const plain = COMMON.test(words[0]) && words.slice(1).every((w) => !/^\p{Lu}\p{Ll}/u.test(w))
  if (!plain || title.length > 60 || /[,/|&()]/.test(title)) return ''
  const low = title[0].toLowerCase() + title.slice(1)
  // "head of design", "director of research" take no article
  return / of /.test(low) ? low : article(low)
}
const asRole = (title) => (title ? `, as ${role(title) || title}` : '')

const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const stop = (text) => (/[.!?…。！？؟]["'”’)]*$/.test(text) ? text : `${text}.`)
const short = (text, n = 34) => ([...text].length > n ? `${[...text].slice(0, n - 1).join('').trimEnd()}…` : text)

// "from 2016 to 2021", "since 2021", "in 2019"
function span(start, end) {
  const [a, b] = [year(start), year(end)]
  if (a && b) return a === b ? `in ${a}` : `from ${a} to ${b}`
  return a ? `since ${a}` : b ? `until ${b}` : ''
}

export function initials(name) {
  const words = name.split(/\s+/).filter((w) => /^[^\p{L}]*\p{L}/u.test(w))
  const full = words.filter((w) => !w.endsWith('.'))
  const use = full.length ? full : words
  const first = (w) => (w.match(/\p{L}/u) || [''])[0].toUpperCase()
  if (!use.length) return [...name][0] || ''
  // scripts whose letters join, or that write a name without spaces, read better as one letter
  if (use.length === 1 || !/\p{Lu}/u.test(first(use[0]))) return first(use[0])
  return first(use[0]) + first(use[use.length - 1])
}

// right to left when most of the letters in the name and summary are
export function direction({ name, label, summary }) {
  const text = `${name} ${label} ${summary}`
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return rtl > (text.match(/\p{L}/gu) || []).length / 2 ? 'rtl' : 'ltr'
}

/* ---------- answers ---------- */

const say = (text) => ({ kind: 'text', text })
const says = (text) => bubbles(text).map(say)

function jobLine(w, i) {
  const when = span(w.startDate, w.endDate)
  const now = !w.endDate
  if (now && (i === 0 || w.startDate)) {
    const text = `I'm ${i ? 'also ' : ''}at ${w.name}${asRole(w.position)}`
    return w.startDate ? `${stop(text)} I've been there ${when}.` : stop(text)
  }
  const tail = `${w.name}${asRole(w.position)}${when ? `, ${when}` : ''}`
  if (i === 0) return stop(`Most recently I was at ${tail}`)
  if (now) return stop(`I've also worked at ${tail}`)
  return stop(i === 1 ? `Before that I was at ${tail}` : `And earlier, at ${tail}`)
}

function schoolLine(e) {
  const when = span(e.startDate, e.endDate)
  const [first] = e.studyType.split(' ')
  const kind = e.studyType && (/^[A-Z][A-Za-z.]*[A-Z.]|^(bachelor|master|doctor|diploma|certificate|degree)/i.test(first) ? article(e.studyType) : e.studyType)
  if (e.area) return stop(`I studied ${e.area} at ${e.institution}${when ? `, ${when}` : ''}${kind ? `, for ${kind}` : ''}`)
  return stop(`I was at ${e.institution}${when ? `, ${when}` : ''}${kind ? `, for ${kind}` : ''}`)
}

const linkCard = (p) => ({
  kind: 'link',
  name: p.name,
  text: p.description,
  url: p.url,
  meta: [p.url && host(p.url), period(p.startDate, p.endDate)].filter(Boolean),
  tags: p.keywords || [],
})

const countOf = (n, one, many) => (n === 1 ? `One ${one}` : `${NUMBERS[n] || n} ${many}`)

// only a list with dates can be seen to be in order
const inOrder = (items) => (items.every((x) => x.startDate || x.endDate) ? ', newest first' : '')

// Every question there is, by id: { id, q, messages, leads, parent }. A part of the
// résumé with nothing in it has no question.
export function conversation(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const asks = {}
  const add = (id, q, messages, more = {}) => {
    if (messages.length) asks[id] = { id, q, messages, leads: LEADS[id] || [], ...more }
  }

  /* the opening: a greeting, one sentence, an invitation */
  const paras = paragraphs(basics.summary)
  const firstPara = paras.length ? sentences(paras[0]) : []
  const isa = role(basics.label)
  const whoLine = isa
    ? `I'm ${isa}${where ? `, based in ${where}` : ''}.`
    : basics.label
      ? `In a few words: ${stop(basics.label)}${where ? ` I'm based in ${stop(where)}` : ''}`
      : where && `I'm based in ${stop(where)}`
  // without a summary the sentence comes from the label, then from the first job, then from the first school
  const job = work[0]
  const trade = job && !job.endDate && role(job.position)
  const spare = whoLine || (trade && stop(`I'm ${trade} at ${job.name}`)) || (job && jobLine(job, 0)) || (education[0] && schoolLine(education[0])) || ''
  const intro = firstPara[0] || spare
  const rest = [firstPara.slice(1).join(' '), ...paras.slice(1)].filter(Boolean).join('\n\n')

  add('who', 'Who are you?', [...(firstPara.length && whoLine ? says(whoLine) : []), ...says(rest)])

  /* work */
  if (work.length) {
    const told = work.map((w, i) => ({ ...w, i })).filter((w) => w.summary || w.highlights.length)
    const long = work.length > RECENT
    const kids = [...(long ? ['jobs'] : []), ...told.map((w) => `job-${w.i}`)]
    add('work', 'Where have you worked?', work.slice(0, RECENT).flatMap((w, i) => says(jobLine(w, i))), { leads: kids })
    if (long)
      add(
        'jobs',
        'Can I see the full list?',
        [
          say(`Here you go. All ${NUMBERS[work.length]?.toLowerCase() || work.length}${inOrder(work)}.`),
          { kind: 'list', title: 'Where I have worked', rows: work.map((w) => [w.name, w.position, period(w.startDate, w.endDate)]) },
        ],
        { parent: 'work', leads: kids }
      )
    for (const w of told) {
      const twin = told.some((x) => x.i !== w.i && x.name === w.name)
      const when = twin && period(w.startDate, w.endDate)
      add(`job-${w.i}`, `And ${short(w.name)}${when ? `, ${when}` : ''}?`, [...says(w.summary), ...points(w.highlights, w.name)], { parent: 'work', leads: kids })
    }
  }

  /* projects */
  if (projects.length) {
    const told = projects.map((p, i) => ({ ...p, i })).filter((p) => p.highlights.length)
    const first = projects.length <= CARDS + 1 ? projects.length : CARDS
    const kids = [...told.filter((p) => p.i < first).map((p) => `made-${p.i}`)]
    const later = projects.slice(first)
    const all = later.length ? [...kids.slice(0, 2), 'else', ...kids.slice(2)] : kids
    const opening = later.length
      ? `Quite a few things. Here are ${NUMBERS[first].toLowerCase()} of them.`
      : projects.length === 1
        ? 'This one, above all.'
        : `${countOf(projects.length, 'thing', 'things')}${inOrder(projects)}.`
    add('made', 'What have you made?', [say(opening), ...projects.slice(0, first).map(linkCard)], { leads: all })
    if (later.length)
      add('else', 'What else have you made?', [say(`${countOf(later.length, 'more', 'more')}.`), ...later.map(linkCard)], {
        parent: 'made',
        leads: told.filter((p) => p.i >= first).map((p) => `made-${p.i}`),
      })
    for (const p of told)
      add(`made-${p.i}`, `${short(p.name, 30)}?`, points(p.highlights, p.name), {
        parent: p.i < first ? 'made' : 'else',
        leads: all,
      })
  }

  /* the rest of the résumé */
  if (skills.length)
    add('skills', 'What are you good at?', [
      say(skills.length === 1 ? 'This, mostly.' : `${countOf(skills.length, 'area', 'areas')}, mostly. Here is what is in each.`),
      { kind: 'skills', title: 'What I am good at', areas: skills },
    ])
  add('study', 'What did you study?', education.length ? says(education.map(schoolLine).join(' ')) : [])
  add('why', 'Why this work?', says(extras.why))
  add('how', 'How do you work?', says(extras.how))
  const side = extras.sideProject
  if (side.name) add('side', 'Any side projects?', [say(`One. It's called ${stop(side.name)}`), linkCard(side)])
  add(
    'outside',
    'And outside work?',
    extras.outside ? says(extras.outside) : interests.length ? says(`A few things: ${stop(list(interests.map((i) => i.name)))}`) : []
  )
  add('next', 'What comes next?', says(extras.next))

  /* contact: a card with a row for each way, and the résumé as a document */
  const rows = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ].filter(Boolean)
  const doc = { kind: 'doc', name: basics.name }
  if (rows.length)
    add('reach', 'How do I reach you?', [
      say(rows.length === 1 ? 'This will reach me.' : 'Any of these will reach me.'),
      { kind: 'contact', name: basics.name, label: basics.label, where, rows },
      doc,
    ])
  else add('reach', 'Can I have your résumé?', [say('Of course. It is all on one page.'), doc])

  /* the settings: answers written by hand, and which questions there are */
  for (const id of TOPICS) {
    const own = [settings?.answers?.[id]].flat().filter((t) => typeof t === 'string' && t.trim())
    if (own.length && asks[id]) asks[id].messages = [...own.flatMap(says), ...asks[id].messages.filter((m) => m.kind !== 'text')]
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : TOPICS
  const topics = [...new Set(wanted)].filter((id) => TOPICS.includes(id) && asks[id])

  return {
    asks,
    topics,
    opening: [{ kind: 'hello', text: basics.name }, ...says(intro), ...(topics.length ? [say('Ask me anything from the list below.')] : [])],
    intro,
  }
}

// one bubble for each highlight, or a card when there are many
function points(items, name) {
  if (items.length <= 3) return items.flatMap((t) => says(t))
  return [{ kind: 'points', title: name, items }]
}

// the subject a question belongs to, by way of its parents
const subject = (talk, id) => (talk.asks[id].parent ? subject(talk, talk.asks[id].parent) : id)

// The questions for the tray, best first: what the last answer leads to, then the
// subjects not yet raised, then follow-ups passed by earlier.
export function suggest(talk, asked) {
  const open = (id) => talk.asks[id] && !asked.includes(id) && talk.topics.includes(subject(talk, id))
  const last = talk.asks[asked[asked.length - 1]]
  const follow = (last?.leads || []).filter(open).slice(0, 3)
  const topics = talk.topics.filter((id) => open(id) && id !== 'reach')
  const passed = Object.keys(talk.asks).filter((id) => open(id) && talk.asks[id].parent && asked.includes(talk.asks[id].parent))
  const rest = [...new Set([...topics, ...passed])].filter((id) => !follow.includes(id))
  const reach = open('reach') && !follow.includes('reach') ? ['reach'] : []
  return [...follow, ...rest.slice(0, 5 - follow.length - reach.length), ...reach]
}

// The whole exchange in order, each subject with its follow-ups, for the plain page.
// The document card is left out: it would only lead back to that page.
export const everything = (talk) =>
  talk.topics
    .map((id) => ({
      ...talk.asks[id],
      messages: talk.asks[id].messages.filter((m) => m.kind !== 'doc'),
      more: Object.values(talk.asks).filter((a) => a.parent && subject(talk, a.id) === id),
    }))
    .filter((a) => a.id !== 'reach' || a.messages.some((m) => m.kind === 'contact'))
