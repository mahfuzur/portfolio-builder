import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// Works out the whole book from the résumé. Every figure is the sum of the lines under it, and a line
// that cannot be reckoned from the résumé's own dates is entered without an amount.

export const LINES = 12 // lines to a leaf, before the subtotal is carried over
export const COLUMNS = ['years', 'places', 'works', 'stock', 'study']

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LATIN = /^[\p{Script=Latin}\p{M}\p{P}\p{Z}\p{N}]*$/u

// "2021-03" -> { y: 2021, m: 2 }, "2021" -> { y: 2021, m: null }
function read(date) {
  const hit = /^(\d{4})(?:-(\d{2}))?/.exec(date || '')
  return hit && { y: Number(hit[1]), m: hit[2] ? Number(hit[2]) - 1 : null }
}

// The numerals of the person's own locale, when the résumé is not in Latin script.
function numerals(locale, name, country) {
  let to = locale
  try {
    // the language is guessed from the country, and named without its script: some browsers drop the numerals otherwise
    if (!to && country && !LATIN.test(name)) to = `${new Intl.Locale(`und-${country}`).maximize().language}-${country}`
    const f = new Intl.NumberFormat(to || 'en', { useGrouping: false })
    const digits = Array.from({ length: 10 }, (_, i) => f.format(i))
    if (digits.every((d) => [...d].length === 1)) return (v) => String(v).replace(/\d/g, (d) => digits[d])
  } catch {} // not a locale: plain figures
  return String
}

// Reckons how long each entry lasted. Months are used when every date has one; if any date is only a
// year, the whole column is kept in years, so nothing looks more exact than it is. Time that two entries
// share is counted once, at the first of them.
function reckon(entries, now) {
  const spans = entries.map((e) => ({ a: read(e.startDate), b: read(e.endDate) }))
  const inYears = spans.some(({ a, b }) => a && (a.m === null || (b && b.m === null)))
  const counted = new Set()
  let sum = 0
  const lines = spans.map(({ a, b }) => {
    if (!a) return { dated: false, gross: 0, net: 0, sum }
    const from = inYears ? a.y : a.y * 12 + a.m
    const last = inYears ? now.y : now.y * 12 + now.m + 1
    const to = Math.min(last, b ? (inYears ? b.y : b.y * 12 + b.m + 1) : last)
    let net = 0
    for (let t = from; t < to; t++) if (!counted.has(t)) counted.add(t) && net++
    const k = inYears ? 12 : 1
    sum += net * k
    return { dated: true, gross: Math.max(0, to - from) * k, net: net * k, sum }
  })
  const dated = lines.filter((l) => l.dated).length
  return { lines, inYears, sum, known: dated >= 2 && sum > 0, short: sum < 12 }
}

// oldest first, as a ledger is kept. The résumé lists the newest first.
const oldest = (list) => {
  const back = [...list].reverse()
  return back.every((e) => e.startDate || e.endDate) ? back.sort((a, b) => (a.startDate || a.endDate).localeCompare(b.startDate || b.endDate)) : back
}

// The person's first sentence goes on the label and the rest into the memorandum.
function firstSentence(paras) {
  const [first = '', ...rest] = paras
  const stop = /[.!?…]["”’)]*\s+(?=["“‘(]?[\p{Lu}\p{Lo}])|[。！？]/gu
  let hit
  while ((hit = stop.exec(first))) {
    const end = hit.index + hit[0].length
    if (end > 24) return [first.slice(0, end).trim(), [first.slice(end).trim(), ...rest].filter(Boolean)]
  }
  return [first, rest]
}

