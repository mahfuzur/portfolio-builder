// Turns a résumé into menus, rows and help texts. No drawing here.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const MENUS = ['main', 'career', 'works', 'abilities', 'training']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// "2021-03" -> "March 2021"
const when = (date) => {
  const [y, m] = String(date || '').split('-')
  return m && MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : y || ''
}
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const at = (w) => [w.position, w.name].filter(Boolean).join(' at ')
const list = (parts) => parts.flat().filter(Boolean)
const sentence = (text) => (text ? `${text}.` : '')

// The first sentence of a text, for the self-test.
export function firstSentence(text) {
  const t = paragraphs(text)[0] || ''
  const hit = t.match(/^[\s\S]*?(?:[.!?؟](?=\s|$)|[。！？])/u)
  return (hit ? hit[0] : t).trim()
}

const points = (items) =>
  items.map((text, i) => ({ label: items.length > 1 ? `Highlight ${i + 1}` : 'Highlight', value: text, prose: true, help: [text] }))
const site = (url, what) => (url ? [{ label: 'Website', value: plainUrl(url), href: url, verb: 'Visit', help: [`Opens the website of ${what}.`] }] : [])

function mainRows({ basics, work, extras, interests }) {
  const now = work.find((w) => !w.endDate && w.position)
  const where = place(basics.location)
  const side = extras.sideProject
  const hobbies = interests.map((i) => i.name).join(', ')
  return list([
    { label: 'Name', value: basics.name, help: basics.label || basics.summary ? list([basics.label, paragraphs(basics.summary)]) : ['Every setting on this screen belongs to this name.'] },
    !now && basics.label && { label: 'Title', value: basics.label, help: [work.length ? 'The short version. The Career menu has the long one.' : 'The work, in one line.'] },
    now && {
      label: 'Current role',
      value: now.position,
      help: list([sentence(now.startDate ? `At ${now.name} since ${when(now.startDate)}` : `At ${now.name}`), paragraphs(now.summary)]),
    },
    where && { label: 'Location', value: where, help: ['The place all of this is set up from.'] },
    extras.why && { label: 'Purpose', value: extras.why, prose: true, help: paragraphs(extras.why) },
    extras.how && { label: 'Working method', value: extras.how, prose: true, help: paragraphs(extras.how) },
    (extras.outside || hobbies) && {
      label: 'Off hours',
      value: hobbies || extras.outside,
      prose: !hobbies,
      help: paragraphs(extras.outside),
    },
    extras.next && { label: 'Next target', value: extras.next, prose: true, help: paragraphs(extras.next) },
    side.name && {
      label: 'Side project',
      value: side.name,
      help: list([paragraphs(side.description), side.url && plainUrl(side.url)]),
      href: side.url,
      verb: 'Visit',
    },
  ])
}

function careerRows({ work }) {
  return work.map((w, i) => {
    const span = period(w.startDate, w.endDate)
    const before = work[i + 1]
    const after = work[i - 1]
    const facts = list([
      { label: 'Employer', value: w.name, help: w.summary ? paragraphs(w.summary) : [sentence([w.position, span].filter(Boolean).join(', '))].filter(Boolean) },
      w.position && { label: 'Position', value: w.position, help: list([sentence([w.name, span].filter(Boolean).join(', '))]) },
      w.startDate && { label: 'Started', value: when(w.startDate), help: [before ? `Before this: ${at(before)}.` : 'The first job on this list.'] },
      w.endDate
        ? { label: 'Ended', value: when(w.endDate), help: [after ? `After this: ${at(after)}.` : 'The latest job on this list.'] }
        : w.startDate && { label: 'Ended', value: 'Not yet', help: ['A current job.'] },
      points(w.highlights),
      site(w.url, w.name),
    ])
    const more = w.highlights.length > 0 || w.startDate || w.endDate || w.url
    return {
      label: w.position || w.name,
      sub: w.position ? w.name : '',
      value: span,
      help: list([sentence([w.position && w.name, span].filter(Boolean).join(', ')), paragraphs(w.summary)]),
      screen: more ? { title: w.name, rows: facts } : null,
    }
  })
}

