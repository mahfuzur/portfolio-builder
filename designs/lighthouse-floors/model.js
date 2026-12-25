// Turns a résumé into a tower: a list of floors from the foot to the lamp, each with its things.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const HEX = /^#[0-9a-f]{6}$/i
export const SECTIONS = ['education', 'about', 'experience', 'projects', 'skills', 'contact']

// The wall of each room, all mixed from the palette.
const WALLS = { store: '#8fa3a3', living: '#dfae98', work: '#e3cc98', chart: '#aac3c0', watch: '#486876' }

// n things over as few floors as possible, evenly: 7 at most 5 -> [4, 3]
function share(list, most) {
  const floors = Math.ceil(list.length / most)
  const out = []
  let from = 0
  for (let i = 0; i < floors; i++) {
    const n = Math.ceil((list.length - from) / (floors - i))
    out.push(list.slice(from, from + n))
    from += n
  }
  return out
}

// "2016–now" for a whole floor of jobs
function span(items) {
  const starts = items.map((x) => year(x.startDate)).filter(Boolean).sort()
  if (!starts.length) return ''
  const open = items.some((x) => x.startDate && !x.endDate)
  const ends = items.map((x) => year(x.endDate)).filter(Boolean).sort()
  const a = starts[0]
  const b = open ? 'now' : ends[ends.length - 1]
  return a === b ? a : `${a}–${b}`
}

function firstSentence(text) {
  const first = paragraphs(text)[0] || ''
  const m = first.match(/^[\s\S]*?(?:[.!?؟](?=\s|$)|[。！？])/)
  const said = (m ? m[0] : first).trim()
  // a slate is only so big: the whole text hangs in the living room
  return said.length > 170 ? `${said.slice(0, 165).replace(/\s+\S*$/, '')}…` : said
}

