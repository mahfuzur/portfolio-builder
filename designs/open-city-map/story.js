// Turns a résumé into districts, pins and briefings. Everything a pin says comes from here.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['Place', 'Objective', 'What happened', 'Outcome']
const HOLDS = 12 // pins in one district; the rest gather under one numbered pin

// The settings speak of parts of the résumé, the map of districts. Listed in the order the story is told.
const DISTRICTS = [
  { part: 'about', id: 'home', name: 'Home district' },
  { part: 'education', id: 'old', name: 'Old town', more: 'Earlier schooling' },
  { part: 'work', id: 'business', name: 'Business quarter', more: 'Earlier jobs' },
  { part: 'projects', id: 'yards', name: 'The yards', more: 'Earlier projects' },
  { part: 'skills', id: 'market', name: 'Market square', more: 'More stalls' },
  { part: 'contact', id: 'station', name: 'The station' },
]

// capitals and wide spacing suit Latin letters only
export const isLatin = (text) => /^[\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}\p{M}]*$/u.test(text)
const isRtl = (text) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(text)

const text = (t) => paragraphs(t).map((p) => ({ p }))
const oldestFirst = (list) => {
  const turned = [...list].reverse()
  return turned.every((x) => x.startDate) ? turned.sort((a, b) => a.startDate.localeCompare(b.startDate)) : turned
}

// "Waterfronts" and "waterfront" are the same word here
const words = (t) => String(t).toLowerCase().normalize('NFKD').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && w !== 'and').map((w) => w.replace(/s$/, ''))
const within = (few, many) => few.length > 0 && few.every((w) => many.includes(w))
const phrase = (few, all) => few.length > 0 && ` ${all.join(' ')} `.includes(` ${few.join(' ')} `)

