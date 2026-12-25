// Decides what is said where, and which object stands for it.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { HOUSE, KINDS, NAMES } from './objects'

export const COLORS = ['cream', 'mustard', 'teal', 'walnut', 'tomato', 'ink']
// section -> [script word, plain heading]
const HEADS = {
  about: ['hello', 'About'],
  work: ['worked', 'Experience'],
  projects: ['made', 'Projects'],
  skills: ['handy', 'Skills'],
  education: ['learned', 'Education'],
  home: ['home', 'Away from work'],
  contact: ['ring', 'Contact'],
}
const CAP = 70 // words in a story before "Read the rest"
const FULL = 8 // jobs with a picture of their own; later ones are small and framed

// words, counting two signs as a word in scripts that do not use spaces
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g
const count = (t) => t.replace(CJK, ' ').split(/\s+/).filter(Boolean).length + Math.ceil((t.match(CJK) || []).length / 2)

// The first sentence and what is left. A very short first sentence takes the next one with it.
function firstSentence(text) {
  const re = /[.!?؟।]+["'”’)]*(?=\s|$)|[。！？]/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const end = m.index + m[0].length
    if (count(text.slice(0, end)) >= 4) return [text.slice(0, end).trim(), text.slice(end).trim()]
  }
  return [text, '']
}

// Splits a text after at most `max` words, at the end of a sentence when there is one.
function cut(text, max) {
  let head = ''
  let rest = text
  while (rest) {
    const [s, r] = firstSentence(rest)
    if (count(head) + count(s) > max) break
    head = head ? `${head} ${s}` : s
    rest = r
  }
  if (head) return [head, rest]
  const words = text.split(/(?<=\s)/)
  if (words.length > max) return [words.slice(0, max).join('').trim() + ' …', '… ' + words.slice(max).join('')]
  return [text, '']
}

// lines: [{ text, point }]. Returns the first seventy words and the rest.
function story(lines, extra = {}) {
  const shown = []
  const rest = []
  let left = CAP
  for (const line of lines.filter((x) => x.text)) {
    if (rest.length) rest.push(line)
    else if (count(line.text) <= left) {
      shown.push(line)
      left -= count(line.text)
    } else if (left >= 25 || !shown.length) {
      const [a, b] = cut(line.text, left)
      if (count(a) > left + 1 || (!b && count(a) > left)) rest.push(line)
      else {
        shown.push({ ...line, text: a })
        if (b) rest.push({ ...line, text: b })
        left = 0
      }
    } else rest.push(line)
  }
  const keywords = extra.keywords || []
  return shown.length || keywords.length || extra.url ? { shown, rest, keywords, url: extra.url || '' } : null
}
const plain = (text) => paragraphs(text).map((t) => ({ text: t }))
const points = (list) => list.map((text) => ({ text, point: true }))

const isRtl = (t) => {
  const r = (t.match(/[\u0590-\u08ff\ufb1d-\ufefc]/g) || []).length
  return r > 0 && r * 2 > (t.match(/\p{L}/gu) || []).length
}
const isLatin = (t) => {
  const all = (t.match(/\p{L}/gu) || []).length
  return !all || (t.match(/\p{Script=Latin}/gu) || []).length * 2 >= all
}