// About how wide a letter is, in ems of Bitter Bold.
const wide = (ch) => {
  if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(ch)) return 1.02
  if (/[MWmw@%&]/.test(ch)) return 0.88
  if (/[A-Z0-9]/.test(ch)) return 0.68
  if (/[iljtfrI1.,'’:;|! -]/.test(ch)) return 0.36
  return 0.57
}
const width = (text) => [...text].reduce((n, ch) => n + wide(ch), 0)

// The largest size at which a text fits a box `w` wide in at most `lines` lines.
export function fit(text, { w, lines, max, min }) {
  const words = String(text).split(/\s+|(?<=-)/).filter(Boolean)
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text)
  for (let size = max; size > min; size -= max / 60) {
    const room = w / size
    let n = 1
    let used = 0
    let ok = true
    for (const word of words) {
      const ww = width(word)
      if (ww > room) {
        if (!cjk) {
          ok = false
          break
        }
        n += Math.floor((used + ww) / room)
        used = (used + ww) % room
      } else if (used && used + 0.3 + ww > room) {
        n++
        used = ww
      } else used += (used ? 0.3 : 0) + ww
    }
    if (ok && n <= lines) return Math.round(size * 100) / 100
  }
  return min
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const floors = []

  // ---- store room: a crate for each place of study
  if (on('education') && education.length) {
    share(education, 6)
      .reverse()
      .forEach((items) =>
        floors.push({
          kind: 'store',
          name: 'Store room',
          short: 'Store',
          years: '',
          note: ['The crate on top is the latest.', 'Pick a crate to read its papers.'],
          items: items.map((e) => ({
            tag: e.institution,
            when: period(e.startDate, e.endDate),
            title: e.institution,
            sub: [e.studyType, e.area].filter(Boolean).join(', '),
            url: e.url,
          })),
        })
      )
  }

  // ---- living room: words in frames
  if (on('about')) {
    const frames = [
      { tag: 'About', title: 'About', text: paragraphs(basics.summary) },
      { tag: 'Why', title: 'Why this work', text: paragraphs(extras.why) },
      { tag: 'How', title: 'How I work', text: paragraphs(extras.how) },
      { tag: 'Outside', title: 'Outside work', text: paragraphs(extras.outside), list: interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')) },
    ].filter((f) => f.text.length || f.list?.length)
    if (frames.length)
      floors.push({
        kind: 'living',
        name: 'Living room',
        short: 'Living',
        years: '',
        note: ['Nothing in the frames but words.', 'Pick a frame to read it.'],
        items: frames,
      })
  }

  // ---- workroom: a tool chest for each job, five to a floor, the earliest lowest
  if (on('experience') && work.length) {
    const rooms = share(work, 5).reverse()
    rooms.forEach((items) =>
      floors.push({
        kind: 'work',
        name: 'Workroom',
        short: 'Work',
        years: span(items),
        note: ['The newest chest stands nearest the stair.', 'Open a chest to see what is in it.'],
        items: items.map((j) => ({
          tag: j.position || j.name,
          by: j.position ? j.name : '',
          when: period(j.startDate, j.endDate),
          title: j.position || j.name,
          sub: j.position ? j.name : '',
          text: paragraphs(j.summary),
          list: j.highlights,
          url: j.url,
        })),
      })
    )
  }

  // ---- chart room: a rolled chart for each project
  if (on('projects')) {
    const charts = projects.map((p) => ({
      tag: p.name,
      when: period(p.startDate, p.endDate).replace(/–now$/, p.endDate ? '–now' : ''),
      title: p.name,
      text: paragraphs(p.description),
      list: p.highlights,
      words: p.keywords,
      url: p.url,
    }))
    const side = extras.sideProject
    if (side.name) charts.push({ tag: side.name, when: '', sub: 'Side project', title: side.name, text: paragraphs(side.description), url: side.url })
    if (charts.length)
      share(charts, 6)
        .reverse()
        .forEach((items) =>
          floors.push({
            kind: 'chart',
            name: 'Chart room',
            short: 'Charts',
            years: '',
            note: ['One chart fits the table at a time.', 'Take a chart from the rack to unroll it.'],
            items,
          })
        )
  }

  // ---- watch room: an instrument for each group of skills
  if (on('skills') && skills.length) {
    const groups = skills.filter((g) => g.keywords.length).map((g) => ({ tag: g.name, title: g.name, words: g.keywords }))
    const loose = skills.filter((g) => !g.keywords.length).map((g) => g.name)
    if (loose.length) groups.push({ tag: groups.length ? 'Also' : 'Skills', title: groups.length ? 'Also' : 'Skills', words: loose })
    share(groups, 6)
      .reverse()
      .forEach((items) =>
        floors.push({
          kind: 'watch',
          name: 'Watch room',
          short: 'Watch',
          years: '',
          note: ['Every mark on a dial is a skill.', 'Tap a dial to read the engraving.'],
          items,
        })
      )
  }

  // ---- lamp room: a boat for each way to reach the person
  const boats = []
  if (on('contact')) {
    if (basics.email) boats.push({ tag: 'Email', text: basics.email, href: `mailto:${basics.email}` })
    if (basics.url) boats.push({ tag: 'Website', text: plainUrl(basics.url), href: basics.url })
    for (const p of basics.profiles) boats.push({ tag: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })
  }
  floors.push({ kind: 'lamp', name: 'Lamp room', short: 'Lamp', years: '', items: [], boats, next: on('contact') ? paragraphs(extras.next) : [] })

  const ids = new Map()
  const total = floors.length
  floors.forEach((f, i) => {
    const base = f.name.toLowerCase().replace(/ /g, '-')
    const n = (ids.get(base) || 0) + 1
    ids.set(base, n)
    f.id = n > 1 ? `${base}-${n}` : base
    f.no = i + 1
    f.of = total
    f.says = `Floor ${i + 1} of ${total}, ${f.name.toLowerCase()}${f.years ? `, ${f.years}` : ''}`
    const wall = settings?.walls?.[f.kind]
    f.wall = HEX.test(wall || '') ? wall : WALLS[f.kind]
    f.items.forEach((x, k) => (x.id = `${f.id}-no-${k + 1}`))
  })

  const slate = on('about') ? firstSentence(basics.summary) : ''
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    slate,
    rtl: RTL.test(basics.name),
    floors: [{ kind: 'foot', id: 'foot', name: 'Foot of the tower', short: 'Door', no: 0, says: 'Foot of the tower', items: [] }, ...floors],
  }
}

// ---- colours of the hour, by how far up the tower the visitor stands
const SKY = [[0, '#c9dad6'], [0.3, '#e4dcc4'], [0.55, '#dfa983'], [0.8, '#59697a'], [1, '#16222b']]
const CLOUD = [[0, '#eef0e6'], [0.3, '#f3ead2'], [0.55, '#efcba6'], [0.8, '#728190'], [1, '#1f303b']]
const SEA = [[0, '#6d98a2'], [0.3, '#5b8794'], [0.55, '#4b6b7a'], [0.8, '#2f4a5a'], [1, '#1d3240']]
const FOAM = [[0, '#a5c3c5'], [0.3, '#93b3b7'], [0.55, '#b48d7c'], [0.8, '#55707f'], [1, '#34505f']]

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export function mix(a, b, t) {
  const [x, y] = [parts(a), parts(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
function along(stops, t) {
  const i = Math.max(1, stops.findIndex(([at]) => at >= t))
  const [a, from] = stops[i - 1]
  const [b, to] = stops[i]
  return mix(from, to, (t - a) / (b - a))
}
export const hour = (t) => ({ '--sky': along(SKY, t), '--cloud': along(CLOUD, t), '--sea': along(SEA, t), '--foam': along(FOAM, t) })

// Black or white, whichever reads better on a colour.
export function inkOn(hex) {
  const [r, g, b] = parts(hex).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#16222b' : '#ffffff'
}
export const hex = (value, fallback) => (HEX.test(value || '') ? value : fallback)
