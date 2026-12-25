// Turns a résumé into a walk: stages in order, signposts to pass, parcels to jump for and badges to pick up.
import { host, paragraphs, period, place, plainUrl, slugify } from '../../lib/format'

const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'extras', 'contact']
const COLORS = { coat: '#e8553d', sky: '#bfe3f2', hills: '#8fb7c9', grass: '#5c8a4e', earth: '#7a5a3c', ink: '#23303a' }
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

const PER_JOB = 4 // signposts in one street; anything more is read from the last
const MANY = 10 // more jobs than this and the oldest share one stage
const KEEP = 8 // streets that stay when they do
const PER_STAGE = 8 // signposts on the early roads or at the school

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
function direction(...texts) {
  const first = [...texts.join(' ')].find((c) => LETTER.test(c))
  return first && RTL.test(first) ? 'rtl' : 'ltr'
}

function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^.*?[.!?。！？؟](?=\s|$|[^\x00-\x7f])/su)
  return m ? m[0] : p
}

// A banner has room for one sentence, not a page
export function clip(text, most) {
  if (text.length <= most) return text
  const cut = text.slice(0, most)
  const at = cut.lastIndexOf(' ')
  return (at > most * 0.5 ? cut.slice(0, at) : cut).replace(/[\s,.;:]+$/, '') + '…'
}

const full = (hex) => (hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex)
const join = (...parts) => parts.filter(Boolean).join(' · ')

// Splits a list into at most `most` runs of nearly equal length
function runs(list, most) {
  const n = Math.min(most, list.length)
  return Array.from({ length: n }, (_, i) => list.slice(Math.floor((i * list.length) / n), Math.floor(((i + 1) * list.length) / n)))
}

// Does a stage's own text name this skill? Every word of it has to be there, give or take an ending.
const words = (t) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}+#]+/u).filter(Boolean)
const same = (a, b) => a === b || (Math.min(a.length, b.length) > 4 && (a.startsWith(b.slice(0, -2)) || b.startsWith(a.slice(0, -2))))
function names(text, skill) {
  const there = words(text)
  const asked = words(skill).filter((w) => !['and', 'of', 'the', 'with', 'for'].includes(w))
  return asked.length > 0 && asked.every((w) => there.some((t) => same(t, w)))
}

export function readSettings(settings) {
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const colors = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) colors[k] = full(settings.colors[k])
  const pace = Number(settings?.pace)
  return { sections: new Set(wanted), day: settings?.day !== false, pace: pace >= 0.5 && pace <= 2 ? pace : 1, colors }
}

