// Turns a résumé into a conversation: places, the lines spoken in them, and the questions that lead there.
import { host, paragraphs, period as years, place as whereabouts, plainUrl, year } from '../../lib/format'
import { PLACES, THING_COUNT, TIMES } from './places'

const LINE = 140 // the longest line, in letters
const SCENE = 8 // the most lines before the visitor is asked whether to go on
export const FEW = 4 // questions offered at once

// The questions of the main list, in the order they come up, and the place each is answered in.
export const TOPICS = ['work', 'study', 'made', 'why', 'skills', 'how', 'side', 'outside', 'next']
const SETTINGS = {
  about: ['doorway', 'dusk'],
  work: ['street', 'day'],
  study: ['study', 'dawn'],
  made: ['table', 'night'],
  why: ['street', 'gold'],
  skills: ['workplace', 'gold'],
  how: ['study', 'day'],
  side: ['window', 'night'],
  outside: ['window', 'dusk'],
  next: ['street', 'dawn'],
}
// jobs go round the clock, and round the four workrooms
const HOURS = ['day', 'gold', 'dawn', 'night', 'day', 'dusk']

const PLACE_NAMES = { doorway: 'The doorway', workplace: 'The workplace', study: 'The study room', table: 'The work table', street: 'The street', window: 'The window' }
const TIME_NAMES = { dawn: 'early', day: 'midday', gold: 'late afternoon', dusk: 'dusk', night: 'night' }
const HOUR = { dawn: 'early in the morning', day: 'in the middle of the day', gold: 'in low afternoon sun', dusk: 'at dusk', night: 'at night' }
const VIEWS = {
  doorway: 'A small house',
  workplace: 'A workroom with a long table, a big window and nobody in it',
  study: 'A study room with a bookcase, a desk and a blackboard',
  table: 'A work table under a lamp',
  street: 'An empty street of tall painted houses with flags strung across it',
  window: 'A window seen from inside, with a cup and a plant on the sill',
}
const picture = (place, time) => `${VIEWS[place]}, ${HOUR[time]}.${place === 'doorway' ? ' One window is lit.' : ''}`

// "2016–2021", never broken over two lines
const period = (a, b) => years(a, b).replace('–', '\u2060–\u2060')

/* ---------- text into lines ---------- */

const ABBREVIATION = /(?:^|\s)(?:\p{Lu}|Dr|Mr|Mrs|Ms|St|Prof|Sr|Jr|No|vs|approx|e\.g|i\.e)\.$/u

