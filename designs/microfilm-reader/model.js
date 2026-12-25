import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// Turns a résumé into reels, and each reel into frames. A frame holds about `limit` words;
// what does not fit goes on to the next frame of the same document.

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const FULL = 90 // words on a frame, when the glass is large enough
const MOST = 24 // frames on a reel
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const LATIN = /\p{Script=Latin}/gu
const OTHER = /(?!\p{Script=Latin})\p{L}/u
export const foreign = (...texts) => OTHER.test(texts.join(' '))
export function isRtl(resume) {
  const t = `${resume.basics.name} ${resume.basics.label} ${resume.basics.summary}`
  return (t.match(RTL) || []).length > (t.match(LATIN) || []).length
}

const day = (d) => {
  if (!d) return ''
  const [y, m] = d.split('-').map(Number)
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${y}` : String(y)
}

/* ---- words ---- */
// scripts without spaces are counted by the letter instead
const weigh = (t) => Math.max(t.split(/\s+/).filter(Boolean).length, Math.ceil([...t].length / 6.5))

export function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^[\s\S]{12,}?(?:[.!?؟](?=\s|$)|[。！？])/u)
  return m ? m[0] : p
}

// A paragraph longer than a frame is cut at the end of a sentence, or failing that between words.
function cut(text, limit) {
  if (weigh(text) <= limit) return [text]
  const out = []
  let line = ''
  for (const unit of text.match(/[^.!?。！？]+[.!?。！？]*\s*/gu) || [text]) {
    const n = Math.max(6, Math.floor(limit * 0.6))
    const bits = weigh(unit) <= limit ? [unit] : unit.match(new RegExp(`(?:\\S+\\s*){1,${n}}`, 'gu')).flatMap((b) => b.match(new RegExp(`[\\s\\S]{1,${Math.floor(limit * 6)}}`, 'gu')))
    for (const bit of bits) {
      if (line && weigh(line + bit) > limit) {
        out.push(line.trim())
        line = ''
      }
      line += bit
    }
  }
  if (line.trim()) out.push(line.trim())
  return out
}

// Blocks are { text, head?, point? }. They are poured into frames in order.
function pour(blocks, limit) {
  const pages = [[]]
  let held = 0
  for (const block of blocks) {
    cut(block.text, limit).forEach((text, i) => {
      const own = { ...block, text, head: i ? '' : block.head }
      const w = weigh(text) + (own.head ? 9 : 2)
      // a heading with one short line under it still goes along; anything else starts a new frame
      if (held && held + w > limit) {
        pages.push([])
        held = 0
      }
      pages[pages.length - 1].push(own)
      held += w
    })
  }
  return pages
}

const textBlocks = (text, head = '') => paragraphs(text).map((p, i) => ({ text: p, head: i ? '' : head }))
const pointBlocks = (points) => points.map((text) => ({ text, point: true }))

// One document over as many frames as it needs
function spread(doc, blocks, limit) {
  const pages = pour(blocks, Math.max(14, limit))
  return pages.map((page, i) => ({ ...doc, key: `${doc.item}-${i}`, blocks: page, part: i, parts: pages.length }))
}

/* ---- cross-references: a skill points at the records whose own text names it ---- */
const ENDINGS = new Set(['', 's', 'es', 'er', 'ers', 'ed', 'ing', 'ings'])
const SMALL = new Set(['and', 'or', 'of', 'the', 'with', 'for', 'in', 'on', 'to', 'a'])
const tokens = (t) => t.split(/[^\p{L}\p{N}+#.]+/u).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean)
function mentions(skill, text, words) {
  if (/[\u3040-\u9fff\uac00-\ud7af]/.test(skill)) return text.includes(skill)
  return skill.split(/\s+(?:and|or)\s+|\s*[&/,]\s*/i).some((part) => {
    const need = tokens(part).filter((w) => !SMALL.has(w.toLowerCase()))
    return need.length > 0 && need.every((w) => {
      if (w.length <= 3) return words.includes(w)
      const root = w.toLowerCase().replace(/s$/, '')
      return words.some((x) => x.toLowerCase().startsWith(root) && ENDINGS.has(x.toLowerCase().slice(root.length)))
    })
  })
}

// "2013–now" for a whole reel
function covers(items) {
  const starts = items.map((x) => (x.startDate || x.endDate).slice(0, 4)).filter(Boolean).sort()
  if (!starts.length) return ''
  const open = items.some((x) => x.startDate && !x.endDate)
  const ends = items.map((x) => (x.endDate || x.startDate).slice(0, 4)).filter(Boolean).sort()
  return period(starts[0], open ? '' : ends[ends.length - 1])
}

// `limits` holds the words a frame of each reel can take on this glass, where that is less than ninety
export function build(resume, settings, limits = {}) {
  const room = (id) => limits[id] || FULL
  const { basics, work, projects, skills, education, interests, extras } = resume
  const list = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (k) => list.includes(k)
  const where = place(basics.location)
  const reels = []
  const add = (letter, id, title, frames, note = '') => frames.length && reels.push({ letter, id, title, note, frames })

  /* A: the catalogue card, then the statement */
  const first = firstSentence(basics.summary)
  const line = first.length > 230 ? `${first.slice(0, 230).replace(/\s+\S*$/, '')}…` : first
  const open = work.find((w) => w.startDate && !w.endDate) || (work.length && !work[0].endDate ? work[0] : null)
  const card = {
    kind: 'card',
    item: 'card',
    key: 'card',
    title: basics.name,
    name: basics.name,
    label: basics.label || (open ? [open.position, open.name].filter(Boolean).join(', ') : ''),
    line: on('about') ? line : '',
    where,
  }
  const rest = first.length > 230 ? basics.summary : basics.summary.replace(first, '').trim()
  const said = on('about')
    ? [
        ...textBlocks(rest),
        ...textBlocks(extras.why, 'Why I do this'),
        ...textBlocks(extras.how, 'How I work'),
        ...textBlocks(extras.outside || interests.map((i) => i.name).join(', '), 'Away from work'),
        ...textBlocks(extras.next, 'What I want next'),
      ]
    : []
  const statement = said.length ? spread({ kind: 'statement', item: 'statement', title: 'Personal statement' }, said, room('about') - 8) : []
  add('A', 'about', 'About', [card, ...statement])

  /* B: a record card for each job */
  if (on('experience')) {
    const frames = work.flatMap((w, i) =>
      spread(
        {
          kind: 'record',
          item: `job${i}`,
          title: w.name,
          name: w.name,
          position: w.position,
          from: day(w.startDate),
          to: w.endDate ? day(w.endDate) : w.startDate ? 'present' : '',
          url: w.url,
          no: i + 1,
          of: work.length,
        },
        [...textBlocks(w.summary), ...pointBlocks(w.highlights)],
        room('experience') - 20,
      ),
    )
    add('B', 'experience', 'Experience', frames, covers(work))
  }

  /* C: a clipping for each project */
  if (on('projects')) {
    const side = extras.sideProject
    const all = [...projects, ...(side.name ? [{ name: side.name, description: side.description, url: side.url, highlights: [], keywords: [], startDate: '', endDate: '', side: true }] : [])]
    const frames = all.flatMap((p, i) =>
      spread(
        {
          kind: 'clipping',
          item: `project${i}`,
          title: p.name,
          name: p.name,
          kicker: p.side ? ['Side project'] : p.keywords,
          when: period(p.startDate, p.endDate),
          url: p.url,
        },
        [...textBlocks(p.description), ...textBlocks(p.highlights.join('\n\n'))],
        room('projects') - 18,
      ),
    )
    add('C', 'projects', 'Projects', frames, covers(projects))
  }

  /* E: a certificate for each course */
  const certificates = on('education')
    ? education.map((e, i) => ({
        kind: 'certificate',
        item: `course${i}`,
        key: `course${i}`,
        title: e.institution,
        name: e.institution,
        study: e.studyType,
        area: e.area,
        when: period(e.startDate, e.endDate),
        from: day(e.startDate),
        to: day(e.endDate),
        url: e.url,
      }))
    : []

  /* the last frame of every reel */
  const links = on('contact')
    ? [
        basics.email && { what: 'Email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { what: 'Website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.map((p) => ({ what: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
      ].filter(Boolean)
    : []
  const slip = links.length ? [{ kind: 'slip', item: 'slip', key: 'slip', title: 'Contact', name: basics.name, where, links }] : []

  // Long reels stop at 24 frames: the last before the slip is an index of what did not fit.
  const close = (frames) => {
    if (frames.length + slip.length <= MOST) return [...frames, ...slip]
    const keep = MOST - slip.length - 1
    const over = frames.slice(keep)
    const names = []
    for (const f of over) if (names[names.length - 1]?.item !== f.item) names.push({ item: f.item, title: f.title, when: f.when || [f.from, f.to].filter(Boolean).join(' – ') })
    return [...frames.slice(0, keep), { kind: 'rest', item: 'rest', key: 'rest', title: 'The rest of this reel', names, over }, ...slip]
  }
  for (const reel of reels) reel.frames = close(reel.frames)

  /* D: the index, made last because it points into the other reels */
  if (on('skills') && skills.length) {
    const targets = reels.filter((r) => r.id === 'experience' || r.id === 'projects').flatMap((r) => {
      const seen = new Map()
      r.frames.forEach((f, i) => {
        for (const x of f.kind === 'rest' ? f.over : [f]) {
          if (!x.blocks) continue
          const had = seen.get(x.item) || { reel: r.id, frame: i, label: `${r.letter}${i + 1}`, title: x.title, text: `${x.name} ${x.position || ''} ${(x.kicker || []).join(' ')}` }
          had.text += ` ${x.blocks.map((b) => b.text).join(' ')}`
          seen.set(x.item, had)
        }
      })
      return [...seen.values()].map((t) => ({ ...t, words: tokens(t.text) }))
    })
    const refer = (name) => {
      const hits = targets.filter((t) => mentions(name, t.text, t.words))
      return hits.filter((h, i) => hits.findIndex((x) => x.label === h.label) === i).slice(0, 3).map(({ reel, frame, label, title }) => ({ reel, frame, label, title }))
    }
    const limit = room('skills')
    const pages = [[]]
    let held = 0
    for (const group of skills) {
      const items = group.keywords.length ? group.keywords : []
      let own = null
      const openGroup = (again) => {
        own = { name: group.name, again, refs: items.length ? [] : refer(group.name), items: [] }
        pages[pages.length - 1].push(own)
        held += 5
      }
      if (held && held + 5 + Math.min(2, items.length) * 3 > limit) {
        pages.push([])
        held = 0
      }
      openGroup(false)
      for (const name of items) {
        const w = Math.max(3, weigh(name))
        if (own.items.length && held + w > limit) {
          pages.push([])
          held = 0
          openGroup(true)
        }
        own.items.push({ name, refs: refer(name) })
        held += w
      }
    }
    const frames = pages.map((groups, i) => ({ kind: 'index', item: 'index', key: `index-${i}`, title: 'Index of skills', groups, part: i, parts: pages.length }))
    add('D', 'skills', 'Skills', close(frames))
  }
  add('E', 'education', 'Education', certificates.length ? close(certificates) : [], covers(education))

  // the card says where to look next
  card.also = reels.filter((r) => r.id !== 'about').map((r) => ({ reel: r.id, frame: 0, label: r.letter, title: r.title }))
  for (const reel of reels)
    for (const f of reel.frames)
      f.noto = foreign(f.title, f.label || '', f.line || '', f.position || '', f.area || '', f.study || '', ...(f.kicker || []), ...(f.blocks || []).map((b) => b.text), ...(f.groups || []).flatMap((g) => [g.name, ...g.items.map((x) => x.name)]))
  return { reels, contact: slip.length > 0 }
}
