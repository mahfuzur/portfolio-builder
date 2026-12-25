// Turns a résumé into shelves of cards. A part with nothing in it makes no shelf.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { look, PAIRS, SHAPES } from './posters'

export const SECTIONS = {
  start: ['Start here', 'About'],
  seasons: ['Seasons', 'Work, newest first'],
  specials: ['Specials', 'Projects'],
  genres: ['Genres', 'Skills'],
  pilot: ['Pilot', 'Education'],
  credits: ['Credits', 'Contact'],
}
export const CAP = 8 // episodes shown before the rest is folded

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LTR = /[A-Za-z\u00c0-\u024f\u0370-\u052f\u0900-\u1fff\u3040-\u9fff\uac00-\ud7af]/g
const count = (text, re) => (text.match(re) || []).length

export function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  return (p.match(/^.*?(?:[.!?؟۔](?=\s|$)|[。！？])/s) || [p])[0].replace(/\s+/g, ' ')
}

// "Waterfronts" and "Waterfront" are one tag; so are "Drainage" and "Grading and drainage"
const words = (text) =>
  (String(text).toLowerCase().match(/[\p{L}\p{N}+#.]+/gu) || []).map((w) => w.replace(/\.+$/, '')).map((w) => (w.length > 4 ? w.replace(/s$/, '') : w))
const holds = (all, some) => some.length > 0 && some.every((w) => all.includes(w))
const phrase = (all, some) => some.length > 0 && ` ${all.join(' ')} `.includes(` ${some.join(' ')} `)

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject
  const all = [basics.name, basics.label, basics.summary].join(' ')
  const rtl = count(all, RTL) > count(all, LTR)
  // in a right-to-left page a span of years, and each fact in a line of them, keeps its own direction
  const years = (text) => (rtl && text ? `\u2066${text}\u2069` : text)
  const line = (facts) => facts.filter(Boolean).map((t) => (rtl ? `\u2068${t}\u2069` : t)).join(', ')

  // ---- Start here
  const about = [
    ['The short version', basics.summary, []],
    ['Why this work', extras.why, []],
    ['How I work', extras.how, []],
    ['Away from work', extras.outside, interests.map((i) => i.name)],
    ['What comes next', extras.next, []],
  ]
    .filter(([, text, tags]) => text || tags.length)
    .map(([title, text, tags]) => {
      const first = firstSentence(text) || tags.join(', ')
      return {
        title,
        caption: { text: first },
        feature: { kicker: title, head: first, spoken: true },
        panel: { title, paras: paragraphs(text), tags },
      }
    })

  // ---- Seasons: the first job is season 1
  const seasons = work.map((w, i) => {
    const no = `Season ${work.length - i}`
    const when = years(period(w.startDate, w.endDate))
    return {
      title: w.name,
      tag: no,
      caption: { strong: w.position, text: when },
      feature: { kicker: no, head: w.name, line: line([w.position, when]) },
      panel: { title: w.name, facts: line([no, w.position, when]), paras: paragraphs(w.summary), url: w.url },
      episodes: w.highlights,
      season: no,
      words: words([w.name, w.position, w.summary, ...w.highlights].join(' ')),
      keys: [],
    }
  })

  // ---- Specials: projects, then the side project
  const specials = projects.map((p) => {
    const when = years(p.endDate ? period(p.startDate, p.endDate) : year(p.startDate))
    return {
      title: p.name,
      tag: when,
      caption: { text: p.description },
      feature: { kicker: line(['Special', when]), head: p.name, line: firstSentence(p.description) },
      panel: { title: p.name, facts: when, paras: paragraphs(p.description), outcomes: p.highlights, tags: p.keywords, url: p.url },
      words: words([p.name, p.description, ...p.highlights, ...p.keywords].join(' ')),
      keys: p.keywords.map(words),
    }
  })
  if (side.name)
    specials.push({
      title: side.name,
      tag: 'Side project',
      caption: { text: side.description },
      feature: { kicker: 'Side project', head: side.name, line: firstSentence(side.description) },
      panel: { title: side.name, facts: 'Side project', paras: paragraphs(side.description), url: side.url },
      words: words([side.name, side.description].join(' ')),
      keys: [],
    })

  // ---- Genres: skill groups
  const genres = skills.map((k) => ({
    title: k.name,
    list: k.keywords,
    feature: { kicker: 'Genre', head: k.name, line: k.keywords.join(', ') },
    panel: { title: k.name, tags: k.keywords },
    wants: (k.keywords.length ? k.keywords : [k.name]).map(words),
  }))

  // ---- Pilot: where it began
  const pilot = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    const when = years(e.endDate ? period(e.startDate, e.endDate) : year(e.startDate))
    const school = degree ? e.institution : ''
    return {
      title: degree || e.institution,
      tag: when,
      caption: { text: school },
      feature: { kicker: line(['Pilot', when]), head: degree || e.institution, line: school },
      panel: { title: degree || e.institution, facts: line([school, when]), url: e.url },
    }
  })

  // ---- Credits: every card is a link
  const credits = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ]
    .filter(Boolean)
    .map(([label, title, href]) => ({ label, title, href }))

  const cards = { start: about, seasons, specials, genres, pilot, credits }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(SECTIONS)
  const ids = [...new Set(wanted)].filter((id) => Object.hasOwn(SECTIONS, id) && cards[id].length)

  // looks are dealt along the page, so that no two neighbours match
  const dealt = []
  const shelves = ids.map((id) => ({
    id,
    name: SECTIONS[id][0],
    plain: id === 'seasons' && work.length === 1 ? 'Work' : SECTIONS[id][1],
    cards: cards[id].map((c) => {
      if (id === 'genres' || id === 'credits') return c
      const l = look(c.title, dealt)
      dealt.push(l)
      return { ...c, look: l }
    }),
  }))

  // which titles on the shelves mention a genre
  const titles = shelves.flatMap((sh, s) => (sh.id === 'seasons' || sh.id === 'specials' ? sh.cards.map((c, i) => ({ c, s, i })) : []))
  for (const sh of shelves)
    if (sh.id === 'genres')
      sh.cards = sh.cards.map((g) => ({
        ...g,
        titles: titles
          .filter(({ c }) => g.wants.some((w) => phrase(c.words, w) || c.keys.some((k) => holds(w, k) || holds(k, w))))
          .map(({ c, s, i }) => ({ s, i, title: c.title, look: c.look, tag: c.tag })),
      }))

  // a card with nothing but its title changes the screen and drops no panel
  for (const sh of shelves)
    sh.cards = sh.cards.map((c) => {
      const p = c.panel
      return { ...c, bare: Boolean(p) && !(p.facts || p.url || [p.paras, p.tags, p.outcomes, c.episodes, c.titles].some((x) => x?.length)) }
    })

  // ---- the banner
  const latest = work[0]
  const lead = {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    line:
      firstSentence(basics.summary || extras.why || extras.how) ||
      (basics.label || !latest ? '' : line([latest.position, latest.name])),
    look: {
      ...look(basics.name),
      ...(Object.hasOwn(PAIRS, settings?.banner?.color) && { color: settings.banner.color }),
      ...(SHAPES.includes(settings?.banner?.shape) && { shape: settings.banner.shape }),
      turn: 0,
    },
  }

  // the opening cuts through three posters: titles first, and frames of one title when there are too few
  const pool = [...specials.slice(0, 2), ...seasons.slice(0, 1), ...specials.slice(2), ...seasons.slice(1)]
    .map((c) => shelves.flatMap((x) => x.cards).find((d) => d.look && d.panel === c.panel))
    .filter(Boolean)
  const reel = pool.length ? [0, 1, 2].map((n) => ({ title: pool[n % pool.length].title, look: pool[n % pool.length].look, frame: pool.length > n ? 0 : n })) : []

  return { lead, shelves, reel, rtl }
}
