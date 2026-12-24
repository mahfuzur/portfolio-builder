// Turns a résumé into an edition: the sections that have something in them, their colours, and the
// stories of each. Everything a visitor reads comes from the résumé; only the labels are ours.
import { host, paragraphs, period as years, place, plainUrl, year } from '../../lib/format'

const SECTIONS = ['profile', 'work', 'projects', 'skills', 'background']
const COLORS = { ink: '#121212', paper: '#fafafa', sections: ['#0b4ea2', '#d6332a', '#ffc400', '#177a40', '#177a40'], strip: '#ffc400' }
const WORDS = {
  profile: 'Profile',
  work: 'Work',
  projects: 'Projects',
  skills: 'Skills',
  background: 'Background',
  tabs: 'Sections',
  about: 'About',
  why: 'Why',
  how: 'How I work',
  next: 'Next',
  side: 'Side project',
  away: 'Away from work',
  short: 'In short',
  more: 'More',
  count: '{n} more',
  open: 'Read on',
  close: 'Fold up',
  email: 'Email',
  website: 'Website',
  now: 'now',
  based: 'Based in {place}.',
  job: '{position} at {company}.',
  jobSince: '{position} at {company} since {year}.',
  jobThen: '{position} at {company}, {years}.',
  studied: '{subject}, {school}.',
}
const MOST = 7 // stories a page plan holds; the rest go in the "More" list

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const hex = (value, fallback) => (HEX.test(value || '') ? value : fallback)

