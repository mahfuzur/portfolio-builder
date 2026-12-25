// Turns a résumé into what the movement and its cards show.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// The six places round the movement, in the order they come under the pointer.
export const SITES = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const TITLES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
export const JEWELS = 21 // skills that get a ruby; the rest are on the card
export const FINGERS = 6 // skill groups that get a bridge
export const TEETH = 30 // projects a chronograph wheel holds

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { mat: '#e8e4d6', brass: '#c7a252', steel: '#bfc5ca', plate: '#24262b', ruby: '#b0133a', screw: '#2a4d9e' }

// Only plain Latin letters can be engraved letter by letter on a curve.
export const engravable = (t) => /\p{L}/u.test(t) && !/[^\p{Script=Latin}\p{N}\p{P}\p{S}\p{Zs}]/u.test(t)
const rightToLeft = (t) => {
  const rtl = (t.match(/[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/gu) || []).length
  return rtl > (t.match(/\p{L}/gu) || []).length / 2
}

// "2016-09" -> 2016.67
const asYear = (d) => (d ? Number(d.slice(0, 4)) + (d.length > 4 ? (Number(d.slice(5, 7)) - 1) / 12 : 0) : 0)

// The latest year the résumé itself mentions. Used until the visitor's own clock is read.
export const latestYear = (resume) =>
  Math.max(0, ...[...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [asYear(x.startDate), asYear(x.endDate)]))

const firstSentence = (t) => (t.replace(/\s+/g, ' ').match(/^.*?[.!?。！？](?=\s|$)/u) || [t])[0]

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
  const latest = work[0]

  const contact = [
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const has = { about: true, experience: work.length, projects: projects.length, skills: skills.length, education: education.length, contact: contact.length }
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SITES.includes(k)) : SITES
  const shown = (wanted.length ? SITES.filter((k) => wanted.includes(k)) : SITES).filter((k) => has[k])
  const stops = shown.length ? shown : ['about']

  // twenty-one rubies, dealt round the groups in turn so that every bridge has some
  const groups = skills.map((g) => ({ name: g.name, list: g.keywords.length ? g.keywords : [g.name], bare: !g.keywords.length, set: 0 }))
  let left = JEWELS
  const bridges = groups.slice(0, FINGERS)
  for (let dealt = true; left && dealt; ) {
    dealt = false
    for (const g of bridges)
      if (left && g.set < g.list.length) {
        g.set++
        left--
        dealt = true
      }
  }

  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v]))
  const wind = Number(settings?.wind)

  const role = basics.label || (latest ? [latest.position, latest.name].filter(Boolean).join(', ') : '')
  const one = firstSentence(basics.summary)
  return {
    name: basics.name,
    role,
    where,
    // the one thing said on the largest bridge, if it is short enough to be cut large
    line: [basics.label, latest?.position, one, where].find((t) => t && engravable(t) && t.length <= 48) || '',
    summary: paragraphs(basics.summary),
    notes: [
      ['Why', paragraphs(extras.why)],
      ['How', paragraphs(extras.how)],
      ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
      ['Next', paragraphs(extras.next)],
    ].filter(([, t]) => t.length),
    side: extras.sideProject,
    jobs: work.map((w) => ({
      title: w.name,
      sub: w.position,
      when: period(w.startDate, w.endDate),
      from: asYear(w.startDate),
      to: asYear(w.endDate),
      text: paragraphs(w.summary),
      points: w.highlights,
      url: w.url,
    })),
    projects: projects.map((p) => ({
      title: p.name,
      sub: '',
      when: period(p.startDate, p.endDate),
      text: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
      url: p.url,
    })),
    groups,
    bridges,
    courses: education.map((e) => ({
      title: degree(e) || e.institution,
      sub: degree(e) ? e.institution : '',
      when: period(e.startDate, e.endDate),
      text: [],
      points: [],
      url: e.url,
    })),
    contact,
    serial: [basics.email, basics.url && host(basics.url), basics.profiles[0] && host(basics.profiles[0].url)].find((t) => t && engravable(t)) || '',
    stops,
    rtl: rightToLeft(basics.name) || rightToLeft(basics.summary),
    colors,
    wind: wind >= 30 && wind <= 200 ? wind : 50,
  }
}

// How long each job lasted, in years. One with no dates counts as an average one.
export function jobYears(jobs, now) {
  const known = jobs.map((j) => (j.from ? Math.max(0.5, (j.to || Math.max(now, j.from + 0.5)) - j.from) : 0))
  const dated = known.filter(Boolean)
  const usual = dated.length ? dated.reduce((a, b) => a + b, 0) / dated.length : 1
  return known.map((k) => k || usual)
}

const LENS = 64 // degrees the chosen job gets at least

// Where every sector of the calendar ring lies, in degrees clockwise from the chosen one's middle.
// The oldest job comes first going clockwise. A thin sector is widened while it is the chosen one.
export function sectors(years, chosen) {
  const n = years.length
  const total = years.reduce((a, b) => a + b, 0)
  let wide = years.map((y) => (y / total) * 360)
  const own = wide[chosen]
  if (n > 1 && own < LENS) wide = wide.map((w, i) => (i === chosen ? LENS : (w * (360 - LENS)) / (360 - own)))
  const out = []
  let a = 0
  for (let i = n - 1; i >= 0; i--) {
    out[i] = [a, a + wide[i]]
    a += wide[i]
  }
  const middle = (out[chosen][0] + out[chosen][1]) / 2
  return out.map(([p, q]) => [p - middle, q - middle])
}