const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The earliest dated job or project whose own words name this skill.
function firstNamed(skill, sources) {
  const stem = skill.length > 5 ? skill.replace(/s$/i, '') : skill
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escape(stem)}s?(?![\\p{L}\\p{N}])`, skill.length > 4 ? 'iu' : 'u')
  const exact = skill.toLowerCase()
  return sources.find((x) => x.keywords.some((k) => k.toLowerCase() === exact) || (skill.length > 2 && x.texts.some((t) => re.test(t))))
}

export function openBook(resume, settings, stamp) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const now = read(stamp)
  const num = numerals(typeof settings?.numerals === 'string' ? settings.numerals : '', basics.name, basics.location?.countryCode)
  const count = (n, one, many) => `${n < WORDS.length ? WORDS[n] : num(n)} ${n === 1 ? one : many}`

  const short = (d) => d && (d.m === null ? num(d.y) : `${MONTHS[d.m]} ${num(d.y)}`)
  const full = (d) => d && (d.m === null ? num(d.y) : `${LONG[d.m]} ${num(d.y)}`)
  const plural = (n, unit) => `${num(n)} ${unit}${n === 1 ? '' : 's'}`
  const span = (m) => [m >= 12 && plural(Math.floor(m / 12), 'year'), m % 12 && plural(m % 12, 'month')].filter(Boolean).join(' ')
  const dates = (e) => {
    const p = period(e.startDate, e.endDate)
    return num(p)
  }

  // the two date lines of an entry. The one still running is brought up to date every month, so the
  // month it was last made up to is ruled through.
  const when = (e, inYears) => {
    const a = read(e.startDate)
    const b = read(e.endDate)
    if (!a) return b ? { from: short(b) } : null
    if (b) return { from: short(a), to: short(b) === short(a) ? '' : short(b) }
    return { from: short(a), was: inYears ? num(now.y - 1) : MONTHS[(now.m + 11) % 12], to: inYears ? num(now.y) : short(now) }
  }

  // yr and mo, or only one of them, for a time in months
  const time = (m, r) => (m === 0 ? ['–'] : r.short ? [num(m)] : r.inYears ? [num(m / 12)] : [num(Math.floor(m / 12)), num(m % 12)])

  const timed = (list, r) => ({
    figure: r.known && {
      max: r.short ? r.sum : Math.floor(r.sum / 12),
      months: !r.short && !r.inYears,
      unit: r.short ? 'mo' : 'yr',
      said: span(r.sum),
    },
    heads: !r.sum ? [] : r.short ? ['mo'] : r.inYears ? ['yr'] : ['yr', 'mo'],
    total: time(r.sum, r),
    at: (i) => {
      const m = i < 0 ? 0 : r.lines[i].sum
      return r.short ? { value: m, months: null } : { value: Math.floor(m / 12), months: r.inYears ? null : m % 12 }
    },
    subtotal: (i) => time(r.lines[i].sum, r),
    balance: (i) => {
      const upTo = short(read(list[i].endDate))
      return upTo ? `as it stood in ${upTo}` : r.lines[i].dated ? 'as it stands to date' : `as it stood at line ${num(i + 1)}`
    },
  })
  const counted = (n, times) => ({
    figure: n > 1 && { max: n, months: false, unit: '', said: num(n) },
    heads: times ? ['time', 'no.'] : ['no.'],
    total: times ? ['', num(n)] : [num(n)],
    at: (i) => ({ value: i + 1, months: null }),
    subtotal: (i) => (times ? ['', num(i + 1)] : [num(i + 1)]),
    balance: (i) => `as it stood at line ${num(i + 1)}`,
  })

  // how an entry was reckoned, in a sentence
  const reckoning = (e, l, r, noun) => {
    if (!r.sum) return ''
    if (!l.dated) return 'No dates are given, so nothing is added to the figure.'
    const b = read(e.endDate)
    const range = `from ${full(read(e.startDate))} to ${b ? full(b) : 'this day'}`
    if (!l.gross) return `Entered ${range}. The dates give no whole year, so nothing is added.`
    const shared = l.gross - l.net
    return [
      `Reckoned ${range}: ${span(l.gross)}.`,
      shared > 0 && `Time shared with entries above is counted once, so ${span(shared)} ${shared === 1 || shared === 12 ? 'is' : 'are'} taken off.`,
      r.known && `The account then stands at ${span(l.sum)} ${noun}.`,
    ]
      .filter(Boolean)
      .join(' ')
  }
  const site = (url) => (url ? { text: plainUrl(url), href: url } : null)
  const since = (list, one, many) => {
    const e = list[0]
    const d = list.length === 1 && dates(e)
    if (!d) return count(list.length, one, many)
    return `${count(1, one, many)}, ${!e.endDate ? `since ${short(read(e.startDate))}` : d.replace('–', ' to ')}`
  }

  const wanted = Array.isArray(settings?.columns) ? settings.columns : COLUMNS
  const jobs = oldest(work)
  const studies = oldest(education)
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

  const build = {
    years() {
      const r = reckon(jobs, now)
      return {
        ...timed(jobs, r),
        title: r.known ? 'Years' : 'Posts',
        label: r.short ? 'months in work' : 'years in work',
        words: since(jobs, 'post', 'posts'),
        about: 'one line for each post held, oldest first',
        // what came before the first post: shown at the head, never added to the years in work
        forward: wanted.includes('study')
          ? studies.map((e) => ({
              date: when(e, true),
              name: degree(e) || e.institution,
              sub: degree(e) ? e.institution : '',
            }))
          : [],
        entries: jobs.map((e, i) => {
          const l = r.lines[i]
          return {
            date: when(e, r.inYears),
            name: e.name || e.position,
            sub: e.name ? e.position : '',
            remark: paragraphs(e.summary),
            points: e.highlights,
            amount: l.dated ? time(l.net, r) : [],
            struck: l.gross !== l.net && l.net ? time(l.gross, r) : null,
            note: reckoning(e, l, r, 'in work'),
            link: site(e.url),
          }
        }),
      }
    },

    places() {
      const byName = new Map()
      for (const e of jobs) {
        const key = e.name.trim().toLowerCase()
        if (key) byName.set(key, [...(byName.get(key) || []), e])
      }
      const list = [...byName.values()]
      if (list.length < 2) return null
      const times = list.map((posts) => reckon(posts, now))
      const some = times.some((r) => r.sum)
      return {
        ...counted(list.length, some),
        title: 'Places',
        label: 'places worked',
        about: 'one line for each employer, in the order they were joined',
        entries: list.map((posts, i) => {
          const r = times[i]
          const t = r.sum ? (r.sum < 12 ? `${num(r.sum)} mo` : `${num(Math.floor(r.sum / 12))} yr`) : ''
          const held = [...new Set(posts.map((e) => e.position).filter(Boolean))]
          return {
            date: posts[0].startDate ? { from: short(read(posts[0].startDate)) } : null,
            name: posts[0].name,
            sub: posts.length > 1 ? count(posts.length, 'post', 'posts') : '',
            remark: held.length ? [held.join(', then ')] : [],
            points: posts.length > 1 ? posts.map((e) => [e.position, dates(e)].filter(Boolean).join(', ')) : [],
            amount: some ? [t, num(1)] : [num(1)],
            note: r.sum ? `Time there, ${span(r.sum)}.` : '',
            link: site(posts.find((e) => e.url)?.url),
          }
        }),
      }
    },

    works() {
      const side = extras.sideProject
      const list = [...oldest(projects), ...(side.name ? [{ ...side, side: true, highlights: [], keywords: [] }] : [])]
      const lasted = list.map((e) => {
        if (!e.startDate || !e.endDate) return 0
        return reckon([e], now).sum
      })
      const some = lasted.some(Boolean)
      return {
        ...counted(list.length, some),
        title: 'Works',
        label: 'things made',
        words: since(list, 'thing made', 'things made'),
        about: 'one line for each thing made, oldest first',
        entries: list.map((e, i) => ({
          date: when(e.endDate || !e.startDate ? e : { endDate: e.startDate }, true),
          name: e.name,
          sub: e.side ? 'on own account' : e.keywords.join(', '),
          remark: paragraphs(e.description),
          points: e.highlights,
          amount: some ? [lasted[i] ? (lasted[i] < 12 ? `${num(lasted[i])} mo` : `${num(Math.floor(lasted[i] / 12))} yr`) : '', num(1)] : [num(1)],
          note: lasted[i] ? `Time taken, ${span(lasted[i])}.` : e.side ? 'A side project, entered last.' : '',
          link: site(e.url),
        })),
      }
    },

    stock() {
      const sources = [
        ...jobs.map((e) => ({ name: e.name || e.position, start: e.startDate, keywords: [], texts: [e.position, e.summary, ...e.highlights] })),
        ...projects.map((e) => ({ name: e.name, start: e.startDate, keywords: e.keywords, texts: [e.name, e.description, ...e.highlights, ...e.keywords] })),
      ].sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999'))
      const given = settings?.since && typeof settings.since === 'object' ? settings.since : {}
      const seen = new Set()
      const list = skills
        .flatMap((g) => (g.keywords.length ? g.keywords.map((k) => ({ name: k, shelf: g.name, beside: g.keywords })) : [{ name: g.name, shelf: '', beside: [] }]))
        .filter((x) => x.name && !seen.has(x.name.toLowerCase()) && seen.add(x.name.toLowerCase()))
        .map((x) => {
          const told = /^\d{4}/.exec(String(given[x.name] ?? ''))?.[0]
          const from = firstNamed(x.name, sources)
          const start = told || from?.start?.slice(0, 4)
          return { ...x, from, start, years: start ? Math.max(0, now.y - Number(start)) : null }
        })
      const some = list.some((x) => x.years)
      return {
        ...counted(list.length, some),
        title: 'Stock',
        label: 'skills kept in stock',
        words: count(list.length, 'skill in stock', 'skills in stock'),
        about: 'one line for each skill, by the shelf it is kept on',
        heads: some ? ['used', 'no.'] : ['no.'],
        dateHead: 'Shelf',
        entries: list.map((x, i) => {
          const others = x.beside.filter((k) => k !== x.name)
          return {
            shelf: x.shelf,
            ditto: i % LINES > 0 && x.shelf && list[i - 1].shelf === x.shelf,
            name: x.name,
            sub: '',
            remark: x.from ? [`Named under ${x.from.name}${x.from.start ? `, ${num(x.from.start.slice(0, 4))}` : ''}.`] : [],
            points: [],
            amount: some ? [x.years ? `${num(x.years)} yr` : '', num(1)] : [num(1)],
            note: [x.start && `In use since ${num(x.start)}.`, others.length && `Kept beside ${others.join(', ')}.`].filter(Boolean).join(' '),
            link: null,
          }
        }),
      }
    },

    study() {
      const r = reckon(studies, now)
      return {
        ...timed(studies, r),
        title: 'Study',
        label: r.short ? 'months of study' : 'years of study',
        words: since(studies, 'course', 'courses'),
        about: 'one line for each course, oldest first',
        entries: studies.map((e, i) => {
          const l = r.lines[i]
          return {
            date: when(e, r.inYears),
            name: degree(e) || e.institution,
            sub: degree(e) ? e.institution : '',
            remark: [],
            points: [],
            amount: l.dated ? time(l.net, r) : [],
            struck: l.gross !== l.net && l.net ? time(l.gross, r) : null,
            note: e.startDate ? reckoning(e, l, r, 'of study') : '',
            link: site(e.url),
          }
        }),
      }
    },
  }

  const columns = [...new Set(wanted)]
    .filter((id) => COLUMNS.includes(id))
    .map((id) => ({ id, ...build[id]() }))
    .filter((c) => c.entries?.length)
    .map((c) => ({
      forward: [],
      dateHead: 'Date',
      ...c,
      entries: c.entries.map((e) => ({ ...e, tells: Boolean(e.remark.length || e.points.length || e.note || e.link) })),
      hasDates: c.entries.some((e) => e.date || e.shelf) || Boolean(c.forward?.length),
      hasRemarks: c.entries.some((e) => e.remark.length || e.points.length || e.note || e.link),
      leaves: Math.ceil(c.entries.length / LINES),
    }))

  const [sentence, rest] = firstSentence(paragraphs(basics.summary))
  const newest = work[0]
  const memo = [...rest, ...paragraphs(extras.why)]
  const outside = extras.outside || interests.map((i) => i.name).filter(Boolean).join('; ')

  return {
    num,
    count,
    rtl: RTL.test(basics.name),
    script: LATIN.test(basics.name),
    name: basics.name,
    role: [basics.label, place(basics.location)].filter(Boolean),
    // without a summary the label carries the newest post, in the résumé's own words
    sentence: sentence || (newest && !basics.label ? [newest.position, newest.name].filter(Boolean).join(', ') : ''),
    memo,
    long: memo.join(' ').length > 620,
    madeUp: full(now),
    columns,
    notes: [
      ['Method', paragraphs(extras.how)],
      ['Out of hours', paragraphs(outside)],
      ['On order', paragraphs(extras.next)],
    ].filter(([, t]) => t.length),
    remit: [
      basics.email && ['Email', basics.email, `mailto:${basics.email}`],
      basics.url && ['Website', plainUrl(basics.url), basics.url],
      ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
    ].filter(Boolean),
  }
}