function luminance(color) {
  const c = color.length === 4 ? [...color.slice(1)].map((x) => x + x) : color.slice(1).match(/../g)
  const [r, g, b] = c.map((x) => {
    const v = parseInt(x, 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)

const count = (text, re) => (text.match(re) || []).length
const isRtl = (text) => count(text, /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) > count(text, /\p{L}/gu) / 2
export const isLatin = (text) => count(text, /\p{Script=Latin}/gu) >= count(text, /\p{L}/gu) / 2

const fill = (pattern, values) => pattern.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '')

// The first sentence makes the headline and the rest the story. A first sentence too long for a headline stays in the story.
function headline(text) {
  const flat = paragraphs(text).join('\n\n')
  const first = flat.match(/^[\s\S]*?[^\s.](?:[.!?…]+["'”’)]*(?=\s)|[。！？])/u)?.[0] || flat.split('\n\n')[0]
  if (first.length > 110) return { title: '', body: paragraphs(flat) }
  return { title: first.trim(), body: paragraphs(flat.slice(first.length).trim()) }
}

function told(key, kicker, text, more = {}) {
  const { title, body } = headline(text)
  return { key, kind: 'story', kicker: title ? kicker : '', title: title || kicker, body, ...more }
}

const link = (url) => (url ? { href: url, text: plainUrl(url) } : null)

export function edition(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const words = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in WORDS && typeof v === 'string' && v.trim()) words[k] = v.trim()

  const period = (start, end) => (start && !end ? years(start, end).replace(/now$/, words.now) : years(start, end))

  const set = settings?.colors || {}
  const ink = hex(set.ink, COLORS.ink)
  const paper = hex(set.paper, COLORS.paper)
  const palette = COLORS.sections.map((c, i) => hex(Array.isArray(set.sections) ? set.sections[i] : '', c))
  const paint = (bg) => ({ bg, fg: contrast(paper, bg) >= 4.5 || contrast(paper, bg) >= contrast(ink, bg) ? paper : ink })

  // Profile
  const asides = [
    extras.why && told('why', words.why, extras.why),
    extras.how && told('how', words.how, extras.how),
    extras.next && told('next', words.next, extras.next),
    extras.sideProject.name && {
      key: 'side',
      kind: 'story',
      kicker: words.side,
      title: extras.sideProject.name,
      body: paragraphs(extras.sideProject.description),
      link: link(extras.sideProject.url),
    },
  ].filter(Boolean)
  // with little else to print, the summary fills two blocks: its first sentence under the name, the rest beside it
  const opening = headline(basics.summary)
  const share = asides.length < 2 && opening.title && opening.body.length > 0
  const name = {
    key: 'name',
    kind: 'name',
    kicker: basics.label || place(basics.location),
    title: basics.name,
    body: share ? [opening.title] : paragraphs(basics.summary),
  }
  const front = [name, ...(share ? [told('about', words.about, opening.body.join('\n\n'))] : []), ...asides]

  const job = work[0]
  const school = education[0]
  const subject = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
  const facts = [
    basics.label && place(basics.location) && fill(words.based, { place: place(basics.location) }),
    job &&
      (job.position
        ? fill(job.endDate ? words.jobThen : job.startDate ? words.jobSince : words.job, {
            position: job.position,
            company: job.name,
            year: year(job.startDate),
            years: period(job.startDate, job.endDate),
          })
        : `${job.name}.`),
    school && (subject(school) ? fill(words.studied, { subject: subject(school), school: school.institution }) : `${school.institution}.`),
    interests.length > 0 && `${interests.map((i) => i.name).join(', ')}.`,
  ].filter(Boolean)

  // the other sections
  const jobs = work.map((w, i) => ({
    key: `work${i}`,
    kind: 'story',
    kicker: period(w.startDate, w.endDate),
    title: w.name,
    deck: w.position,
    body: paragraphs(w.summary),
    points: w.highlights,
    link: link(w.url),
  }))
  const pieces = projects.map((p, i) => ({
    key: `project${i}`,
    kind: 'story',
    kicker: period(p.startDate, p.endDate) || p.keywords[0] || '',
    title: p.name,
    body: paragraphs(p.description),
    points: p.highlights,
    tags: p.keywords,
    link: link(p.url),
  }))
  const families = skills.map((k, i) => ({
    key: `skill${i}`,
    kind: 'words',
    kicker: k.keywords.length ? k.name : '',
    title: k.name,
    list: k.keywords.length ? k.keywords : [k.name],
  }))
  const away = extras.outside
    ? told('away', words.away, extras.outside)
    : interests.length > 0 && { key: 'away', kind: 'words', kicker: words.away, title: words.away, list: interests.map((i) => i.name) }
  const past = [
    ...education.map((e, i) => ({
      key: `school${i}`,
      kind: 'story',
      kicker: period(e.startDate, e.endDate),
      title: subject(e) || e.institution,
      deck: subject(e) ? e.institution : '',
      body: [],
      link: link(e.url),
    })),
    away,
  ].filter(Boolean)

  const links = [
    basics.email && { label: words.email, text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: words.website, text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const all = { profile: front, work: jobs, projects: pieces, skills: families, background: past }
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => SECTIONS.includes(k)) : SECTIONS
  const kept = (wanted.length ? wanted : SECTIONS).filter((k) => all[k].length > 0)
  const shown = kept.length ? kept : ['profile']

  const sections = shown.map((key, i) => {
    const color = palette[i % palette.length]
    // the second colour of a page is that of the next section, as if its front showed underneath
    const next = [1, 2, 3, 4].map((n) => palette[(i + n) % shown.length % palette.length]).find((c) => c !== color)
    const accent = next || palette.find((c) => c !== color) || ink
    const stories = all[key].slice(0, MOST)
    const equal = key === 'projects' && all[key].length > 1
    stories.forEach((story, n) => {
      story.lead = n === 0 && !equal
      story.equal = equal
      // equal blocks take the colour in turn, so that no two of one colour touch
      const inked = equal && (stories.length === 3 ? n === 0 : stories.length === 4 ? n % 3 === 0 : n % 2 === 0)
      story.tone = story.lead || inked ? 'lead' : (key === 'skills' || key === 'background') && n === 1 ? 'accent' : 'white'
    })
    const more = all[key].slice(MOST)
    return {
      key,
      label: words[key],
      paint: paint(color),
      accent: paint(accent),
      stories,
      more,
      facts: key === 'profile' ? facts : [],
      initial: [...(stories[0].title || basics.name)][0],
      plan: {
        section: key,
        stories: stories.map((x) => x.key),
        equal,
        strip: key === 'profile' ? facts.length : 0,
        more: more.length > 0,
        index: links.length > 0,
        wide: Object.fromEntries(stories.map((x) => [x.key, needsRoom(x, equal ? all[key].length : 0)])),
      },
    }
  })

  const sample = `${basics.name} ${basics.label} ${basics.summary}`
  const direction = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : isRtl(sample) ? 'rtl' : 'ltr'
  return { basics, words, sections, links, direction, ink, paper, strip: paint(hex(set.strip, COLORS.strip)) }
}

// On a phone: does this story need both columns?
function needsRoom(story, equal) {
  if (equal) return equal <= 3
  if (story.kind === 'words') return story.list.length > 4 || story.list.some((w) => w.split(/\s+/).some((x) => x.length > 11))
  const longest = Math.max(...story.title.split(/[\s-]+/).map((w) => w.length))
  return story.title.length > 26 || longest > 11 || story.body.join(' ').length > 170
}
