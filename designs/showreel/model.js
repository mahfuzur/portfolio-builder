// Turns a résumé into a reel: an ordered list of scenes, each with its ground, its wipe and its words.
import { host, paragraphs, period, place, plainUrl, slugify } from '../../lib/format'
import { fitRows, fitTitle } from './fit'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const COLORS = { black: '#050505', white: '#f5f5f0', blue: '#1f4fff', pink: '#ff2e7e', yellow: '#ffd400', green: '#00c27a' }
const PROJECT_GROUNDS = ['pink', 'yellow', 'green']
const MOST = 8

const NAME_BOX = { w: [0.555, 0.52, 4, 1.7], s: [0.95, 0.31, 4, 1.9], t: [0.94, 0.42, 4, 2.2] }
const TITLE_BOX = { w: [0.965, 0.55, 3, 1.55], s: [0.95, 0.5, 3, 1.9], t: [0.94, 0.62, 3, 2.3] }
const END_BOX = { w: [0.965, 0.5, 2, 1.55], s: [0.95, 0.42, 2, 2], t: [0.94, 0.4, 2, 2.2] }
const ROW_BOX = { w: [0.95, 0.86, 0.04, 0.075], s: [0.93, 0.9, 0.075, 0.1], t: [0.9, 0.93, 0.105, 0.12] }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
const mix = (a, b, n) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * n).toString(16).padStart(2, '0')).join('')}`

function palette(given) {
  const c = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (/^#[0-9a-f]{6}$/i.test(given?.[k] || '')) c[k] = given[k]
  return c
}

// Type is white where white can be read, and the graphic then only goes darker than the ground.
// Elsewhere type is black and the graphic only goes lighter. So words are safe over any part of a graphic.
function ground(name, c) {
  const g = c[name]
  if (name === 'black') return { '--g': c.black, '--ink': c.white, '--a': c.white, '--b': mix(c.black, c.white, 0.2) }
  if (name === 'white') return { '--g': c.white, '--ink': c.black, '--a': c.black, '--b': mix(c.white, c.black, 0.12) }
  const white = contrast(c.white, g) >= 3
  return white
    ? { '--g': g, '--ink': c.white, '--a': c.black, '--b': mix(g, c.black, 0.24) }
    : { '--g': g, '--ink': c.black, '--a': c.white, '--b': mix(g, c.white, 0.42) }
}

const cut = (text, n) => (text.length <= n ? text : `${text.slice(0, n).replace(/\s+\S*$/, '').slice(0, n)}…`)
const sentences = (text) => text.replace(/\s+/g, ' ').match(/.+?(?:[.!?…]+["'”’)]*(?=\s|$)|[。！？]|$)/gu)?.map((x) => x.trim()).filter(Boolean) || []
const hash = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261)
const isRtl = (text) => (text.match(/[\u0590-\u08ff\ufb1d-\ufefc]/g) || []).length > text.length / 3

function mediaFor(title, media) {
  const src = media && typeof media === 'object' && Object.hasOwn(media, title) ? media[title] : ''
  if (typeof src !== 'string' || !/^(https?:\/\/|\/(?!\/))/i.test(src)) return null
  return { src, video: /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src) }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const c = palette(settings?.colors)
  const asked = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => PARTS.includes(k)) : PARTS
  const n = Number(settings?.showcases)
  const most = Number.isInteger(n) && n >= 1 && n <= MOST ? n : MOST

  // ---- which jobs and projects get a showcase, and which run in the closing credits
  const jobs = asked.includes('experience') ? work : []
  const side = extras.sideProject.name ? [{ ...extras.sideProject, highlights: [], keywords: [], startDate: '', endDate: '', side: true }] : []
  const made = asked.includes('projects') ? [...projects, ...side] : []
  let nj = jobs.length
  let np = made.length
  if (nj + np > most) {
    nj = Math.min(nj, Math.max(Math.ceil(most / 2), most - np))
    np = Math.min(np, most - nj)
  }

  const used = new Set()
  const idFor = (text) => {
    const base = slugify(text) || 'scene'
    let id = base
    for (let i = 2; used.has(id); i++) id = `${base}-${i}`
    used.add(id)
    return `reel-${id}`
  }
  const first = hash(basics.name) % 8 // each showcase takes the next graphic, so no two in a reel are alike
  let shown = 0
  const showcase = (o) => ({
    type: 'show',
    ...o,
    id: idFor(o.title),
    title: fitTitle(o.title, TITLE_BOX),
    name: o.title,
    art: { kind: (first + shown * 3) % 8, seed: hash(`${o.title}/${shown++}`) },
    media: mediaFor(o.title, settings?.media),
    style: ground(o.ground, c),
    lighter: ground(o.ground, c)['--a'] === c.white,
  })

  const scenes = {
    experience: jobs.slice(0, nj).map((w, i) => {
      const title = w.position || w.name
      const lead = w.highlights[0] || w.summary
      return showcase({
        part: 'Work',
        kind: 'Job',
        count: [i + 1, nj],
        title,
        ground: 'blue',
        wipe: i ? 'bar' : 'iris',
        when: period(w.startDate, w.endDate),
        who: w.position ? w.name : '',
        line: lead,
        more: (w.summary && w.highlights.length) || w.highlights.length > 1 || w.url || lead.length > 110 ? { text: paragraphs(w.summary), list: w.highlights, tags: [], url: w.url } : null,
      })
    }),
    projects: made.slice(0, np).map((p, i) => {
      const lead = p.highlights[0] || p.description
      return showcase({
        part: 'Projects',
        kind: 'Project',
        count: [i + 1, np],
        title: p.name,
        ground: PROJECT_GROUNDS[i % 3],
        wipe: i ? 'clock' : 'iris',
        when: period(p.startDate, p.endDate),
        who: p.side ? 'Side project' : p.keywords.slice(0, 4).join(', '),
        line: lead,
        more: (p.description && p.highlights.length) || p.highlights.length > 1 || p.url || lead.length > 110 ? { text: paragraphs(p.description), list: p.highlights, tags: p.keywords, url: p.url } : null,
      })
    }),
  }

  // ---- about: three large lines, one sentence each, and the whole text behind "read more"
  const said = sentences(basics.summary)
  const slateLine = said[0] || ''
  const rest = said.slice(1)
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const voices = [
    ['Why', extras.why],
    ['How', extras.how],
    ['Next', extras.next],
    ...rest.map((t) => ['', t]),
    ['Outside work', outside],
  ].filter(([, t]) => t)
  const rows = voices.slice(0, 3).map(([label, t]) => [label, cut(sentences(t)[0] || t, 110)])
  scenes.about =
    rows.length || slateLine.length > 170
      ? [
          {
            type: 'about',
            part: 'About',
            id: idFor('about'),
            name: 'About',
            wipe: 'iris',
            ground: 'white',
            style: ground('white', c),
            rows,
            size: fitRows(rows.map((r) => r[1]), ROW_BOX),
            more: {
              voices: [
                ['', paragraphs(basics.summary)],
                ['Why', paragraphs(extras.why)],
                ['How', paragraphs(extras.how)],
                ['Next', paragraphs(extras.next)],
                ['Outside work', outside ? paragraphs(outside) : []],
                ['Interests', extras.outside && interests.length ? [interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(', ')] : []],
              ].filter(([, t]) => t.length),
            },
          },
        ]
      : []

  // ---- the closing credits: skills, then every job and project that got no showcase
  const alsoWorked = jobs.slice(nj).map((w) => [w.position || w.name, w.position ? w.name : '', period(w.startDate, w.endDate), w.url])
  const alsoMade = made.slice(np).map((p) => [p.name, p.description, period(p.startDate, p.endDate), p.url])
  const groups = asked.includes('skills') ? skills : []
  const roll = groups.length || alsoWorked.length || alsoMade.length ? [{ type: 'roll', part: 'Credits', id: idFor('credits'), name: groups.length ? 'Skills' : 'Closing credits', wipe: 'iris', ground: 'black', style: ground('black', c), groups, alsoWorked, alsoMade }] : []
  scenes.skills = roll

  scenes.education = education.length
    ? [
        {
          type: 'school',
          part: 'School',
          id: idFor('education'),
          name: 'Education',
          wipe: 'iris',
          ground: 'black',
          style: ground('black', c),
          schools: education.slice(0, 4).map((e) => ({ name: e.institution, what: [e.studyType, e.area].filter(Boolean).join(' in '), when: period(e.startDate, e.endDate), url: e.url })),
          others: education.slice(4).map((e) => [e.institution, [e.studyType, e.area].filter(Boolean).join(' in '), period(e.startDate, e.endDate)]),
        },
      ]
    : []

  const links = [
    basics.email && { label: 'Email', text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
  ].filter(Boolean)
  const endLinks = asked.includes('contact') ? links : []
  const call = !endLinks.length ? 'The end' : basics.email ? 'Write to me' : 'Find me here'
  const endGround = PROJECT_GROUNDS[np % 3]
  const end = {
    type: 'end',
    part: 'End',
    id: idFor('end'),
    name: call,
    title: fitTitle(call, END_BOX),
    wipe: 'iris',
    ground: endGround,
    style: ground(endGround, c),
    lighter: ground(endGround, c)['--a'] === c.white,
    art: { kind: (first + shown * 3) % 8, seed: hash(basics.name) },
    links: endLinks,
  }

  // ---- in the person's order; the credits still run if skills are switched off but something is left over
  const order = asked.includes('skills') || !roll.length ? asked : [...asked.filter((k) => k !== 'contact'), 'skills', ...asked.filter((k) => k === 'contact')]
  const body = order.filter((k) => k !== 'contact').flatMap((k) => scenes[k])
  const strips = body.filter((x) => x.type === 'show')
  const fields = [
    ['Role', basics.label],
    ['Place', place(basics.location)],
    ['Reel', strips.length ? `${strips.length} showcase${strips.length > 1 ? 's' : ''}` : ''],
  ].filter(([, v]) => v)
  const slate = {
    type: 'slate',
    cue: 'Scroll to run the reel',
    part: 'Slate',
    id: idFor('slate'),
    name: basics.name,
    title: fitTitle(basics.name, strips.length ? NAME_BOX : { ...NAME_BOX, w: TITLE_BOX.w }),
    ground: 'black',
    style: ground('black', c),
    line: cut(slateLine, 170),
    fields,
    strips,
  }

  const all = [slate, ...body, end]
  // chapters for the line in the lower bar: neighbouring scenes of one part belong together
  const chapters = []
  all.forEach((x, i) => {
    const last = chapters[chapters.length - 1]
    if (last?.part === x.part) last.scenes.push(i)
    else chapters.push({ part: x.part, scenes: [i] })
  })
  const root = { '--black': c.black, '--white': c.white, '--field': strips[0] ? c[strips[0].ground] : c[endGround] }
  return { name: basics.name, scenes: all, chapters, rtl: isRtl(basics.name), root, black: c.black, colors: all.map((x) => (x.ground === 'black' ? c.white : c[x.ground])) }
}