export function makeStory(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const items = { home: [], old: [], business: [], yards: [], market: [], station: [] }

  const away = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')
  const home = [
    [...(where ? [{ p: where }] : []), ...text(away)],
    text(extras.why),
    [...text(basics.summary), ...text(extras.how)],
    text(extras.next),
  ]
  if (home.some((x) => x.length)) items.home.push({ title: 'In my own words', parts: home })

  for (const e of oldestFirst(education)) {
    const course = [e.studyType, e.area].filter(Boolean).join(', ')
    items.old.push({ title: e.institution || course, when: period(e.startDate, e.endDate), url: e.url, parts: [[], e.institution && course ? [{ p: course }] : [], [], []] })
  }
  for (const w of oldestFirst(work))
    items.business.push({
      title: w.name || w.position,
      when: period(w.startDate, w.endDate),
      url: w.url,
      parts: [[], w.name && w.position ? [{ p: w.position }] : [], text(w.summary), w.highlights.length ? [{ list: w.highlights }] : []],
      about: words([w.position, w.summary, ...w.highlights].join(' ')),
      tags: [],
    })

  const toYard = (p, side) => {
    // the last highlight tells how it ended, the ones before it what happened
    const points = p.highlights || []
    items.yards.push({
      title: p.name || p.description,
      when: period(p.startDate, p.endDate),
      side,
      parts: [
        p.keywords?.length ? [{ tags: p.keywords }] : [],
        p.name ? text(p.description) : [],
        points.length > 1 ? [{ list: points.slice(0, -1) }] : [],
        [...(points.length ? [{ p: points[points.length - 1] }] : []), ...(p.url ? [{ links: [{ label: 'See it', text: plainUrl(p.url), href: p.url }] }] : [])],
      ],
      about: words([p.name, p.description, ...points].join(' ')),
      tags: (p.keywords || []).map(words),
    })
  }
  const dated = projects.every((p) => p.startDate || p.endDate)
  ;(dated ? [...projects].reverse().sort((a, b) => (a.startDate || a.endDate).localeCompare(b.startDate || b.endDate)) : [...projects].reverse()).forEach((p) => toYard(p))
  if (extras.sideProject?.name || extras.sideProject?.description) toYard(extras.sideProject, true)

  for (const k of skills) {
    const mine = (k.keywords.length ? k.keywords : [k.name]).map(words)
    const seen = [...items.business, ...items.yards].filter((x) => mine.some((m) => phrase(m, x.about) || x.tags.some((t) => within(t, m) || within(m, t))))
    items.market.push({ title: k.name || k.keywords[0], parts: [k.keywords.length ? [{ tags: k.keywords }] : [], [], seen.length ? [{ refs: seen }] : [], []] })
  }

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (links.length) items.station.push({ title: 'Get in touch', parts: [[], [], [], [{ links }]] })

  const wanted = Array.isArray(settings?.sections) ? settings.sections : DISTRICTS.map((d) => d.part)
  const names = settings?.districts || {}
  const districts = DISTRICTS.filter((d) => wanted.includes(d.part) && items[d.id].length).map((d) => ({ ...d, name: (typeof names[d.part] === 'string' && names[d.part].trim()) || d.name }))

  // number everything in story order, and gather what does not fit
  const stops = [] // everything that has a briefing
  const pins = [] // everything that stands on the map
  for (const d of districts) {
    d.pins = []
    const all = items[d.id]
    const spare = all.length > HOLDS ? all.length - HOLDS + 1 : 0
    // jobs, schools and projects run from old to new, so the first ones are the oldest; stalls are gathered from the end
    const groups = d.id === 'market' && spare ? [...all.slice(0, HOLDS - 1).map((x) => [x]), all.slice(HOLDS - 1)] : [...(spare ? [all.slice(0, spare)] : []), ...all.slice(spare).map((x) => [x])]
    for (const group of groups) {
      const pin = { key: pins.length, district: d, stops: [], order: d.pins.length }
      for (const x of group) {
        x.no = stops.length + 1
        x.pin = pin
        x.when ||= ''
        // the place: which district, when, and the address if there is one
        x.where = [x.side ? `${d.name}, after hours` : d.name, x.when].filter(Boolean).join(' · ')
        x.parts = x.parts.map((lines, i) => (i ? lines : [...((d.id === 'home' || d.id === 'market') && lines.length ? [] : [{ p: x.where, ltr: isLatin(d.name) }]), ...lines, ...(x.url ? [{ links: [{ label: 'Website', text: plainUrl(x.url), href: x.url }] }] : [])]))
        stops.push(x)
        pin.stops.push(x)
      }
      const [first, last] = [group[0], group[group.length - 1]]
      pin.many = group.length > 1
      pin.label = pin.many ? `${first.no}–${last.no}` : String(first.no)
      pin.title = pin.many ? d.more : first.title
      pin.when = pin.many ? [...new Set([first.when.split('–')[0], last.when.split('–').pop()])].filter(Boolean).join('–') : first.when
      pins.push(pin)
      d.pins.push(pin)
    }
  }

  // one sentence for the title plate
  const opening = paragraphs(basics.summary)[0] || ''
  const sentence = (opening.match(/^.*?[.!?。؟।](?=\s|$)/su) || [opening])[0]
  const tidy = (list) => [...new Set(list.map((x) => String(x || '').trim()).filter((x) => x.length > 2 && x.length < 25))]
  return {
    name: basics.name,
    label: basics.label,
    sentence: sentence.length < 190 && sentence !== basics.label ? sentence : '',
    rtl: isRtl(basics.name) || (!isLatin(basics.name) && isRtl(basics.summary)),
    districts,
    pins,
    stops,
    river: basics.name.split(/\s+/)[0],
    // streets are named after things in the résumé
    names: {
      home: tidy(interests.map((i) => i.name)),
      old: tidy(education.flatMap((e) => [e.area, e.institution])),
      business: tidy(work.map((w) => w.name)),
      yards: tidy([...projects.flatMap((p) => p.keywords), ...projects.map((p) => p.name)]),
      market: tidy(skills.flatMap((k) => k.keywords)),
      station: tidy([basics.location?.city, basics.location?.region]),
    },
  }
}

const KINDS = { home: 'Lane', old: 'Passage', business: 'Street', yards: 'Wharf', market: 'Row', station: 'Road' }

// writes names on the longest streets of each district, as far as names and room go
export function nameStreets(city, story) {
  const out = []
  for (const d of story.districts) {
    const free = [...story.names[d.id]]
    for (const st of city.streets.filter((x) => x.d === d.id).slice(0, 14)) {
      const i = free.findIndex((n) => st.long > (n.length + 7) * 6.4 + 20)
      if (i < 0) continue
      const [name] = free.splice(i, 1)
      const plain = !isLatin(name)
      const at = [(st.a[0] + st.b[0]) / 2, (st.a[1] + st.b[1]) / 2]
      if (out.some((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < 90)) continue
      out.push({ text: plain ? name : `${name} ${KINDS[d.id]}`.toUpperCase(), plain, at, angle: Math.atan2(st.b[1] - st.a[1], st.b[0] - st.a[0]), wide: st.wide })
    }
  }
  return out
}