export function buildWalk(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = (k) => settings.sections.has(k)
  const where = place(basics.location)
  const stages = []
  const stops = [] // what the caption can show, in walking order
  const add = (kind, title, part, sub = '') => stages.push({ kind, title, part, sub, text: '' }) - 1
  const stop = (stage, kind, plank, entries) => {
    stops.push({ stage, kind, plank, entries })
    stages[stage].text += ' ' + entries.map((e) => [e.title, e.meta, ...(e.paras || []), ...(e.points || []), ...(e.tags || [])].join(' ')).join(' ')
  }

  // the home meadow is always there: the arch stands in it
  const home = add('home', 'Home meadow', 'About')
  stop(home, 'start', '', [{ title: basics.label || 'Come for a walk', meta: where }])
  if (show('about')) {
    const said = paragraphs(basics.summary)
    if (said.length) stages[home].whole = [{ title: '', paras: said }]
    runs(said, PER_JOB).forEach((paras, i) => stop(home, 'sign', i ? paras[0] : 'About', [{ title: 'About', meta: '', paras }]))
  }

  if (show('education') && education.length) {
    const at = add('school', education.length > 1 ? 'The school on the hill' : education[0].institution, 'Education')
    const courses = [...education].reverse().map((e) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      return {
        title: degree || e.institution,
        meta: join(degree && e.institution, period(e.startDate, e.endDate)),
        links: e.url ? [[plainUrl(e.url), e.url]] : [],
      }
    })
    runs(courses, PER_STAGE).forEach((list) => stop(at, 'sign', list[0].title, list))
  }

  if (show('experience') && work.length) {
    const jobs = [...work].reverse()
    const early = jobs.length > MANY ? jobs.splice(0, jobs.length - KEEP) : []
    const entry = (j) => ({
      title: j.name,
      meta: join(j.position, period(j.startDate, j.endDate)),
      paras: paragraphs(j.summary),
      points: j.highlights,
      links: j.url ? [[plainUrl(j.url), j.url]] : [],
    })
    if (early.length) {
      const at = add('lane', 'Early roads', 'Experience', period(early[0].startDate, early[early.length - 1].endDate))
      runs(early.map(entry), PER_STAGE).forEach((list) => stop(at, 'sign', list[0].title, list))
    }
    for (const j of jobs) {
      const at = add('street', j.name, 'Experience', period(j.startDate, j.endDate))
      stages[at].narrow = early.length > 0
      const e = entry(j)
      stages[at].whole = [e] // the page to read tells a job in one piece
      const things = [...e.points]
      // a job without a summary says its first thing at the first post
      const paras = e.paras.length || !things.length ? e.paras : [things.shift()]
      stop(at, 'sign', j.name, [{ ...e, paras, points: [] }])
      things.slice(0, PER_JOB - 1).forEach((t, i) => {
        const rest = i === PER_JOB - 2 ? things.slice(PER_JOB - 1) : []
        stop(at, 'sign', t, [{ title: j.name, meta: j.position, paras: [t], points: rest }])
      })
    }
  }

  if (show('projects') && projects.length) {
    const at = add('yard', 'Workshop yard', 'Projects')
    for (const p of projects)
      stop(at, 'crate', p.name, [
        {
          title: p.name,
          meta: period(p.startDate, p.endDate),
          paras: paragraphs(p.description),
          points: p.highlights,
          tags: p.keywords,
          links: p.url ? [[plainUrl(p.url), p.url]] : [],
        },
      ])
  }

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ].filter(Boolean)
  if (show('contact') && links.length) {
    const at = add('post', 'Post box', 'Contact')
    stop(at, 'post', '', [{ title: 'Get in touch', meta: where, contact: links }])
  }

  // Parcels: each goes to the stage it suits, or to the nearest one there is
  const parcels = []
  if (show('extras')) {
    const find = (...kinds) => {
      for (const k of kinds) {
        const i = stages.findLastIndex((s) => s.kind === k)
        if (i >= 0) return i
      }
      return home
    }
    const parcel = (id, title, stage, entry) => parcels.push({ id, stage, entries: [{ title, ...entry }] })
    if (extras.why) parcel('why', 'Why I do this', home, { paras: paragraphs(extras.why) })
    const others = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
    if (extras.outside || others.length) parcel('outside', 'Outside work', find('school', 'street'), { paras: paragraphs(extras.outside), tags: others })
    if (extras.how) parcel('how', 'How I work', find('street', 'lane'), { paras: paragraphs(extras.how) })
    const side = extras.sideProject
    if (side.name) parcel('side', side.name, find('yard', 'street'), { meta: 'Side project', paras: paragraphs(side.description), links: side.url ? [[plainUrl(side.url), side.url]] : [] })
    if (extras.next) parcel('next', 'What I want next', find('post', 'yard', 'street'), { paras: paragraphs(extras.next) })
    parcels.sort((a, b) => a.stage - b.stage)
  }

  // Badges: at the first stage whose text names the skill. The others are dealt out along the walk.
  const badges = []
  if (show('skills')) {
    skills.forEach((group, g) => (group.keywords.length ? group.keywords : [group.name]).forEach((name) => badges.push({ name, group: group.name, shape: g })))
    const open = stages.map((s, i) => i).filter((i) => stages[i].kind !== 'post')
    const count = new Map(open.map((i) => [i, 0]))
    for (const b of badges) {
      const at = open.find((i) => i !== home && names(stages[i].text, b.name))
      b.named = at !== undefined
      if (b.named) {
        b.stage = at
        count.set(at, count.get(at) + 1)
      }
    }
    for (const b of badges) {
      if (b.named) continue
      b.stage = open.reduce((best, i) => (count.get(i) < count.get(best) ? i : best), open[0])
      count.set(b.stage, count.get(b.stage) + 1)
    }
    badges.sort((a, b) => a.stage - b.stage)
    badges.forEach((b, i) => (b.id = i))
  }

  const seen = new Set(['page'])
  stages.forEach((st, i) => {
    let id = slugify(st.title) || `stage-${i + 1}`
    while (seen.has(id)) id += `-${i + 1}`
    seen.add(id)
    st.id = id
    st.t = settings.day && stages.length > 1 ? i / (stages.length - 1) : 0
  })

  return {
    dir: direction(basics.name, basics.label, basics.summary),
    name: basics.name,
    label: basics.label,
    where,
    banner: clip(firstSentence(basics.summary) || (basics.label ? basics.label : ''), 120),
    stages,
    stops,
    parcels,
    badges,
    hasNarrow: stages.some((x) => x.narrow),
  }
}
