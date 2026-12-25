// Rewrites a résumé as a handful of first-person notes.
// A note is { id, title, date, text, sign }. `text` is a list of paragraphs, and a paragraph a list of
// parts: a plain string, { text, href } for a link, { text, em } for italics, { text, quiet } for a grey year.
import { paragraphs, period, place, plainUrl, slugify } from '../../lib/format'
import { WORDS } from './words'

export const SECTIONS = ['about', 'how', 'experience', 'projects', 'skills', 'education', 'outside', 'next', 'contact']

// closes a sentence that was left open, with the full stop of its own script
export function sentence(text) {
  const t = text.trim()
  if (!t || /[.!?…:;。！？।؟۔][)"'”’»」]*$/u.test(t)) return t
  const last = t.at(-1)
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(last)) return `${t}。`
  if (/[\p{Script=Devanagari}\p{Script=Bengali}]/u.test(last)) return `${t}।`
  return `${t}.`
}

// the first sentence of a longer text, and never half an abbreviation such as "St. Olave" or "1.2 km"
export function firstSentence(text) {
  const line = (paragraphs(text)[0] || '').replace(/\s+/g, ' ')
  const cjk = line.match(/^.+?[。！？]/u)
  if (cjk) return cjk[0]
  for (const m of line.matchAll(/[.!?…।؟۔]+[)"'”’»]*(?=\s+\P{Ll})/gu)) {
    const head = line.slice(0, m.index + m[0].length)
    if (!/(^|\s)\p{L}{1,3}\.$/u.test(head) || /[!?]$/.test(head)) return head
  }
  return sentence(line)
}

// "I was at {place}." with the gaps filled by strings or parts
function fill(template, values) {
  return template
    .split(/(\{\w+\})/)
    .map((bit) => (/^\{\w+\}$/.test(bit) ? (values[bit.slice(1, -1)] ?? '') : bit))
    .flat()
    .filter(Boolean)
}

// Highlights read as running text, about three to a paragraph.
function prose(items) {
  if (!items.length) return []
  const size = items.length <= 4 ? 4 : Math.ceil(items.length / Math.ceil(items.length / 3))
  const out = []
  for (let i = 0; i < items.length; i += size) out.push([items.slice(i, i + size).map(sentence).join(' ')])
  return out
}

const plain = (text) => paragraphs(text).map((p) => [p])

// whether one date is no later than another, comparing only as far as both are known
const upTo = (a, b) => {
  const n = Math.min(a.length, b.length)
  return Boolean(a && b) && a.slice(0, n) <= b.slice(0, n)
}

export function readable(language) {
  try {
    return new Intl.DateTimeFormat(language).resolvedOptions().locale ? language : 'en'
  } catch {
    return 'en'
  }
}

export function makeNotes(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const w = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in w && typeof v === 'string' && v.trim()) w[k] = v.trim()
  const language = readable(settings?.language || 'en')
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const years = (start, end) => (start || end ? period(start, end).replace(/now$/, w.now) : '')
  const month = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const when = (date) => (date.length > 4 ? month.format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`)) : date)
  const listed = (parts) => parts.flatMap((p, i) => (i === 0 ? [p] : [i === parts.length - 1 ? ` ${w.and} ` : ', ', p]))
  const more = (url) => (url ? [fill(w.see, { link: { text: plainUrl(url), href: url } })] : [])

  const span = (start, end, [since, during, within, until]) => {
    if (start && !end) return fill(since, { from: when(start) })
    if (start && when(start) !== when(end)) return fill(during, { from: when(start), to: when(end) })
    if (start) return fill(within, { from: when(start) })
    if (end) return fill(until, { to: when(end) })
    return []
  }

  const job = (x, i) => {
    const older = work[i + 1]
    const newer = work[i - 1]
    const came = older && older.name !== x.name && upTo(older.endDate, x.startDate) ? older.name : ''
    const went = newer && newer.name !== x.name && upTo(x.endDate, newer.startDate) ? newer.name : ''
    const dated = x.startDate || x.endDate
    const at = dated
      ? span(x.startDate, x.endDate, [w.since, w.during, w.within, w.until].map((t) => t.replaceAll('{place}', () => x.name)))
      : [...fill(w.here, { place: x.name }), ...(x.position ? [' ', ...fill(w.role, { role: x.position })] : [])]
    const order = came && went ? w.between : came ? w.before : went ? w.after : ''
    return {
      title: x.position ? fill(w.job, { role: x.position, place: x.name }).join('') : x.name,
      date: years(x.startDate, x.endDate),
      text: [
        ...plain(x.summary),
        ...prose(x.highlights),
        // a job with words of its own needs no "I work at"
        ...(dated || !(x.summary || x.highlights.length) ? [[...at, ...(order ? [' ', ...fill(order, { older: came, newer: went })] : [])]] : []),
        ...more(x.url),
      ],
    }
  }

  const project = (x) => {
    const made = span(x.startDate, x.endDate, [w.makingSince, w.madeDuring, w.madeWithin, w.madeUntil])
    return {
      title: x.name,
      date: years(x.startDate, x.endDate),
      text: [
        ...plain(x.description),
        ...prose(x.highlights),
        ...(made.length || x.keywords.length
          ? [[...made, ...(made.length && x.keywords.length ? [' '] : []), ...(x.keywords.length ? [{ text: sentence(x.keywords.join(', ')), em: true }] : [])]]
          : []),
        ...more(x.url),
      ],
    }
  }

  const school = (e) => {
    const now = e.startDate && !e.endDate
    const at = e.url ? { text: e.institution, href: e.url } : e.institution
    const area = e.area && e.studyType ? `${e.area} (${e.studyType})` : e.area || e.studyType
    const text = area ? fill(now ? w.subjectNow : w.subject, { area, place: at }) : fill(now ? w.schoolNow : w.school, { place: at })
    // with a single school its years already stand beside the title
    const date = education.length > 1 && years(e.startDate, e.endDate)
    return date ? [...text, ' ', { text: date, quiet: true }] : text
  }

  // the years of all the schools together
  const schooling = () => {
    const starts = education.map((e) => e.startDate).filter(Boolean).sort()
    const ends = education.map((e) => e.endDate).filter(Boolean).sort()
    const open = education.some((e) => e.startDate && !e.endDate)
    return years(starts[0] || '', open ? '' : ends.at(-1) || '')
  }

  const where = place(basics.location)
  const profiles = basics.profiles.map((p) => ({ text: p.network, href: p.url }))
  const links = [
    basics.email && { text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { text: plainUrl(basics.url), href: basics.url },
    ...profiles,
  ].filter(Boolean)

  const letter = () => {
    const first = [
      ...(basics.email ? fill(w.address, { email: links[0] }) : []),
      ...(basics.email && where ? [' '] : []),
      ...(where ? fill(w.lives, { place: where }) : []),
    ]
    const second = [
      ...(basics.url ? fill(w.site, { site: { text: plainUrl(basics.url), href: basics.url } }) : []),
      ...(basics.url && profiles.length ? [' '] : []),
      ...(profiles.length ? fill(basics.email || basics.url ? w.also : w.on, { profiles: listed(profiles) }) : []),
    ]
    return { title: basics.email ? w.write : w.find, text: [first, second].filter((p) => p.length) }
  }

  const side = extras.sideProject
  const groups = [
    {
      name: 'self',
      notes: [
        on('about') && (basics.summary || extras.why) && {
          title: extras.why ? w.why : w.what,
          text: [...plain(extras.why), ...plain(basics.summary)],
          sign: [basics.name, basics.label, where].filter(Boolean).join(', '),
        },
        on('how') && extras.how && { title: w.how, text: plain(extras.how) },
      ],
    },
    { name: 'worked', label: w.worked, notes: on('experience') ? work.map(job) : [] },
    {
      name: 'made',
      label: w.made,
      notes: on('projects')
        ? [
            ...projects.map(project),
            side.name && { title: side.name, text: [...plain(side.description), fill(w.aside, {}), ...more(side.url)] },
          ]
        : [],
    },
    {
      name: 'rest',
      notes: [
        on('skills') && skills.length > 0 && {
          title: w.know,
          text: skills.map((k) => [{ text: sentence(k.name), em: true }, ...(k.keywords.length ? [` ${k.keywords.map(sentence).join(' ')}`] : [])]),
        },
        on('education') && education.length > 0 && { title: w.studied, date: schooling(), text: education.map(school) },
        on('outside') && (extras.outside || interests.length > 0) && {
          title: w.outside,
          text: extras.outside ? plain(extras.outside) : [[interests.map((i) => sentence(i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name)).join(' ')]],
        },
        on('next') && extras.next && { title: w.next, text: plain(extras.next) },
        on('contact') && links.length > 0 && letter(),
      ],
    },
  ]

  // an address for each note, made from its title; two notes with one title still get two addresses
  const used = new Set()
  for (const g of groups) {
    g.notes = g.notes.filter(Boolean).map((n) => {
      const base = slugify(n.title) || 'note'
      let id = base
      for (let i = 2; used.has(id); i++) id = `${base}-${i}`
      used.add(id)
      return { date: '', sign: '', ...n, id }
    })
  }
  const shown = groups.filter((g) => g.notes.length)
  if (shown.length === 1) shown[0].label = ''

  const said = basics.summary ? firstSentence(basics.summary) : [basics.label, where].filter(Boolean).join(', ')
  return {
    words: w,
    language,
    groups: shown,
    // a title with nothing to say beneath it stays in the list, but there is no page to open
    notes: shown.flatMap((g) => g.notes).filter((n) => n.text.length),
    line: said && sentence(said),
    links: on('contact') ? links : [],
  }
}

// "rtl" when most of the résumé's own words are in a right-to-left script
export function directionOf(resume) {
  const { basics, work, projects } = resume
  const text = [basics.name, basics.label, basics.summary, ...work.map((x) => x.position + x.name + x.summary), ...projects.map((x) => x.name + x.description)].join(' ')
  const rtl = (text.match(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) || []).length
  const all = (text.match(/\p{L}/gu) || []).length
  return rtl * 2 > all ? 'rtl' : 'ltr'
}