// "One. Two! 三。四。" is four sentences; "Dr. Moss" and "1.2 km" stay whole
function sentences(text) {
  const out = []
  const parts = text
    .replace(/\s+/g, ' ')
    .replace(/([.!?…؟۔।]["'”’)\]]*)\s+/g, '$1\u0000 ')
    .replace(/([。！？]["”’」』）]*)/g, '$1\u0000')
    .split('\u0000')
  for (const part of parts) {
    const last = out[out.length - 1]
    if (last && (ABBREVIATION.test(last) || /^\s*\p{Ll}/u.test(part))) out[out.length - 1] = last + part
    else if (part.trim()) out.push(part)
  }
  return out.map((x) => x.trim())
}

// letters that take the room of two count as two
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\u{20000}-\u{3fffd}]/u
const length = (text) => [...text].reduce((n, ch) => n + (WIDE.test(ch) ? 2 : 1), 0)

// cuts what is too long for one line: after a comma if there is a late one, else at a space
function cut(text) {
  const out = []
  let rest = [...text]
  while (length(rest.join('')) > LINE) {
    let n = 0
    for (let sum = 0; n < rest.length; n++) {
      sum += WIDE.test(rest[n]) ? 2 : 1
      if (sum > LINE) break
    }
    const head = rest.slice(0, n)
    const comma = head.findLastIndex((ch, i) => /[,;:、，；：،؛—–]/.test(ch) && (i === n - 1 || head[i + 1] === ' ' || WIDE.test(ch)))
    const space = head.lastIndexOf(' ')
    const pause = comma > n * 0.34
    if (pause) n = comma + 1
    else if (space > n * 0.4) n = space
    out.push(`${rest.slice(0, n).join('').trim()}${pause ? '' : '…'}`)
    rest = [...rest.slice(n).join('').trim()]
  }
  return rest.length ? [...out, rest.join('')] : out
}

// Said aloud, a line ends. Notes in a résumé often have no full stop, so they are given one;
// texts in scripts with a stop of their own are left as they are.
const close = (text) => (/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Arabic}\p{Script=Hebrew}\d%)"”’»]$/u.test(text) && !/https?:\S+$/.test(text) && !/[.!?…؟]\W$/u.test(text) ? `${text}.` : text)

// one sentence to a line; many short ones share lines so that nobody has to press on for ever
export function speak(text) {
  const all = paragraphs(text).flatMap((p) => sentences(close(p)).flatMap(cut))
  if (all.length <= SCENE - 2) return all
  const out = []
  for (const one of all) {
    const last = out[out.length - 1]
    if (last && length(last) + length(one) < LINE) out[out.length - 1] = `${last} ${one}`
    else out.push(one)
  }
  return out
}

/* ---------- the person's own words, put together from the résumé's fields ---------- */

// Ordinary words a job title starts with. Only these lose their capital inside a sentence,
// so "CTO", "German teacher" and "Java developer" stay as they were written.
const COMMON =
  /^(accountant|actor|administrator|advisor|analyst|animator|architect|artist|assistant|associate|author|baker|barista|bookkeeper|builder|business|buyer|carpenter|chef|chemist|civil|clerk|coach|community|composer|consultant|content|cook|copywriter|curator|customer|dancer|data|dentist|deputy|designer|developer|director|doctor|editor|electrician|engineer|event|farmer|film|finance|freelance|front-end|full-stack|garden|gardener|general|graduate|graphic|head|illustrator|independent|industrial|intern|interior|journalist|junior|landscape|lawyer|lead|lecturer|librarian|machinist|maker|manager|marketing|mechanic|midwife|musician|nurse|office|operations|painter|pharmacist|photographer|physiotherapist|pilot|planner|plumber|potter|principal|producer|product|professor|programmer|project|researcher|sales|scientist|secretary|senior|shop|social|software|staff|student|surveyor|teacher|teaching|technician|therapist|trainee|translator|tutor|urban|vet|veterinary|visual|waiter|web|writer)$/i
const article = (w) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`)

// "Junior designer" -> "a junior designer"; nothing when the title is better left alone
function role(title) {
  const words = title.split(/\s+/)
  const plain = COMMON.test(words[0]) && words.slice(1).every((w) => !/^\p{Lu}\p{Ll}/u.test(w))
  if (!plain || title.length > 50 || /[,/|&()]/.test(title)) return ''
  const low = title[0].toLowerCase() + title.slice(1)
  return / of /.test(low) ? low : article(low)
}

const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const stop = (text) => (/[.!?…。！？؟।]["'”’)]*$/.test(text) ? text : `${text}.`)
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const count = (n, one, many) => `${COUNT[n] || n} ${n === 1 ? one : many}`

function span(start, end) {
  const [a, b] = [year(start), year(end)]
  if (a && b) return a === b ? `in ${a}` : `from ${a} to ${b}`
  return a ? `since ${a}` : b ? `until ${b}` : ''
}

const said = (text, link) => cut(text).map((t, i, all) => (link && i === all.length - 1 ? { text: t, link } : { text: t }))
const says = (text) => speak(text).map((t) => ({ text: t }))
const see = (lead, url) => (url ? [{ text: lead, link: { href: url, text: plainUrl(url) } }] : [])

function jobLines(w) {
  const when = span(w.startDate, w.endDate)
  const as = w.position && (role(w.position) || w.position)
  const lines = []
  if (!w.endDate) {
    const isa = role(w.position)
    lines.push(...said(stop(isa ? `I'm ${isa} at ${w.name}` : `I'm at ${w.name}${as ? `, as ${as}` : ''}`)))
    if (when) lines.push(...said(`I've been there ${when}.`))
  } else lines.push(...said(stop(`I was at ${w.name}${when ? ` ${when}` : ''}${as ? `, as ${as}` : ''}`)))
  return [...lines, ...says(w.summary), ...w.highlights.flatMap(says), ...see('You can find the place at', w.url)]
}

function schoolLines(e) {
  const when = span(e.startDate, e.endDate)
  const [first] = e.studyType.split(' ')
  const kind = e.studyType && (/^[A-Z][A-Za-z.]*[A-Z.]|^(bachelor|master|doctor|diploma|certificate|degree)/i.test(first) ? article(e.studyType) : e.studyType)
  return said(stop(`${e.area ? `I studied ${e.area}` : 'I was'} at ${e.institution}${when ? `, ${when}` : ''}${kind ? `, for ${kind}` : ''}`))
}

function projectLines(p) {
  const when = p.startDate ? span(p.startDate, p.endDate) : p.endDate ? `in ${year(p.endDate)}` : ''
  return [
    ...said(`${p.name}${when ? `, ${when}` : ''}.`),
    ...says(p.description),
    ...p.highlights.flatMap(says),
    ...(p.keywords.length ? said(`In a word or two: ${stop(list(p.keywords))}`) : []),
    ...see('You can see it at', p.url),
  ]
}

// groups of skills, three to a line at most and never more than the box can hold
function skillLines(skills) {
  const bare = skills.filter((k) => !k.keywords.length).map((k) => k.name)
  const rows = skills.filter((k) => k.keywords.length).flatMap((k) => cut(k.keywords.join(', ')).map((text) => [k.name, text.replace(/,$/, '')]))
  const lines = []
  let room = 0
  for (const row of rows) {
    const need = length(row[0]) + length(row[1]) + 20
    const last = lines[lines.length - 1]
    if (last && last.rows.length < 3 && room + need < 250) {
      last.rows.push(row)
      room += need
    } else {
      lines.push({ text: lines.length ? 'And then:' : rows.length === 1 ? 'This, mostly.' : `${count(new Set(rows.map((r) => r[0])).size, 'thing', 'things')}, mostly.`, rows: [row] })
      room = need
    }
  }
  if (bare.length) lines.push(...said(`${rows.length ? 'Also: ' : 'Mostly '}${stop(list(bare))}`))
  return lines
}

// right to left when most of the letters in the name and summary are
export function direction({ name, label, summary }) {
  const text = `${name} ${label} ${summary}`
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return rtl > (text.match(/\p{L}/gu) || []).length / 2 ? 'rtl' : 'ltr'
}

/* ---------- the story ---------- */

const pages = (items) => Array.from({ length: Math.ceil(items.length / FEW) }, (_, i) => items.slice(i * FEW, i * FEW + FEW))

// { scenes, root, contact, ... }. A scene is { id, q, place, time, corner, picture, parts, menu, nav }:
// `q` is the question that leads to it, `parts` its lines in runs of eight, `menu` the questions
// offered after it ('root' is the main list) and `nav` the ways on that are not questions.
export function tell(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const scenes = {}
  const wanted = new Set(Array.isArray(settings?.sections) ? settings.sections : TOPICS)
  const setting = (id) => {
    const words = String(settings?.places?.[id] || '').split(/\s+/)
    const [place, time] = SETTINGS[id]
    return { place: words.find((w) => PLACES.includes(w)) || place, time: words.find((w) => TIMES.includes(w)) || time }
  }
  const add = (id, q, lines, { place, time, corner, menu = 'root', nav = [], ...rest }) => {
    if (!lines.length) return
    scenes[id] = {
      id,
      q,
      place,
      time,
      corner: corner || [`${PLACE_NAMES[place]}, ${TIME_NAMES[time]}`],
      picture: picture(place, time),
      parts: Array.from({ length: Math.ceil(lines.length / SCENE) }, (_, i) => lines.slice(i * SCENE, i * SCENE + SCENE)),
      menu,
      nav,
      ...rest,
    }
  }

  /* the doorway: who this is, and an invitation */
  const where = whereabouts(basics.location)
  const isa = role(basics.label)
  const label = isa
    ? said(stop(`I'm ${isa}${where ? `, in ${where}` : ''}`))
    : [...(basics.label ? said(stop(basics.label)) : []), ...(where ? said(stop(`You'll find me in ${where}`)) : [])]
  const words = says(basics.summary)
  // the summary's first three sentences are said at the door; the rest waits for a question
  const early = words.length + label.length <= 4 ? words.length : Math.max(1, 4 - label.length)
  const hello = [...words.slice(0, early), ...label]
  if (!hello.length) hello.push(...said(`Good evening. I'm ${stop(basics.name)}`))

  /* jobs: the present one answers "what do you do all day?", the others are asked for by name */
  const jobs = work.map((w, i) => ({ ...w, id: `job-${i}`, i }))
  const now = jobs[0] && !jobs[0].endDate ? jobs[0] : null
  const past = now ? jobs.slice(1) : jobs
  const root = []
  if (wanted.has('work') && jobs.length) {
    const room = (w, q, more) =>
      add(w.id, q, jobLines(w), { place: 'workplace', time: HOURS[w.i % HOURS.length], variant: w.i, corner: ['The workplace', [w.name, period(w.startDate, w.endDate)].filter(Boolean).join(', ')], short: [w.name, period(w.startDate, w.endDate)], ...more })
    if (now) {
      room(now, 'What do you do all day?')
      root.push(now.id)
    }
    if (past.length === 1) {
      room(past[0], now ? 'Where were you before that?' : 'Where have you worked?')
      root.push(past[0].id)
    } else if (past.length) {
      const runs = pages(past)
      const id = (n) => (n ? `work-${n + 1}` : 'work')
      runs.forEach((run, n) => {
        const back = runs.length > 1 ? [n < runs.length - 1 ? ['Earlier than that', id(n + 1)] : ['Back to the latest', 'work']] : []
        const lines = n
          ? said(`Before those: ${stop(list(run.map((w) => w.name)))}`)
          : said(`${count(past.length, 'place', 'places')}${now ? ' before this one' : ' so far'}.${runs.length > 1 ? ' These are the latest four.' : ''} Which one would you like to hear about?`)
        add(id(n), n ? '' : now ? 'Where have you worked before?' : 'Where have you worked?', lines, { ...setting('work'), menu: run.map((w) => w.id), nav: back })
        run.forEach((w) => {
          const twin = past.some((o) => o.i !== w.i && o.name === w.name) && span(w.startDate, w.endDate)
          room(w, `What ${w.endDate ? 'did' : 'do'} you do at ${w.name}${twin ? `, ${twin}` : ''}?`, { menu: run.map((x) => x.id), nav: back, parent: 'work' })
        })
      })
      root.push('work')
    }
  }

  /* how they got here: the study room */
  if (wanted.has('study') && education.length) {
    const first = work[work.length - 1]
    add('study', 'How did you get here?', [...education.flatMap(schoolLines), ...(year(first?.startDate) && first.endDate ? said(`The first job on my list came in ${year(first.startDate)}, at ${stop(first.name)}`) : [])], setting('study'))
    root.push('study')
  }

  /* what they made: things on a table, four at a time */
  if (wanted.has('made') && projects.length) {
    const made = projects.map((x, i) => ({ ...x, id: `made-${i}`, i }))
    const runs = pages(made)
    const id = (n) => (n ? `table-${n + 1}` : 'made')
    const spot = setting('made')
    runs.forEach((run, n) => {
      const things = run.map((x) => x.i % THING_COUNT)
      const more = runs.length > 1 ? [n < runs.length - 1 ? ['What else is there?', id(n + 1)] : ['Back to the first ones', 'made']] : []
      const menu = run.map((x) => x.id)
      if (made.length > 1)
        add(
          id(n),
          n ? '' : 'What have you made?',
          said(n ? `${run.length === 1 ? 'And this one' : 'And these'}. Go on, ask.` : `${count(made.length, 'thing', 'things')}${runs.length > 1 ? `, and ${COUNT[FEW].toLowerCase()} of them are on the table` : ', and they are all on the table'}. Pick one up.`),
          { ...spot, things, menu, nav: more, table: true }
        )
      run.forEach((x, k) => {
        const twin = made.some((o) => o.i !== x.i && o.name === x.name)
        const which = twin && period(x.startDate, x.endDate)
        add(x.id, made.length > 1 ? `Tell me about ${stop(which ? `${x.name}, ${which}` : x.name)}` : 'What have you made?', projectLines(x), {
          ...spot,
          things,
          chosen: k,
          menu: made.length > 1 ? menu : 'root',
          nav: more,
          parent: made.length > 1 ? 'made' : undefined,
          corner: [PLACE_NAMES[spot.place], [x.name, period(x.startDate, x.endDate)].filter(Boolean).join(', ')],
          short: [x.name, period(x.startDate, x.endDate)],
        })
      })
    })
    root.push(made.length > 1 ? 'made' : 'made-0')
  }

  /* the rest, each in a place of its own */
  const side = extras.sideProject
  const rest = {
    why: ['Why this work?', says(extras.why)],
    skills: ['What are you good at?', skillLines(skills)],
    how: ['How do you work?', says(extras.how)],
    side: ['Do you make anything for yourself?', side.name ? [...said(`I do. It's called ${stop(side.name)}`), ...says(side.description), ...see("It's at", side.url)] : []],
    outside: ["And when you're not working?", extras.outside ? says(extras.outside) : interests.length ? said(`A few things: ${stop(list(interests.map((x) => x.name)))}`) : []],
    next: ['What comes next?', says(extras.next)],
  }
  for (const id of TOPICS) {
    if (!rest[id] || !wanted.has(id)) continue
    const [q, lines] = rest[id]
    add(id, q, lines, { ...setting(id), ...(id === 'side' ? { thing: 3 } : id === 'skills' ? { variant: 2 } : {}) })
    if (scenes[id]) root.push(id)
  }
  if (words.length > early) {
    add('about', 'Can you tell me more about yourself?', words.slice(early), { ...setting('about') })
    root.splice(Math.min(root.length, 3), 0, 'about')
  }

  /* the doorway again, at night, with the door open */
  const contact = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ].filter(Boolean)
  const night = { place: 'doorway', time: 'night', open: true, menu: 'contact' }
  if (contact.length) add('reach', 'How do I reach you?', said(contact.length === 1 ? 'This is where to find me.' : 'Any of these will find me.'), night)
  add('end', "That's all I wanted to know.", said(contact.length ? 'Thank you for coming by. If you would like to talk, this is where to find me.' : 'Thank you for coming by. The door is open if you think of anything else.'), night)

  add('hello', '', [...hello, ...said(root.length ? 'What would you like to know?' : 'Thank you for coming by.')], { place: 'doorway', time: 'dusk' })

  return { name: basics.name, scenes, root, contact, rtl: direction(basics) === 'rtl' }
}

// the whole conversation in order: the plain page, and the list of contents
export function chapters(story) {
  const { scenes, root } = story
  return root.map((id) => ({ ...scenes[id], more: Object.values(scenes).filter((x) => x.parent === id) }))
}