// Gives out objects: the kind (or the very object) the person chose, or else a thing of the house.
function picker(chosen, from = 0) {
  const used = { house: from - 1 }
  const map = chosen && typeof chosen === 'object' && !Array.isArray(chosen) ? chosen : {}
  return (name) => {
    const want = Object.hasOwn(map, name) ? map[name] : ''
    if (NAMES.has(want)) return want
    const [key, list] = typeof want === 'string' && Object.hasOwn(KINDS, want) ? [want, KINDS[want]] : ['house', HOUSE]
    used[key] = (used[key] ?? -1) + 1
    return list[used[key] % list.length]
  }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const said = [basics.name, basics.label, basics.summary].join(' ')

  // the hero takes the first sentence of the summary, About goes on from there
  const [opening, ...others] = paragraphs(basics.summary)
  let sentence = ''
  let left = ''
  if (opening) {
    ;[sentence, left] = firstSentence(opening)
    if (count(sentence) > 36) [sentence, left] = ['', opening]
  }
  const about = story([left, ...others].filter(Boolean).map((text) => ({ text })))
  const why = story(plain(extras.why))
  const how = story(plain(extras.how))

  const jobObject = picker(settings?.jobs)
  const jobs = work.map((w, i) => ({
    key: `job-${i}`,
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    object: jobObject(w.name),
    story: story([...plain(w.summary), ...points(w.highlights)]),
  }))
  // one job left over would hang alone in its row, so it keeps a full picture
  const full = jobs.length <= FULL + 1 ? jobs.length : FULL

  const projectObject = picker(settings?.projects, 3)
  const shelf = projects.map((p, i) => ({
    key: `project-${i}`,
    title: p.name,
    when: period(p.startDate, p.endDate),
    object: projectObject(p.name),
    story: story([...plain(p.description), ...points(p.highlights)], { keywords: p.keywords, url: p.url }),
  }))

  // the mobile: an arm for each group, a second one when a group has many skills
  const groups = skills.filter((g) => g.keywords.length)
  const single = skills.filter((g) => !g.keywords.length).map((g) => g.name)
  if (single.length) groups.push({ name: '', keywords: single })
  const arms = groups.flatMap((g) => {
    const n = Math.ceil(g.keywords.length / 5)
    const size = Math.ceil(g.keywords.length / n)
    return Array.from({ length: n }, (_, i) => ({ name: i ? '' : g.name, items: g.keywords.slice(i * size, (i + 1) * size) }))
  })

  const schools = education.map((e, i) => {
    const course = [e.studyType, e.area].filter(Boolean).join(', ')
    return {
      key: `school-${i}`,
      title: course || e.institution,
      sub: course ? e.institution : '',
      url: e.url,
      when: period(e.startDate, e.endDate),
      object: i === 0 ? 'wall' : i % 2 ? 'pennant' : 'certificate',
      story: null,
    }
  })

  const likes = interests.map((x) => x.name).join(', ')
  const outside = story(plain(extras.outside))
  const next = story(plain(extras.next))
  const side = extras.sideProject
  const home = [
    (outside || likes) && { key: 'outside', title: 'Time off', sub: likes, object: 'coffeepot', story: outside },
    side.name && { key: 'side', title: side.name, sub: 'A side project', object: 'windowplant', story: story(plain(side.description), { url: side.url }) },
    next && { key: 'next', title: 'What I would like next', object: 'signpost', story: next },
  ].filter(Boolean)

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  const content = {
    about: [
      (about || why) && { key: 'about', intro: about || why, object: 'armchair', story: about ? why : null, asks: 'Why I do this' },
      how && { key: 'how', title: 'How I work', object: 'plant', story: how },
    ].filter(Boolean),
    work: jobs.slice(0, full),
    projects: shelf,
    skills: arms,
    education: schools,
    home,
    contact: links,
  }

  const known = Object.keys(HEADS)
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((x) => known.includes(x)) : known
  const rtl = isRtl(said)
  const latin = isLatin(said)
  // text starts at column two, four or six in turn, all the way down the page
  let turn = 0
  const sections = wanted
    .filter((id) => content[id].length)
    .map((id) => {
      const set = settings?.words?.[id]
      const word = typeof set === 'string' && set.trim() ? set.trim() : HEADS[id][0]
      const start = turn % 3
      turn += ['about', 'work', 'education', 'home'].includes(id) ? content[id].length : 1
      return {
        id,
        word,
        plainWord: !latin || !isLatin(word),
        head: HEADS[id][1],
        length: Math.max(4, [...word].length),
        start,
        items: content[id],
        frames: id === 'work' ? jobs.slice(full) : [],
      }
    })

  // a long name is set smaller: the size follows its longest unbroken piece
  const longest = Math.max(...basics.name.split(/[\s-]+/).map((w) => [...w].length + (w.match(CJK) || []).length * 0.8))
  return {
    name: basics.name,
    size: { longest: Math.max(5, longest), long: [...basics.name].length > 26 },
    sentence,
    line: [basics.label, place(basics.location)].filter(Boolean),
    sections,
    stories: sections.some((x) => [...x.items, ...x.frames].some((i) => i.story)),
    dir: rtl ? 'rtl' : 'ltr',
  }
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
export function palette(settings) {
  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]
  return style
}
