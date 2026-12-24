// Turns a résumé into lines for the tables.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { capital, covered, inLetters, inWords, makeAxis, span } from './figures'

export const SECTIONS = ['analysis', 'work', 'projects', 'skills', 'education', 'sideProject', 'outside']

// ---- words, for tags and for the find field

export const plain = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const words = (text) => String(text || '').match(/[\p{L}\p{N}\p{M}+#]+/gu) || []
const single = (w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)
export const tagKey = (text) => words(plain(text)).map(single).join(' ')

// Does this text name this term? Whole words only, forgiving a plural and, for longer words, a short ending
// ("design" is named by "designer"). Words of three letters or fewer must match exactly, capitals included.
function sameWord(term, word) {
  if (term.length <= 3) return term === word
  const a = single(plain(term))
  const b = single(plain(word))
  return a === b || (a.length >= 5 && b.startsWith(a) && b.length - a.length <= 2)
}
function names(textWords, text, term) {
  // scripts written without spaces have no words to compare
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(term)) return text.includes(term)
  const t = words(term)
  if (!t.length) return false
  return textWords.some((_, i) => t.every((w, j) => textWords[i + j] !== undefined && sameWord(w, textWords[i + j])))
}
// "Grading and drainage" is named by either half
const parts = (keyword) => [keyword, ...keyword.split(/\s+and\s+|\s*[&,/]\s*/i)].filter(Boolean)

const unique = (tags) => [...new Map(tags.filter((t) => tagKey(t)).map((t) => [tagKey(t), t])).values()]

// ---- the opening

// the first sentence, and what is left after it
function firstSentence(text) {
  const [first = '', ...rest] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  const lead = cut ? cut[0] : first
  return [lead, [first.slice(lead.length).trim(), ...rest].filter(Boolean)]
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

// `live` is false until the reader's own date is known
export function build(resume, settings, today, live) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const named = settings?.sectors && typeof settings.sectors === 'object' ? settings.sectors : {}
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

  // The vocabulary: the projects' own keywords and the names of the skill families. A family is named by an
  // entry when its name or one of its skills is.
  const keywords = unique(projects.flatMap((p) => p.keywords))
  const tagsIn = (own, texts) => {
    const text = texts.filter(Boolean).join(' . ')
    const w = words(text)
    return {
      own: unique(own),
      all: unique([
        ...own,
        ...keywords.filter((k) => names(w, text, k)),
        ...skills.filter((f) => [f.name, ...f.keywords.flatMap(parts)].some((k) => names(w, text, k))).map((f) => f.name),
      ]),
    }
  }

  const issues = (on('projects') ? projects : []).map((p, i) => {
    const tags = tagsIn(p.keywords, [p.name, p.description, ...p.highlights, ...p.keywords])
    const s = span(p, today, live)
    return {
      id: `issue-${i}`,
      name: p.name,
      kinds: tags.own,
      tags: tags.all,
      span: s,
      years: period(p.startDate, p.endDate),
      open: Boolean(s?.open),
      dated: Boolean(s || p.endDate),
      result: p.highlights[0] || p.description,
      description: p.description,
      points: p.highlights,
      url: p.url,
      find: plain([p.name, p.description, ...p.highlights, ...tags.all, period(p.startDate, p.endDate)].join(' ')),
    }
  })

  const posts = (on('work') ? work : []).map((w, i) => {
    const own = Array.isArray(named[w.name]) ? named[w.name].filter((t) => typeof t === 'string') : []
    const tags = own.length ? { own: unique(own), all: unique(own) } : tagsIn([], [w.name, w.position, w.summary, ...w.highlights])
    const s = span(w, today, live)
    return {
      id: `post-${i}`,
      role: w.position,
      organisation: w.name,
      tags: tags.all,
      span: s,
      from: w.startDate,
      to: w.endDate,
      open: !w.endDate,
      summary: w.summary,
      points: w.highlights,
      url: w.url,
      // same years, by date; the résumé does not say which post a project belongs to
      alongside: s ? issues.filter((p) => p.span && p.span.a < s.b && p.span.b > s.a) : [],
      find: plain([w.position, w.name, w.summary, ...w.highlights, ...tags.all, period(w.startDate, w.endDate)].join(' ')),
    }
  })

  const indices = (on('skills') ? skills : []).map((f, i) => {
    const key = tagKey(f.name)
    const has = (r) => r.tags.some((t) => tagKey(t) === key)
    return {
      id: `index-${i}`,
      name: f.name,
      key,
      terms: f.keywords,
      posts: posts.filter(has).length,
      issues: issues.filter(has).length,
      find: plain([f.name, ...f.keywords].join(' ')),
    }
  })

  const datedPosts = posts.filter((p) => p.span)
  const axis = makeAxis([...posts, ...issues].map((r) => r.span).filter(Boolean))
  const total = covered(datedPosts.map((p) => p.span))
  const exact = datedPosts.every((p) => p.span.exact)
  const least = datedPosts.some((p) => p.span.least)

  // ---- the standfirst: who this is, in one sentence
  let [standfirst, rest] = firstSentence(basics.summary)
  const newest = work[0]
  if (!standfirst) standfirst = basics.label
  if (!standfirst && newest) standfirst = newest.position ? `${newest.position}, ${newest.name}` : newest.name

  // ---- the analysis
  const record = figuresParagraph({ posts, datedPosts, issues, total, exact, least })
  const analysis = on('analysis')
    ? [
        ...rest.map((text) => ({ text })),
        ...paragraphs(extras.why).map((text, i) => ({ head: i ? '' : 'The case', text })),
        ...paragraphs(extras.how).map((text, i) => ({ head: i ? '' : 'The method', text })),
        record && { head: 'The record', text: record, own: true },
        ...paragraphs(extras.next).map((text, i) => ({ head: i ? '' : 'Outlook', text })),
      ].filter(Boolean)
    : []

  const contact = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  return {
    name: basics.name,
    label: basics.label === standfirst ? '' : basics.label,
    place: place(basics.location),
    rtl: RTL.test(basics.name) || RTL.test(basics.label),
    standfirst,
    headline: analysis.length ? headline({ posts, datedPosts, issues, total, exact, least }) : '',
    analysis,
    signed: rest.length > 0 || Boolean(extras.why || extras.how || extras.next),
    contact,
    posts,
    issues,
    indices,
    axis,
    total,
    exact,
    least,
    hasOpen: posts.some((p) => p.open && p.span),
    education: (on('education') ? education : []).map((e) => ({ title: degree(e) || e.institution, at: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url })),
    side: on('sideProject') && extras.sideProject.name ? extras.sideProject : null,
    outside: on('outside') ? { text: paragraphs(extras.outside), interests: interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')) } : { text: [], interests: [] },
  }
}

const things = (n, one) => `${inLetters(n)} ${one}${n === 1 ? '' : 's'}`

// the longest post, when one is longer than all the others
function longest(datedPosts) {
  const [a, b] = [...datedPosts].sort((x, y) => y.span.months - x.span.months)
  if (!a || !b || a.span.months <= b.span.months) return null
  // a post still running, and not yet counted in full, may turn out longer than a closed one
  return !a.open && datedPosts.some((p) => p.span.least) ? null : a
}

function headline({ posts, datedPosts, issues, total, exact, least }) {
  const top = longest(datedPosts)
  if (top) return top.open ? `${top.organisation} is the longest position, and still open` : `${top.organisation} remains the longest position held`
  if (posts.length === 1) return posts[0].span ? `One position, ${posts[0].open ? 'and still open' : 'now closed'}` : `One position on the list: ${posts[0].organisation}`
  if (posts.length && total) return `${capital(things(posts.length, 'position'))} in ${inWords({ months: total, exact, least })}`
  if (posts.length) return `${capital(things(posts.length, 'position'))} on the list`
  if (issues.length) return `${capital(things(issues.length, 'new issue'))} on the list`
  return ''
}

// What the tables say, in sentences. Only counts and dates that were supplied.
function figuresParagraph({ posts, datedPosts, issues, total, exact, least }) {
  const out = []
  if (posts.length) {
    const first = Math.min(...datedPosts.map((p) => p.span.firstYear))
    if (datedPosts.length) {
      out.push(`${capital(things(posts.length, 'post'))} ${posts.length === 1 ? 'is' : 'are'} listed, ${posts.length === 1 ? '' : 'the earliest '}from ${first}, covering ${inWords({ months: total, exact, least })} in all.`)
      if (datedPosts.length < posts.length) out.push(`${capital(things(posts.length - datedPosts.length, 'post'))} came without dates and ${posts.length - datedPosts.length === 1 ? 'is' : 'are'} left out of the count.`)
      const top = longest(datedPosts)
      if (top) out.push(`The longest is ${top.organisation}, at ${inWords(top.span)}.`)
    } else {
      out.push(`${capital(things(posts.length, 'post'))} ${posts.length === 1 ? 'is' : 'are'} listed${posts.length === 1 && posts[0].role ? `: ${posts[0].role} at ${posts[0].organisation}` : ''}. No dates were supplied, so no years are counted.`)
    }
  }
  const dated = issues.filter((p) => p.span)
  if (issues.length) {
    const from = Math.min(...dated.map((p) => p.span.firstYear))
    out.push(`${capital(things(issues.length, 'project'))} ${issues.length === 1 ? 'follows' : 'follow'} under new issues${dated.length ? `, the first begun in ${from}` : ''}.`)
  }
  return out.join(' ')
}
