// Turns a résumé into a course of lessons: what goes on which board, in what order.
// Nothing here touches the page. A lesson with nothing to say is left out.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { ems } from './alphabet'
import { figurePicker } from './figures'

// the lessons a person can choose from with "sections" in design.json, in the usual order
export const LESSONS = ['why', 'path', 'life', 'side', 'how', 'work', 'turn']
const EXAMPLES = 6 // worked examples on the first projects board
const PER_ROW = 6 // stops on the career line before it wraps

export const sentences = (text) =>
  text
    .replace(/([.!?…。！？؟।]["”’)]?)\s+(?=[^\p{Ll}\s])/gu, '$1\u0000')
    .replace(/([。！？])(?=[^\u0000\s])/g, '$1\u0000')
    .split('\u0000')
    .map((t) => t.trim())
    .filter(Boolean)

// the opening sentences of a text that fit in so many characters; always at least one
const opening = (text, limit) => {
  const [first = '', ...more] = sentences(text)
  let out = first
  for (const next of more) {
    if (out.length + next.length > limit) break
    out += ` ${next}`
  }
  return out
}

// A long name takes one word per line. Past three words they share three lines, and a very
// long double name is broken after its hyphen. join: what stands between this line and the next.
function nameLines(name) {
  let words = name.split(/\s+/).map((t) => ({ t, join: ' ' }))
  while (words.length > 3) {
    let at = 0
    for (let i = 1; i < words.length - 1; i++) if (ems(words[i].t + words[i + 1].t) < ems(words[at].t + words[at + 1].t)) at = i
    words.splice(at, 2, { t: `${words[at].t} ${words[at + 1].t}`, join: ' ' })
  }
  words = words.flatMap((w) => {
    const cut = w.t.indexOf('-') + 1
    return ems(w.t) > 5.5 && cut > 3 && cut < w.t.length - 2 ? [{ t: w.t.slice(0, cut), join: '' }, { t: w.t.slice(cut), join: ' ' }] : [w]
  })
  return words
}

export function plan(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const named = settings.figures && typeof settings.figures === 'object' ? settings.figures : {}
  const greeting = typeof settings.greeting === 'string' && settings.greeting.trim() ? settings.greeting.trim().slice(0, 40) : 'Hello!'

  // ---------- the greeting, and what is left of the summary after it ----------
  const [first = '', ...others] = paragraphs(basics.summary)
  const lead = first.length <= 240 ? first : opening(first, 200)
  const left = lead === first ? [] : sentences(first).slice(sentences(lead).length)
  const rest = [left.join(' '), ...others].filter(Boolean)
  const name = nameLines(basics.name)
  const widest = Math.max(...name.map((l) => ems(l.t)))
  // an accent on a capital needs more air under the line above it
  const spacing = name.slice(1).some((l) => /\p{Lu}[\u0300-\u0314]/u.test(l.t.normalize('NFD'))) ? 1.12 : 0.95
  const hello = {
    greeting,
    rtl: /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(basics.name),
    name,
    spacing,
    widest: Number(widest.toFixed(2)),
    beside: widest <= 2 * name.length, // a name in short lines leaves room for the words next to it
    label: basics.label,
    where: place(basics.location),
    lead,
  }

  const all = {}
  if (extras.why || rest.length) all.why = { question: extras.why ? 'Why?' : 'Who?', answer: extras.why, rest }

  // ---------- the career line, oldest first; a résumé lists the newest first ----------
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
  let stops = [
    ...[...education].reverse().map((e) => ({ cap: true, start: e.startDate || e.endDate, when: period(e.startDate, e.endDate), title: degree(e) || e.institution, at: degree(e) ? e.institution : '', url: e.url, text: '', points: [] })),
    ...[...work].reverse().map((w) => ({ start: w.startDate, when: period(w.startDate, w.endDate), title: w.position || w.name, at: w.position ? w.name : '', url: w.url, text: w.summary, points: w.highlights })),
  ]
  if (stops.every((s) => s.start)) stops = stops.sort((a, b) => a.start.localeCompare(b.start))
  if (stops.length) {
    const rows = Math.ceil(stops.length / PER_ROW)
    // up to four stops have room for what was done there; more than that is told on a board of its own
    const roomy = stops.length <= 4
    all.path = { stops, rows, per: Math.ceil(stops.length / rows), roomy, notes: roomy ? [] : [...stops].reverse().filter((s) => s.points.length) }
  }

  // ---------- life, and the side project ----------
  if (extras.outside || interests.length) {
    const pick = figurePicker(named)
    const shown = interests.slice(0, 4)
    const things = shown.map((i) => ({ name: i.name, note: i.keywords.join(', '), figure: pick(i.name, i.keywords, 'star') }))
    if (!things.length) things.push({ figure: pick('', [extras.outside], 'star') })
    all.life = { text: extras.outside, things, more: interests.slice(4).map((i) => i.name) }
  }
  const side = extras.sideProject
  if (side.name) all.side = { ...side, figure: figurePicker(named)(side.name, [side.description], 'bulb') }

  // ---------- how the work is done, one drawn step per sentence ----------
  if (extras.how || extras.next) {
    const pick = figurePicker(named)
    const parts = sentences(extras.how)
    const steps = parts.length > 1 && parts.length < 5 && parts.every((t) => t.length <= 170) ? parts.map((t, i) => ({ text: t, figure: pick('', [t], `box:${i + 1}`) })) : []
    all.how = { steps, text: steps.length ? '' : extras.how, next: extras.next, figure: steps.length || !extras.how ? '' : pick('', [extras.how], 'checklist') }
  }

  // ---------- worked examples, with the glossary down the side ----------
  if (projects.length || skills.length) {
    const pick = figurePicker(named)
    const list = projects.map((p, i) => {
      const about = opening(p.description, 220)
      return {
        name: p.name,
        url: p.url,
        when: period(p.startDate, p.endDate),
        note: p.keywords.join(', '),
        // the situation, then the response
        text: [about, p.highlights[0] || ''].filter(Boolean).map((t) => (/[.!?…。！？؟।]["”’)]?$/.test(t) ? t : `${t}.`)).join(' '),
        figure: pick(p.name, [p.keywords.join(' '), p.description], `box:${i + 1}`),
      }
    })
    all.work = { examples: list.slice(0, EXAMPLES), more: list.slice(EXAMPLES), skills }
  }

  // ---------- your turn ----------
  const links = [
    basics.email && { text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ text: p.network || p.username || host(p.url), href: p.url })),
  ].filter(Boolean)
  all.turn = {
    links,
  }

  const wanted = Array.isArray(settings.sections) ? settings.sections : LESSONS
  const order = [...new Set(wanted)].filter((id) => LESSONS.includes(id) && all[id])

  // the rail: one entry a lesson, and the boards each one covers
  const rail = [['hello', 'Hello', ['hello']]]
  const names = { why: all.why?.question, path: 'Path', life: 'Life', side: 'Side', how: 'How', work: all.work?.examples.length ? 'Work' : 'Skills', turn: 'Your turn' }
  for (const id of order) rail.push([id, names[id], [id, `${id}-more`]])

  return { hello, all, order, rail }
}
