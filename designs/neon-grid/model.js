// Turns a résumé into the modules that stand in the room. A part with nothing in it gets no module.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const JOBS = 5 // slabs in the Experience stack before the rest go behind one "earlier" slab
export const PANES = 6 // the same for Projects

const SECTIONS = ['experience', 'projects', 'skills', 'education', 'contact']

// The first sentence of a text and what follows it. A sentence too long to stand under a name is left whole.
function split(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^(.{12,}?[.!?。！？])\s+(\S[\s\S]*)$/)
  return m ? [m[1], [m[2], ...rest]] : [first, rest]
}

// ---- which jobs and projects mention a skill ----
// A match is a word of the skill found again in the entry's own text. Words that say nothing on their own do not count.
const EMPTY = new Set(
  'and the for with from into over design designs designer development management manager project projects work working works site sites team teams people community planning space spaces general physical digital basic advanced skills skill tools system systems service services business data public hand lead leading using'.split(' ')
)
const stem = (w) => w.replace(/(ings?|ages?|ers?|ed|es|s)$/, '')
const words = (t) => t.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || []

function mentions(skill, entry) {
  const text = entry.toLowerCase()
  const whole = skill.toLowerCase().trim()
  const at = text.indexOf(whole)
  const letter = /[\p{L}\p{N}]/u
  if (at >= 0 && !(letter.test(whole[0]) && letter.test(text[at - 1] || ' ')) && !letter.test(text[at + whole.length] || ' ')) return true
  const has = new Set(words(entry).filter((w) => w.length > 3).map(stem))
  return words(skill).some((w) => w.length > 3 && !EMPTY.has(w) && stem(w).length > 3 && has.has(stem(w)))
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
export const isRtl = (text) => RTL.test(String(text).match(/\p{L}/u)?.[0] || '')

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const [sentence, rest] = split(basics.summary)
  const where = place(basics.location)
  const away = extras.outside || interests.map((i) => i.name).join(', ')
  const side = extras.sideProject
  const about = {
    name: basics.name,
    label: [basics.label, where].filter(Boolean),
    sentence,
    rest,
    notes: [
      extras.why && ['Why', paragraphs(extras.why)],
      extras.how && ['How', paragraphs(extras.how)],
      away && ['Away from work', paragraphs(away)],
      extras.next && ['Next', paragraphs(extras.next)],
    ].filter(Boolean),
    side: side.name || side.description ? side : null,
  }

  const jobs = on('experience')
    ? work.map((w, i) => ({
        id: `job-${i}`,
        title: w.name,
        sub: w.position,
        when: period(w.startDate, w.endDate),
        text: w.summary,
        points: w.highlights,
        tags: [],
        url: w.url,
        all: [w.name, w.position, w.summary, ...w.highlights].join(' · '),
      }))
    : []
  const panes = on('projects')
    ? projects.map((p, i) => ({
        id: `project-${i}`,
        title: p.name,
        sub: '',
        when: period(p.startDate, p.endDate),
        text: p.description,
        points: p.highlights,
        tags: p.keywords,
        url: p.url,
        all: [p.name, p.description, ...p.highlights, ...p.keywords].join(' · '),
      }))
    : []
  const entries = [...jobs, ...panes]
  const groups = on('skills')
    ? skills.map((g, i) => ({
        name: g.keywords.length ? g.name : '',
        tags: (g.keywords.length ? g.keywords : [g.name]).map((name, j) => {
          const hits = entries.filter((e) => mentions(name, e.all))
          return { id: `skill-${i}-${j}`, name, links: hits.map((e) => e.id), found: [...new Set(hits.map((e) => e.title))] }
        }),
      }))
    : []
  const schools = on('education')
    ? education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: degree || e.institution, sub: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
      })
    : []
  const keys = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter((k) => k && (k.href || k.text))
    : []

  return {
    rtl: isRtl(basics.name),
    about,
    jobs,
    panes,
    groups,
    schools,
    keys,
    // reading order, which is also the order of the single file on a phone
    list: ['about', jobs.length && 'experience', panes.length && 'projects', groups.length && 'skills', schools.length && 'education', keys.length && 'contact'].filter(Boolean),
  }
}
