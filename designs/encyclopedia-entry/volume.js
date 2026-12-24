// Turns a résumé into one volume of a reference work: a sorted list of entries that refer to each
// other. Nothing here touches the browser, so the whole volume is printed during the build.
//
// A run of text is a list of nodes: a string, { to, text } for a cross-reference to another entry,
// or { href, text } for a link out of the volume.
import { place, plainUrl, slugify, year } from '../../lib/format'

export const KINDS = [
  ['person', 'Person', 'persons'],
  ['post', 'Post', 'posts'],
  ['work', 'Work', 'works'],
  ['skill', 'Skill', 'skills'],
  ['training', 'Training', 'places of training'],
]
const GROUP_OVER = 30 // more entries than this and the index is grouped by kind
const PAGE = 2700 // characters on a page: entries that follow are printed until it is full
const MAX_AFTER = 16
const NOTCHES = 12

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const count = (n) => COUNT[n] || String(n)
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u
const CASED = /[\p{Lu}\p{Ll}]/u

export const isRtl = (text) => RTL.test((text.match(/\p{L}/u) || [''])[0])
export const hasCase = (text) => CASED.test(text)

const longDate = (d) => {
  const [y, m] = String(d || '').split('-')
  return y ? [MONTHS[Number(m) - 1], y].filter(Boolean).join(' ') : ''
}
const bare = (text) => text.trim().replace(/[.。]$/, '')
const stop = (text) => (/[.!?…。！？]["”’)]?$/.test(text) ? '' : '.')
const unlead = (text) => text.replace(/\s+/g, ' ').trim()

// "a", "a and b", "a, b and c", for lists of nodes
function join(items, last = ' and ') {
  const out = []
  items.forEach((item, i) => {
    if (i) out.push(i === items.length - 1 ? last : ', ')
    out.push(...[].concat(item))
  })
  return out
}

/* ---------- searching ---------- */

// lower case, without accents, keeping for each letter its place in the original
function foldMap(text) {
  let folded = ''
  const at = []
  let i = 0
  for (const ch of text) {
    const f = ch.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    for (let k = 0; k < f.length; k++) at.push(i)
    folded += f
    i += ch.length
  }
  at.push(text.length)
  return { folded, at }
}
export const fold = (text) => foldMap(text).folded
export const words = (query) => fold(query).split(/\s+/).filter(Boolean)

// [text, marked] pieces of a text for the words looked up. One letter is too little to mark.
export function marked(text, looked) {
  const list = looked.filter((w) => w.length > 1 || UNSPACED.test(w))
  if (!list.length || !text) return [[text, false]]
  const { folded, at } = foldMap(text)
  const hits = []
  for (const w of list) for (let i = folded.indexOf(w); i >= 0; i = folded.indexOf(w, i + w.length)) hits.push([at[i], at[i + w.length]])
  hits.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const out = []
  let pos = 0
  for (const [a, b] of hits) {
    if (b <= pos) continue
    const from = Math.max(a, pos)
    if (from > pos) out.push([text.slice(pos, from), false])
    out.push([text.slice(from, b), true])
    pos = b
  }
  if (pos < text.length) out.push([text.slice(pos), false])
  return out
}

// Entries that hold every word looked up: headwords that begin with it, then headwords, then text.
export function lookUp(volume, query) {
  const looked = words(query)
  if (!looked.length) return volume.index
  const whole = looked.join(' ')
  const rank = (e) => {
    if (e.heads.some((h) => h.startsWith(whole))) return 0
    if (looked.every((w) => e.heads.some((h) => h.includes(w)))) return 1
    // a single letter is looked up as a headword only
    if (whole.length > 1 || UNSPACED.test(whole)) return looked.every((w) => e.search.includes(w)) ? 2 : 3
    return 3
  }
  return volume.entries.map((e) => [rank(e), e]).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0]).map(([, e]) => e)
}

/* ---------- finding one entry's words in another's text ---------- */

