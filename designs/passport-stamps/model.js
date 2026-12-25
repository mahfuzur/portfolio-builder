// Turns a résumé into the leaves of a booklet: which pages there are, in what order, and what is
// stamped, stuck or printed on each. No DOM here, so the build and the browser agree on every page.
import { host, paragraphs, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['entries', 'visas', 'declarations', 'endorsements', 'seals', 'notify', 'visits']
export const STAMPED = ['collected', 'entries', 'visas']
const JOBS = 3 // jobs on a page, two stamps each
const LEAVES = 24 // pages in the thickest booklet
const SMALL = 24 // small stamps on a collected page
const WORDS = 70 // what one endorsement holds
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
const words = (t) => String(t || '').split(/\s+/).filter(Boolean)
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
// scripts whose letters join, or sit above and below each other, cannot be set round a rim one by one
export const straightOnly = (t) => /[\u0590-\u0dff\u0e00-\u109f\u1780-\u17ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(t)

// "14 Mar 2021", "Mar 2021" or "2021"
export function day(d) {
  const [y, m, dd] = String(d || '').split('-')
  return [dd && String(+dd), m && MONTHS[m - 1], y].filter(Boolean).join(' ')
}
const span = (a, b, open) => {
  if (!a) return b ? `until ${day(b)}` : ''
  if (!b) return open ? `${day(a)} to date` : day(a)
  return day(a) === day(b) ? day(a) : `${day(a)} to ${day(b)}`
}
// a date as a count of months, for sorting and for telling a long project from a short one
const at = (d, end) => {
  if (!d) return null
  const [y, m] = d.split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}

// A small fixed-seed generator: the same name always gives the same paper, tilt and ink.
export function seeded(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

export function initials(name) {
  const parts = name.split(/[\s-]+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  if (!parts.length) return '·'
  const first = (w) => [...w.replace(/^[^\p{L}\p{N}]+/u, '')][0].toUpperCase()
  return parts.length === 1 ? first(parts[0]) : first(parts[0]) + (straightOnly(name) ? '\u200c' : '') + first(parts[parts.length - 1]) // letters that join are kept apart
}

const sentence = (t) => (t && !/[.!?…。！？।]$/.test(t) ? `${t}.` : t)
// a text cut into cards of seventy words, at the end of a sentence when there is one near
function cards(text) {
  const all = words(text)
  const out = []
  while (all.length) {
    let n = 0
    let len = 0
    while (n < all.length && n < WORDS && (n === 0 || len + all[n].length < 400)) len += all[n++].length + 1
    if (n < all.length) {
      for (let k = n; k > n * 0.55; k--)
        if (/[.!?]$/.test(all[k - 1])) {
          n = k
          break
        }
    }
    out.push(all.splice(0, n).join(' '))
  }
  return out
}

// oldest first. Lists come newest first, so turn them round, then trust the dates if all have one
function inOrder(list) {
  const out = [...list].reverse()
  return out.every((x) => x.startDate || x.endDate)
    ? out.sort((a, b) => at(a.startDate || a.endDate) - at(b.startDate || b.endDate))
    : out
}

const ENTRY = ['circle', 'oval', 'ring', 'cut']
const EXIT = ['box', 'cut', 'box', 'oval']
const INK = ['blue', 'red', 'black']

function press(seed, i, shapes) {
  const r = seeded(seed)
  r()
  return {
    shape: shapes[i % shapes.length],
    ink: INK[(i + Math.floor(r() * 2)) % 3],
    tilt: +((r() < 0.5 ? -1 : 1) * (2 + r() * 7)).toFixed(1),
    dx: +(r() * 2 - 1).toFixed(2),
    dy: +(r() * 2 - 1).toFixed(2),
    rough: Math.floor(r() * 3),
    hit: Math.floor(r() * 360),
  }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const [lead, ...rest] = paragraphs(basics.summary)
  const cut = lead ? lead.match(/^.+?[.!?。！？](?=\s|$)/s) : null
  const observation = cut ? cut[0] : lead || ''

  const jobs = on('entries')
    ? inOrder(work).map((w, i) => {
        const entry = press(`${w.name} in ${i}`, i, ENTRY)
        const exit = press(`${w.name} out ${i}`, i, EXIT)
        if (exit.ink === entry.ink) exit.ink = INK[(INK.indexOf(entry.ink) + 1) % 3]
        return {
          id: `job-${i}`,
          name: w.name,
          role: w.position,
          from: day(w.startDate),
          to: day(w.endDate),
          current: !w.endDate,
          start: at(w.startDate),
          end: at(w.endDate, true),
          entry,
          exit,
          note: {
            title: w.name,
            meta: [w.position, span(w.startDate, w.endDate, true)].filter(Boolean),
            cards: cards([w.summary, ...w.highlights].map(sentence).filter(Boolean).join(' ')),
            url: w.url,
          },
        }
      })
    : []

  const side = extras.sideProject
  const works = on('visas')
    ? [
        ...inOrder(projects).map((p) => {
          const long = p.startDate && p.endDate && at(p.endDate, true) - at(p.startDate) >= 18
          return { ...p, major: Boolean(p.highlights.length || long) }
        }),
        ...(side.name ? [{ ...side, highlights: [], keywords: [], startDate: '', endDate: '', major: false, side: true }] : []),
      ].map((p, i) => ({
        id: `project-${i}`,
        name: p.name,
        text: p.description,
        words: p.keywords,
        from: day(p.startDate),
        to: day(p.endDate),
        when: span(p.startDate, p.endDate, false),
        major: p.major,
        side: Boolean(p.side),
        press: press(`${p.name} project ${i}`, i, ['oval', 'box', 'circle', 'cut']),
        note: {
          title: p.name,
          meta: [p.side ? 'Side project' : '', span(p.startDate, p.endDate, false)].filter(Boolean),
          // the label has room for about three lines; what it cuts short is written out in full here
          cards: cards(
            [!p.major || p.description.length > 125 || !p.highlights.length ? p.description : '', ...p.highlights]
              .map(sentence)
              .filter(Boolean)
              .join(' ')
          ),
          url: p.url,
        },
      }))
    : []

  // ---- the other pages, each packed by a rough count of printed lines
  const lines = (t, w) => Math.ceil(t.length / w)
  const declared = on('declarations')
    ? [
        ['Observations, continued', [lead && lead.slice(observation.length).trim(), ...rest].filter(Boolean)],
        ['Purpose of journey', paragraphs(extras.why)],
        ['Manner of travel', paragraphs(extras.how)],
        ['When not travelling', extras.outside ? paragraphs(extras.outside) : [interests.map((x) => x.name).join(', ')].filter(Boolean)],
        ['Next destination', paragraphs(extras.next)],
      ].filter(([, t]) => t.length)
    : []
  const declarations = pack(
    // a very long statement goes on over the page
    declared.flatMap(([label, texts]) =>
      texts
        .flatMap((t) => {
          const out = ['']
          for (const w of words(t)) {
            if (out[out.length - 1].length + w.length > 640) out.push('')
            out[out.length - 1] += (out[out.length - 1] && ' ') + w
          }
          return out
        })
        .reduce((all, t) => {
          const last = all[all.length - 1]
          if (last && last.size + lines(t, 50) + 0.4 <= 17) {
            last.texts.push(t)
            last.size += lines(t, 50) + 0.4
          } else all.push({ label: all.length ? `${label}, continued` : label, texts: [t], size: 1.5 + lines(t, 50) })
          return all
        }, [])
    ),
    22
  )

  const groups = on('endorsements') ? skills.map((k, i) => ({ ...k, no: i + 1, size: 2.6 + k.keywords.reduce((n, w) => n + lines(w, 34), 0) })) : []
  const endorsements = pack(
    groups.flatMap((g) => {
      const parts = chunk(g.keywords, 14)
      return parts.length > 1 ? parts.map((keywords, i) => ({ ...g, name: i ? `${g.name}, continued` : g.name, keywords, size: 2.6 + keywords.reduce((n, w) => n + lines(w, 34), 0) })) : [g]
    }),
    19
  )

  const seals = on('seals')
    ? chunk(
        inOrder(education).map((e, i) => ({
          name: e.institution,
          degree: [e.studyType, e.area].filter(Boolean).join(' '),
          year: (e.endDate || e.startDate).slice(0, 4),
          when: span(e.startDate, e.endDate, true),
          url: e.url,
          points: 28 + Math.floor(seeded(e.institution + i)() * 5) * 4,
        })),
        3
      )
    : []

  const contact = on('notify')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => p.url && [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  // ---- binding: how many pages the stamps may have once the rest is counted
  const others = 2 + declarations.length + endorsements.length + seals.length + (contact.length ? 1 : 0) + (on('visits') ? 1 : 0)
  let visaPages = labels(works)
  if (others + visaPages.length + Math.ceil(jobs.length / JOBS) > LEAVES) {
    // too many: only the newest projects keep a full label
    const keep = new Set(works.filter((p) => p.major).slice(-4))
    works.forEach((p) => (p.major = keep.has(p)))
    visaPages = labels(works)
  }
  const room = Math.max(2, LEAVES - others - visaPages.length)
  let stamped = jobs
  let collected = []
  if (Math.ceil(jobs.length / JOBS) > room) {
    let n = 1
    while (jobs.length - (room - n) * JOBS > n * SMALL && n < room - 1) n++
    stamped = jobs.slice(-(room - n) * JOBS)
    collected = chunk(jobs.slice(0, -(room - n) * JOBS), n < room - 1 ? SMALL : Infinity)
  }

  const pages = [
    { kind: 'cover', title: 'Contents' },
    { kind: 'identity', title: 'Identity' },
    ...collected.map((list) => ({ kind: 'collected', title: 'Collected entries', nav: 'Entries', list, clear: true })),
    ...chunk(stamped, JOBS).map((list) => ({ kind: 'entries', title: 'Entries', nav: 'Entries', list, clear: true })),
    ...visaPages.map((list) => ({ kind: 'visas', title: list.some((p) => p.major) ? 'Visas' : 'In transit', nav: 'Visas', list, clear: true })),
    ...declarations.map((list) => ({ kind: 'declarations', title: 'Declarations', nav: 'Declarations', list, clear: list.size <= 13 })),
    ...endorsements.map((list) => ({ kind: 'endorsements', title: 'Endorsements', nav: 'Endorsements', list, clear: false })),
    ...seals.map((list) => ({ kind: 'seals', title: 'Seals', nav: 'Seals', list, clear: false })),
    ...(contact.length ? [{ kind: 'notify', title: 'Notify', nav: 'Notify', list: contact }] : []),
    ...(on('visits') ? [{ kind: 'visits', title: 'Visits', nav: 'Visits' }] : []),
  ]
  // leaves have two sides: an odd page out gets a clear page to face it
  if (pages.length % 2) {
    let i = pages.findLastIndex((p) => p.kind === 'visas' || p.kind === 'entries')
    if (i < 0) i = 1
    pages.splice(i + 1, 0, { kind: 'clear', title: 'Remarks', clear: true })
  }
  pages.forEach((p, i) => (p.no = i + 1))
  // the first page with stamps: its first impression lands alone
  const opening = pages.find((p) => STAMPED.includes(p.kind))
  if (opening) opening.first = true

  const contents = []
  for (const p of pages) if (p.nav && !contents.some((c) => c.nav === p.nav)) contents.push({ nav: p.nav, page: p.no - 1 })

  const started = jobs.map((j) => j.from.slice(-4)).filter(Boolean)
  const now = work.find((w) => !w.endDate && w.startDate)
  return {
    name: basics.name,
    label: basics.label,
    base: place(basics.location),
    employer: now ? now.name : '',
    observation,
    mark: initials(basics.name),
    pages,
    contents,
    counts: { entries: jobs.length, visas: works.length, since: started.sort()[0] || '' },
    rtl: RTL.test(basics.name),
    seed: basics.name,
  }
}

// Fills pages in order; `size` is the running height of the list in lines.
function pack(list, max) {
  const out = []
  for (const x of list) {
    const last = out[out.length - 1]
    if (last && last.size + x.size <= max) {
      last.push(x)
      last.size += x.size
    } else {
      const page = [x]
      page.size = x.size
      out.push(page)
    }
  }
  return out
}

// A page takes three rows: a full label is a row and a half, two transit stamps share one row.
function labels(works) {
  const major = chunk(works.filter((p) => p.major), 2)
  const minor = works.filter((p) => !p.major)
  if (major.length && major[major.length - 1].length === 1) major[major.length - 1].push(...minor.splice(0, 2))
  return [...major, ...chunk(minor, 6)]
}