function workRows({ projects }) {
  return projects.map((p) => {
    const span = period(p.startDate, p.endDate)
    const status = p.endDate ? 'Finished' : p.startDate ? 'In progress' : ''
    const facts = list([
      p.description && { label: 'About', value: p.description, prose: true, help: paragraphs(p.description) },
      status && { label: 'Status', value: status, help: [p.endDate ? `Finished in ${when(p.endDate)}.` : 'Still going.'] },
      p.startDate && { label: 'Started', value: when(p.startDate), help: list([span !== year(p.startDate) && sentence(`Dates: ${span}`)]) },
      p.keywords.length > 0 && { label: 'Filed under', value: p.keywords.join(', '), help: [`The kind of work ${p.name} is.`] },
      points(p.highlights),
      site(p.url, p.name),
    ])
    const more = status || p.keywords.length || p.highlights.length || p.url
    return {
      label: p.name,
      sub: p.keywords.join(', ') || span,
      value: status,
      help: list([paragraphs(p.description), span && sentence(span)]),
      screen: more ? { title: p.name, rows: facts } : null,
    }
  })
}

// Where a skill is mentioned elsewhere in the résumé, so its help box can say so.
function mentions(word, { work, projects }) {
  const w = word.toLowerCase()
  if (w.length < 3) return []
  const safe = w.replace(/s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}s?($|[^\\p{L}\\p{N}])`, 'u')
  const says = (...texts) => re.test(texts.flat().join(' \n ').toLowerCase())
  return [
    ...projects.filter((p) => says(p.name, p.description, p.keywords, p.highlights)).map((p) => p.name),
    ...work.filter((j) => says(j.position, j.summary, j.highlights)).map((j) => j.name),
  ]
}

function abilityRows(resume) {
  return resume.skills.map((k) => ({
    label: k.name,
    sub: k.keywords.join(', '),
    value: k.keywords.length ? String(k.keywords.length) : '',
    help: k.keywords,
    lines: true,
    screen: k.keywords.length
      ? {
          title: k.name,
          rows: k.keywords.map((word, i) => {
            const seen = [...new Set(mentions(word, resume))]
            return {
              label: word,
              help: list([`${k.name}, ${i + 1} of ${k.keywords.length}.`, seen.length > 0 && `Also mentioned under ${seen.join(', ')}.`]),
            }
          }),
        }
      : null,
  }))
}

function trainingRows({ education }) {
  return education.map((e) => {
    const what = [e.studyType, e.area].filter(Boolean).join(' ')
    const span = period(e.startDate, e.endDate)
    const facts = list([
      { label: 'Institution', value: e.institution, help: list([span && sentence(span)]) },
      e.studyType && { label: 'Award', value: e.studyType, help: e.area ? [sentence(e.area)] : [] },
      e.area && { label: 'Subject', value: e.area, help: [sentence(`Studied at ${e.institution}`)] },
      e.startDate && { label: 'Started', value: when(e.startDate), help: [sentence(`At ${e.institution}`)] },
      e.endDate && { label: 'Finished', value: when(e.endDate), help: [sentence(`At ${e.institution}`)] },
      site(e.url, e.institution),
    ])
    return {
      label: what || e.institution,
      sub: what ? e.institution : '',
      value: year(e.endDate) || span,
      help: [sentence([what && e.institution, span].filter(Boolean).join(', '))].filter(Boolean),
      screen: span || e.url || what ? { title: e.institution, rows: facts } : null,
    }
  })
}

function exitRows({ basics, extras }) {
  return list([
    basics.email && {
      label: 'Exit and write an email',
      value: basics.email,
      href: `mailto:${basics.email}`,
      verb: 'Write',
      help: list(['Opens a new message in your own mail program.', extras.next && `Next target: ${paragraphs(extras.next)[0]}`]),
    },
    basics.url && { label: 'Exit to website', value: plainUrl(basics.url), href: basics.url, verb: 'Visit', help: ['Leaves setup and opens the website.'] },
    basics.profiles.map((p) => ({
      label: `Exit to ${p.network || host(p.url)}`,
      value: plainUrl(p.url),
      href: p.url,
      verb: 'Visit',
      help: list([p.username && `Listed there as ${p.username}.`, 'Leaves setup and opens the profile.']),
    })),
    { label: 'Save changes', value: 'Unavailable', off: true, help: ['These settings can only be read from here, so there is nothing to save.'] },
    { label: 'Exit and restart', value: 'Self-test', action: 'restart', verb: 'Restart', help: ['Switches the screen off and on again and repeats the self-test.'] },
  ])
}

const BUILD = {
  main: ['Main', 'field', mainRows, 'setting'],
  career: ['Career', 'item', careerRows, 'job'],
  works: ['Works', 'item', workRows, 'project'],
  abilities: ['Abilities', 'item', abilityRows, 'group'],
  training: ['Training', 'item', trainingRows, 'entry', 'entries'],
}

const LETTER = /\p{L}/u
const LATIN = /\p{Script=Latin}/u
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

// Which way the screen runs, and whether VT323 can write most of it.
function script({ basics, work, projects, extras }) {
  const text = [basics.name, basics.label, basics.summary, extras.why, work.map((w) => [w.position, w.name, w.summary]), projects.map((p) => [p.name, p.description])]
    .flat(3)
    .join('')
  let latin = 0
  let other = 0
  let rtl = 0
  for (const c of text) {
    if (!LETTER.test(c)) continue
    if (LATIN.test(c)) latin++
    else {
      other++
      if (RTL.test(c)) rtl++
    }
  }
  return { noto: other > latin, dir: rtl > latin && rtl * 2 > other ? 'rtl' : 'ltr' }
}

// The largest whole-cell size at which the name fits the width in a few lines.
function nameSize(name, cols, most, lines) {
  const wide = (w) => [...w].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\ud7ff\uf900-\ufaff\uff00-\uff60]/.test(c) ? 2 : 1), 0)
  const words = name.replace(/-/g, '- ').split(/\s+/).filter(Boolean).map(wide)
  for (let size = most; size > 1; size--) {
    const room = Math.floor(cols / size)
    if (words.some((w) => w > room)) continue
    let used = 0
    let rows = 1
    for (const w of words) {
      if (used && used + 1 + w > room) {
        rows++
        used = w
      } else used += (used ? 1 : 0) + w
    }
    if (rows <= lines) return size
  }
  return 1
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => MENUS.includes(k)) : MENUS
  const menus = [...new Set(wanted)]
    .map((id) => {
      const [title, kind, build, one, many] = BUILD[id]
      const rows = build(resume)
      return { id, title, kind, rows, count: count(rows.length, one, many) }
    })
    .filter((m) => m.rows.length)
  const exits = exitRows(resume)
  const links = exits.filter((r) => r.href).length
  menus.push({ id: 'exit', title: 'Exit', kind: 'way', rows: exits, count: links ? count(links, 'link') : '' })

  // the self-test counts what it found, as a machine counts its parts
  const years = [...work, ...education, ...projects].flatMap((x) => [year(x.startDate), year(x.endDate)]).filter(Boolean).map(Number)
  const range = years.length ? [Math.min(...years), Math.max(...years)] : null
  const current = work.some((w) => w.startDate && !w.endDate)
  const checks = menus.filter((m) => m.id !== 'main' && m.count).map((m) => ({ label: m.title, found: m.count }))
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    line: firstSentence(basics.summary || extras.why),
    menus,
    checks,
    years: range && (range[0] !== range[1] || current) ? { from: range[0], to: range[1], current } : null,
    size: { wide: nameSize(basics.name, 72, 5, 2), narrow: nameSize(basics.name, 36, 4, 3) },
    ...script(resume),
  }
}