function finder(term) {
  const short = term.length <= 3 // "Go", "C", "CAD": only as written
  const plural = !short && /[a-z]$/i.test(term)
  const body = (plural ? term.replace(/([^s])s$/i, '$1') : term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  const open = UNSPACED.test(term)
  return new RegExp(`${open ? '' : '(?<![\\p{L}\\p{N}])'}${body}${plural ? '(?:e?s)?' : ''}${open ? '' : '(?![\\p{L}\\p{N}+#])'}`, short ? 'u' : 'iu')
}

const SMALL = new Set(['the', 'and', 'for', 'with', 'from', 'into'])
const stems = (text) =>
  fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2 && !SMALL.has(w))
    .map((w) => w.replace(/([^s])s$/, '$1'))

// Does one sentence or point name this work, either in full or by all of its words ("schoolyards as
// rain gardens" for Schoolyard Rain Gardens)?
function names(texts, name) {
  const exact = finder(name)
  const parts = [...new Set(stems(name))]
  return texts.some((t) => exact.test(t) || (parts.length > 1 && parts.every((p) => stems(t).includes(p))))
}

/* ---------- headwords ---------- */

const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i
// Family name first, as a reference work sorts people. `sortName` ("Family, Given") overrules it.
function personHead(name, sortName) {
  const chosen = typeof sortName === 'string' ? sortName.trim() : ''
  if (chosen) {
    const [main, ...rest] = chosen.split(',')
    if (main.trim()) return { main: main.trim(), rest: rest.join(',').trim() }
  }
  const parts = name.split(/\s+/)
  // scripts without capitals mostly put the family name first already, or do not turn names round
  if (parts.length < 2 || !hasCase(name)) return { main: name, rest: '' }
  const suffix = parts.length > 2 && SUFFIX.test(parts[parts.length - 1]) ? parts.pop() : ''
  let i = parts.length - 1
  while (i > 1 && /^\p{Ll}/u.test(parts[i - 1])) i-- // de la, van der
  return { main: parts.slice(i).join(' '), rest: [...parts.slice(0, i), suffix].filter(Boolean).join(' ') }
}
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
// "The Puddle Atlas" stands under P
function thingHead(name) {
  const m = name.match(/^(the|a|an)\s+(\S.*)$/i)
  return m ? { main: capital(m[2]), rest: m[1] } : { main: name, rest: '' }
}

function collatorFor(alphabet) {
  for (const tag of [alphabet, 'en']) {
    try {
      if (typeof tag === 'string' && tag) return new Intl.Collator(tag, { numeric: true, sensitivity: 'base' })
    } catch {}
  }
}

/* ---------- the volume ---------- */

export function makeVolume(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : null
  const shows = (k) => !wanted || wanted.includes(k)
  const jobs = shows('work') ? resume.work : []
  const projects = shows('projects') ? resume.projects : []
  const skillList = shows('skills') ? resume.skills : []
  const schools = shows('education') ? resume.education : []
  const extra = (k) => (shows(k) ? extras[k] : '')
  const side = shows('sideProject') && extras.sideProject.name ? extras.sideProject : null
  const interests = shows('outside') ? resume.interests.map((i) => i.name) : []

  const taken = new Set()
  const idFor = (text, fallback) => {
    const base = slugify(text) || fallback
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    taken.add(id)
    return id
  }
  const entry = (kind, natural, head, more) => ({ kind, natural, ...head, facts: [], body: [], closing: [], span: null, ...more })
  const span = (r) => {
    const a = Number(year(r.startDate)) || Number(year(r.endDate))
    return a ? { from: a, to: Math.max(a, Number(year(r.endDate)) || a), open: Boolean(r.startDate && !r.endDate) } : null
  }

  const person = entry('person', basics.name, personHead(basics.name, settings?.sortName), { id: idFor(basics.name, 'person') })
  const posts = jobs.map((r) => {
    const head = thingHead(r.name)
    return entry('post', r.name, { main: head.main, rest: [head.rest, r.position].filter(Boolean).join(', ') }, { r, id: idFor(r.name, 'post'), span: span(r), strong: [r.summary, r.position], weak: r.highlights })
  })
  const works = [
    ...projects.map((r) => entry('work', r.name, thingHead(r.name), { r, id: idFor(r.name, 'work'), span: span(r), strong: [r.description, ...r.keywords], weak: r.highlights })),
    ...(side ? [entry('work', side.name, thingHead(side.name), { r: { ...side, highlights: [], keywords: [], startDate: '', endDate: '' }, side: true, id: idFor(side.name, 'work'), strong: [side.description], weak: [] })] : []),
  ]
  const skills = skillList.map((r) => entry('skill', r.name, thingHead(r.name), { r, id: idFor(r.name, 'skill') }))
  // a school with no award named is told in the main entry only
  const training = schools
    .filter((r) => r.studyType)
    .map((r) => entry('training', r.institution, { ...thingHead(r.institution), rest: [thingHead(r.institution).rest, r.studyType].filter(Boolean).join(', ') }, { r, id: idFor(r.institution, 'training'), span: span(r), strong: [r.area, r.studyType], weak: [] }))
  const all = [person, ...posts, ...works, ...skills, ...training]
  const byId = new Map(all.map((e) => [e.id, e]))

  // headwords printed twice are told apart by a small number
  const same = new Map()
  for (const e of all) same.set(fold(e.main), [...(same.get(fold(e.main)) || []), e])
  for (const list of same.values()) if (list.length > 1) list.forEach((e, i) => (e.nth = i + 1))

  const to = (e, text) => ({ to: e.id, text: text || e.main })

  // Which entries name a skill, and by which words. "Grading and drainage" is also found by either half.
  const usedIn = new Map(skills.map((s) => [s.id, []]))
  const termsIn = new Map(all.map((e) => [e.id, []]))
  for (const s of skills) {
    const terms = [...new Set(s.r.keywords.flatMap((k) => [k, ...k.split(/\s+(?:and|&)\s+|\s*\/\s*/i)]))].filter((t) => t.length > 1 || s.r.keywords.includes(t))
    for (const e of [...posts, ...works, ...training]) {
      let hits = terms.filter((t) => [...e.strong, ...e.weak].some((x) => finder(t).test(x)))
      if (!hits.length && e.strong.some((x) => finder(s.r.name).test(x))) hits = [s.r.name]
      if (!hits.length) continue
      usedIn.get(s.id).push(e)
      termsIn.get(e.id).push(...hits.map((t) => [t, s.id]))
    }
  }

  // Which post a work belongs to: one that names it (or that it names), or the only one whose years hold it.
  const madeAt = new Map()
  for (const w of works) {
    const named = posts.filter((p) => names([p.r.summary, ...p.r.highlights], w.natural) || finder(p.natural).test([w.r.description, ...w.r.highlights].join(' \n ')))
    if (named.length) madeAt.set(w.id, { named })
    else if (w.span && !w.span.open) {
      const within = posts.filter((p) => p.r.startDate && p.span.from <= w.span.from && (p.span.open || p.span.to >= w.span.to))
      if (within.length === 1) madeAt.set(w.id, { within: within[0] })
    }
  }

  // Sets the names of other entries as cross-references, each once in an entry.
  const linker = (self) => {
    const seen = new Set([self.id])
    const terms = [...posts, ...works, ...training].filter((e) => e.natural.length > 2).flatMap((e) => (e.main !== e.natural && e.main.includes(' ') ? [[e.natural, e.id], [e.main, e.id]] : [[e.natural, e.id]]))
    const list = [...terms, ...termsIn.get(self.id)].sort((a, b) => b[0].length - a[0].length).map(([t, id]) => [finder(t), id])
    return (text) => {
      const out = []
      let rest = unlead(text)
      while (rest) {
        let best = null
        for (const [re, id] of list) {
          if (seen.has(id)) continue
          const m = re.exec(rest)
          if (m && (!best || m.index < best.m.index)) best = { m, id }
        }
        if (!best) break
        if (best.m.index) out.push(rest.slice(0, best.m.index))
        out.push({ to: best.id, text: best.m[0] })
        seen.add(best.id)
        rest = rest.slice(best.m.index + best.m[0].length)
      }
      if (rest) out.push(rest)
      return out
    }
  }
  // A reference work speaks of a person in the third person, so what the person says of themselves is quoted.
  const ownWords = (text) => /(^|[^\p{L}])(I|I['’]\p{L}+|[Mm]y|[Mm]e|[Ww]e|[Oo]ur)(?![\p{L}])/u.test(text)
  const quoted = (nodes, text, closes = true) => (ownWords(text) ? ['“', ...nodes, closes ? '”' : ''] : nodes)
  const para = (nodes, head = '') => ({ head, nodes: nodes.filter((n) => n !== '') })
  const refs = (label, list) => ({ label, refs: list.map((e) => to(e)) })
  const fact = (label, ...nodes) => ({ label, nodes })
  const held = ({ startDate: a, endDate: b }) => (a && b ? (longDate(a) === longDate(b) ? ` in ${longDate(a)}` : ` from ${longDate(a)} to ${longDate(b)}`) : a ? ` since ${longDate(a)}` : b ? ` until ${longDate(b)}` : '')
  const years = ({ startDate: a, endDate: b }) => (a && b ? (year(a) === year(b) ? year(a) : `${year(a)}–${year(b)}`) : a ? `since ${year(a)}` : b ? `until ${year(b)}` : '')
  const dated = (e) => [to(e), years(e.r) && ` (${years(e.r)})`].filter(Boolean)

  /* the person */
  {
    const where = place(basics.location)
    const label = bare(basics.label)
    const now = posts.filter((p) => !p.r.endDate)
    const held1 = (p) => [...(p.r.position && fold(p.r.position) !== fold(label) ? [`the post of ${p.r.position} at `] : ['a post at ']), to(p)]
    const job = now.length ? ['holds ', ...join(now.slice(0, 3).map(held1))] : posts.length ? ['last held ', ...held1(posts[0])] : null
    let lead
    if (label) {
      const clauses = [where && [`is based in ${where}`], job].filter(Boolean)
      lead = [label, ...(clauses.length ? [' who ', ...join(clauses)] : []), clauses.length ? '.' : stop(label)]
    } else if (job) lead = [now.length ? 'Holder of ' : 'Last recorded as holder of ', ...job.slice(1), where && `, based in ${where}`, '.']
    else lead = ['The subject of this volume', where && `, based in ${where}`, '.']
    person.lead = lead.filter(Boolean)

    const link = linker(person)
    const say = (text, head, before = '') => {
      const list = String(text || '').split(/\n\s*\n/).map(unlead).filter(Boolean)
      const own = ownWords(list.join(' '))
      list.forEach((t, i) => person.body.push(para([i || !own ? '' : before, own ? '“' : '', ...link(t), own && i === list.length - 1 ? '”' : ''], i ? '' : head)))
    }
    say(basics.summary, 'The work', `${capital(person.main)} writes: `)
    say(extra('why'), 'Purpose')
    say(extra('how'), 'Method')
    // one post without years is already all in the first sentence
    if (posts.length > 1 || (posts.length && years(posts[0].r))) {
      const list = [...posts].reverse().map(dated)
      person.body.push(para([posts.length === 1 ? 'One post is recorded: ' : `${count(posts.length)} posts are recorded: `, ...join(list), '.'], 'Career'))
    }
    const own = works.filter((w) => !w.side)
    if (own.length) person.body.push(para([own.length === 1 ? 'One work has an entry: ' : `${count(own.length)} works have entries: `, ...join(own.map(dated)), '.'], 'Works'))
    if (schools.length) {
      const list = [...schools].reverse().map((r) => {
        const e = training.find((t) => t.r === r)
        const what = r.area ? `${r.area}${r.studyType ? ` (${r.studyType})` : ''}` : r.studyType
        return [what ? `${what} at ` : 'at ', e ? to(e) : r.institution, held({ startDate: year(r.startDate), endDate: year(r.endDate) })]
      })
      person.body.push(para(['Studied ', ...join(list, '; and '), '.'], 'Early life and training'))
    }
    const sideWork = works.find((w) => w.side)
    say(extra('outside'), 'Outside the work')
    if (sideWork) person.body.push(para(['A work kept up on the side is ', to(sideWork, sideWork.natural), '.'], extra('outside') ? '' : 'Outside the work'))
    say(extra('next'), 'Still to come')
    if (skills.length) person.closing.push(refs('See also', skills))

    const tongues = skillList.find((k) => /^(spoken )?languages$/i.test(k.name))
    const began = posts.map((p) => p.r.startDate).filter(Boolean).sort()[0]
    person.facts = [
      basics.label && fact('Field', basics.label),
      where && fact('Based in', where),
      began && fact('Active since', year(began)),
      now.length > 0 && fact(now.length > 1 ? 'Posts' : 'Post', ...join(now.map((p) => [to(p)]), ', ')),
      tongues?.keywords.length > 0 && fact('Languages', tongues.keywords.join(', ')),
      training.length > 0 && fact('Training', ...join(training.map((t) => [to(t)]), ', ')),
      interests.length > 0 && fact('Pursuits', interests.join('; ')),
      shows('contact') && basics.email && fact('Correspondence', { href: `mailto:${basics.email}`, text: basics.email }),
    ].filter(Boolean)
    if (shows('contact'))
      person.outside = [
        basics.email && ['Letters', { href: `mailto:${basics.email}`, text: basics.email }],
        basics.url && ['Website', { href: basics.url, text: plainUrl(basics.url) }],
        ...basics.profiles.map((p) => [p.network || 'Profile', { href: p.url, text: plainUrl(p.url) }]),
      ].filter(Boolean)
  }

  /* posts */
  posts.forEach((p, i) => {
    const link = linker(p)
    const { r } = p
    p.lead = [r.position ? `The post of ${r.position}, held by ` : 'A post held by ', to(person), `${held(r)}.`]
    const text = unlead(r.summary)
    if (text) p.body.push(para([ownWords(text) ? 'In the words of the holder: ' : '', ...quoted(link(text), text)]))
    if (r.highlights.length) p.body.push({ head: 'Recorded results', points: r.highlights.map(link) })
    const [after, before] = [posts[i - 1], posts[i + 1]]
    const made = works.filter((w) => madeAt.get(w.id)?.named?.includes(p))
    const during = works.filter((w) => madeAt.get(w.id)?.within === p)
    if (made.length) p.closing.push(refs('Works of this post', made))
    if (during.length) p.closing.push(refs('Works of the same years', during))
    p.facts = [
      r.position && fact('Position', r.position),
      fact('Held by', to(person)),
      r.startDate && fact('From', longDate(r.startDate)),
      r.startDate ? fact('To', longDate(r.endDate) || 'the present') : r.endDate && fact('Until', longDate(r.endDate)),
      before && fact('Preceded by', to(before)),
      after && fact('Followed by', to(after)),
      r.url && fact('Address', { href: r.url, text: plainUrl(r.url) }),
    ].filter(Boolean)
  })

  /* works */
  for (const w of works) {
    const link = linker(w)
    const { r } = w
    const text = unlead(r.description)
    w.lead = text ? [...quoted(link(text), text), ownWords(text) ? '' : stop(text)].filter(Boolean) : [w.side ? 'A work kept on the side by ' : 'A work by ', to(person), '.']
    if (r.highlights.length) w.body.push({ head: r.highlights.length > 1 ? 'What came of it' : '', points: r.highlights.map(link) })
    const at = madeAt.get(w.id)
    if (at?.within) w.body.push(para(['Its years fall within the post at ', to(at.within), '.']))
    if (w.side) w.body.push(para(['Kept on the side, apart from the posts and works recorded elsewhere in this volume.']))
    if (at?.named) w.closing.push(refs('Told also under', at.named))
    w.facts = [
      fact('By', to(person)),
      years(r) && fact('Years', years(r)),
      r.keywords.length > 0 && fact(r.keywords.length > 1 ? 'Subjects' : 'Subject', r.keywords.join(', ')),
      r.url && fact('Address', { href: r.url, text: plainUrl(r.url) }),
    ].filter(Boolean)
  }

  /* skills */
  for (const k of skills) {
    const uses = usedIn.get(k.id)
    const parts = k.r.keywords
    k.lead = parts.length ? ['A group of skills practised by ', to(person), `: ${parts.join('; ')}.`] : ['A skill practised by ', to(person), '.']
    const first = uses.filter((e) => e.span).sort((a, b) => a.span.from - b.span.from)[0]
    if (first) k.body.push(para([first.kind === 'training' ? 'Learned at ' : 'The earliest entry to name it is ', to(first), first.kind === 'training' ? '.' : `, ${first.span.from}.`]))
    if (uses.length) k.closing.push(refs('Used in', uses))
    k.facts = [fact('Practised by', to(person)), first && fact('Recorded from', String(first.span.from)), parts.length > 1 && fact('Parts', count(parts.length).toLowerCase())].filter(Boolean)
  }

  /* training */
  for (const t of training) {
    const { r } = t
    t.lead = ['The place where ', to(person), ` studied ${r.area ? `${r.area} (${r.studyType})` : `for the ${r.studyType}`}${held({ startDate: year(r.startDate), endDate: year(r.endDate) })}.`]
    const ended = Number(year(r.endDate))
    const next = ended && posts.filter((p) => p.r.startDate && p.span.from >= ended).sort((a, b) => a.r.startDate.localeCompare(b.r.startDate))[0]
    if (next) t.body.push(para(['The first post recorded afterwards is at ', to(next), `, ${next.span.from}.`]))
    t.facts = [r.area && fact('Field', r.area), fact('Award', r.studyType), years(r) && fact('Years', years(r)), next && fact('Followed by', to(next)), r.url && fact('Address', { href: r.url, text: plainUrl(r.url) })].filter(Boolean)
  }

  /* what refers back: every entry that points here and is not already named in the closing lines */
  const nodesOf = (e) => [...e.lead, ...e.body.flatMap((b) => (b.points ? b.points.flat() : b.nodes)), ...e.facts.flatMap((f) => f.nodes)]
  // (the infobox says who came before and after, so that is not said twice)
  const pointsTo = new Map(all.map((e) => [e.id, new Set([...nodesOf({ ...e, facts: [] }), ...e.closing.flatMap((c) => c.refs)].map((n) => n.to).filter(Boolean))]))
  for (const e of all) {
    const already = new Set(e.closing.flatMap((c) => c.refs.map((x) => x.to)))
    const back = all.filter((o) => o !== e && pointsTo.get(o.id).has(e.id) && !already.has(o.id))
    // everything points to the person, so there it would only repeat the index
    if (back.length && e !== person) e.closing.push(refs('Referred to in', back))
  }

  /* order, index, thumb notches */
  const collator = collatorFor(settings?.alphabet)
  const plain = (n) => (typeof n === 'string' ? n : n.text)
  for (const e of all) {
    e.heads = [...new Set([fold(e.main), fold(e.natural), fold(e.rest)])].filter(Boolean)
    e.search = fold([e.main, e.rest, e.natural, ...nodesOf(e).map(plain), ...e.closing.flatMap((c) => c.refs.map(plain)), ...(e.outside || []).flatMap(([l, n]) => [l, n.text])].join(' '))
    e.size = nodesOf({ ...e, facts: [] }).map(plain).join('').length
  }
  // "CAD. See Drawing": a part of a skill has a line of its own, unless something else has that name
  const heads = new Set(all.flatMap((e) => [fold(e.main), fold(e.natural)]))
  const sees = new Map()
  for (const k of skills)
    for (const part of new Set(k.r.keywords)) {
      const key = fold(part)
      if (heads.has(key)) continue
      if (!sees.has(key)) sees.set(key, { kind: 'see', id: `see ${key}`, main: part, rest: '', refs: [] })
      sees.get(key).refs.push(to(k))
    }
  const order = (a, b) => collator.compare(a.main, b.main) || (a.nth || 0) - (b.nth || 0) || collator.compare(a.rest, b.rest)
  const entries = [...all].sort(order)
  const items = [...all, ...sees.values()].sort(order)
  const grouped = entries.length > GROUP_OVER
  const index = grouped ? KINDS.flatMap(([k]) => entries.filter((e) => e.kind === k)) : entries

  const letter = (e) => {
    const ch = [...fold(e.main).replace(/^[^\p{L}\p{N}]+/u, '')][0] || '·'
    return /\p{N}/u.test(ch) ? '1' : ch.toUpperCase()
  }
  let thumbs = []
  entries.forEach((e) => {
    const l = letter(e)
    const last = thumbs[thumbs.length - 1]
    if (last?.b === l) last.ids.push(e.id)
    else thumbs.push({ a: l, b: l, ids: [e.id] })
  })
  while (thumbs.length > NOTCHES) {
    let at = 0
    thumbs.forEach((t, i) => i && thumbs[i - 1].ids.length + t.ids.length < thumbs[at].ids.length + thumbs[at + 1].ids.length && (at = i - 1))
    const [x, y] = thumbs.splice(at, 2)
    thumbs.splice(at, 0, { a: x.a, b: y.b, ids: [...x.ids, ...y.ids] })
  }

  const spans = all.map((e) => e.span).filter(Boolean)
  const axis = spans.length ? { from: Math.min(...spans.map((x) => x.from)), to: Math.max(...spans.map((x) => x.to)) } : null
  if (axis && axis.to > axis.from) {
    person.span = { from: axis.from, to: axis.to, open: posts.some((p) => p.span?.open) }
    person.marks = [...new Set([...posts, ...works, ...training].filter((e) => e.span).map((e) => e.span.from))]
  }

  const tally = KINDS.map(([k, one, many]) => [entries.filter((e) => e.kind === k).length, one, many]).filter(([n]) => n)
  return {
    person,
    entries,
    items,
    index,
    grouped,
    thumbs,
    collator,
    axis: axis && axis.to > axis.from ? axis : null,
    byId,
    letter,
    tally: tally.map(([n, one, many]) => `${count(n).toLowerCase()} ${n === 1 ? one.toLowerCase().replace('training', 'place of training') : many}`),
  }
}

// The printed page an entry opens: the entry, then those that follow it until the page is full.
export function pageFor(volume, id) {
  const { items } = volume
  const at = items.findIndex((e) => e.id === id)
  let room = PAGE - items[at].size
  let end = at + 1
  while (end < items.length && end - at <= MAX_AFTER && (room > 0 || end === at + 1)) {
    const e = items[end]
    room -= 90 + (e.lead ? e.lead.map((n) => (typeof n === 'string' ? n : n.text)).join('').length : 0)
    end++
  }
  return { on: new Set(items.slice(at, end).map((e) => e.id)), first: items[at], last: items[end - 1], ends: end === items.length }
}

// The two entries a word that is not in the volume would stand between.
export function neighbours(volume, query) {
  const i = volume.entries.findIndex((e) => volume.collator.compare(e.main, query) > 0)
  const at = i < 0 ? volume.entries.length : i
  return [volume.entries[at - 1], volume.entries[at]]
}
