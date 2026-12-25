// Turns a résumé into a run of cards. A card is one arrangement of the seven papers and what is printed on it.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { arrange, COLORS, CROPS, TABLE } from './papers'
import { caps, ems, fitBlock, fitNames, fitTitle, halves, isLatin, textLines, TYPE } from './fit'

const PAPER = { orange: '#e4572e', black: '#141414', bone: '#f2e8cf', mustard: '#e9b44c', blue: '#1f3a5f' }
const LABELS = {
  opening: 'opening titles',
  story: 'the story so far',
  starring: 'starring as',
  made: 'also made',
  crew: 'the crew',
  based: 'based on',
  inspired: 'inspired by',
  thanks: 'with thanks to',
  roll: 'the full credits',
  next: 'to be continued',
  end: 'directed by',
  links: 'distributed by',
}
const SECTIONS = ['story', 'starring', 'made', 'crew', 'based', 'inspired', 'thanks', 'roll', 'next', 'contact']
// ticks that share one touch target on a phone or tablet
const GROUP = { opening: 'about', story: 'about', based: 'based', inspired: 'based', thanks: 'thanks', roll: 'thanks', next: 'thanks' }
const ROLES = ['columns', 'stairs', 'bridge', 'window', 'fan', 'sails']
const MADE = ['blocks', 'discs', 'weave', 'hills', 'arches', 'ribbons']
const WORDS = 40 // a card carries no more than this
const HEX = /^#[0-9a-f]{6}$/i

const count = (t) => t.split(/\s+/).filter(Boolean).length
const words = (list) => list.reduce((n, t) => n + count(t), 0)
const rtlLetters = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const each = (fn) => Object.fromEntries(Object.keys(CROPS).map((c) => [c, fn(c)]))
const round = (n) => Math.round(n * 1000) / 1000

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)

// The first sentence, and what is left. Initials and short forms are not the end of a sentence.
function firstSentence(text) {
  const m = text.match(/^[\s\S]*?[^\s.]{3,}[.!?。！？؟](?=\s|$|[\u3040-\u9fff])/)
  return m ? [m[0].trim(), text.slice(m[0].length).trim()] : [text, '']
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colors = { ...PAPER }
  for (const k of Object.keys(PAPER)) if (HEX.test(settings?.colors?.[k] || '')) colors[k] = settings.colors[k]
  const labels = { ...LABELS }
  for (const k of Object.keys(LABELS)) {
    const t = settings?.labels?.[k]
    if (typeof t === 'string' && t.trim() && t.length <= 40) labels[k] = t.trim()
  }
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => SECTIONS.includes(k)) : SECTIONS
  const cap = (v) => (Number.isInteger(v) && v >= 1 && v <= 6 ? v : 6)
  const rtl = rtlLetters.test(basics.name)

  const inkOn = (over) => {
    const paper = over === TABLE ? colors.orange : colors[COLORS[over]]
    return contrast(colors.black, paper) >= contrast(colors.bone, paper) ? 'black' : 'bone'
  }
  // the numbers of a box and its type, one set for each crop, as custom properties
  const css = (sets) => {
    const out = {}
    for (const [c, set] of Object.entries(sets)) for (const [k, v] of Object.entries(set)) out[`--${c}-${k}`] = typeof v === 'number' ? round(v) : v
    return out
  }
  const boxCss = (box) => ({ x: box.x, y: box.y, w: box.w, h: box.h, c: `var(--${inkOn(box.over)})` })

  const cards = []
  // what found no room on a card, for the roll
  const rest = { roles: [], made: [], crew: [], based: [], links: [], notes: [] }
  const note = (head, texts) => texts.length && rest.notes.push({ head, texts })
  const inFull = new Set() // texts already in the roll from their first word to their last

  // One credit in one block. Running text that does not fit, or takes the card past forty words, goes to the roll.
  function credit(card, { title = '', subs = [], body = [], large, head }) {
    const at = each((c) => arrange(card.arr, c, card.opt))
    const texts = [...body]
    const left = []
    const fits = () => each((c) => fitBlock({ kick: card.kick, title, subs, body: texts, large }, at[c].box, c))
    let fit = fits()
    const said = count(title) + words(subs)
    while (texts.length && (said + words(texts) > WORDS || Object.values(fit).some((f) => !f.ok))) {
      const last = texts.pop()
      if (!title && !texts.length && count(last) > 6) {
        // a card of nothing but text is shortened rather than left empty
        texts.push(`${last.replace(/ …$/, '').split(/\s+/).slice(0, Math.floor(count(last) * 0.85)).join(' ')} …`)
        if (!left.length) left.push(...body)
      } else left.unshift(last)
      fit = fits()
    }
    if (!inFull.has(head)) note(head || title, left)
    card.blocks = [
      {
        kind: 'credit',
        title,
        subs: card.subs || subs,
        body: texts,
        centred: ['columns', 'corners'].includes(card.arr),
        boxes: each((c) => at[c].box),
        style: css(each((c) => ({ ...boxCss(at[c].box), z: fit[c].z, k: fit[c].k, l: fit[c].lh, b: fit[c].b }))),
      },
    ]
    return cards.push(card)
  }

  // ---- the opening card
  const paras = paragraphs(basics.summary)
  let [line, more] = firstSentence(paras[0] || '')
  if (count(line) > 26) [line, more] = ['', paras[0]]
  const job = work[0]
  const where = place(basics.location)
  const second = [basics.label, where].filter(Boolean).join(', ')
  if (!line) line = second || (job ? [job.position, job.name].filter(Boolean).join(', ') : '')
  const under = line === second ? '' : second
  {
    const latin = isLatin(basics.name)
    const text = latin ? caps(basics.name) : basics.name
    const two = halves(text)
    // height of the tallest letter, and how far letters without capitals reach below their line, in ems
    const sink = latin ? 0 : rtl ? 0.3 : 0.1
    const lift = (latin ? 0.93 : 1.02) + sink
    const bars = each((c) => {
      const W = CROPS[c]
      const up = c !== 'w'
      const x = up ? W * 0.08 : 14
      const one = Math.min(up ? 40 : 46, (up ? W * 0.84 : 176) / ems(text) / (latin ? 0.75 : 1))
      const k1 = latin ? Math.max(0.75, Math.min(1, ((up ? W * 0.84 : 176) / ems(text)) / one)) : 1
      const [y1, y2] = c === 't' ? [31, 64] : up ? [35, 71] : [33, 72]
      const room = up ? W * 0.84 : 180
      // on two bars each line is as large as its own words allow, the shorter one up to 1.6 times the longer
      const fit = (part, most = Infinity) => {
        const z = Math.min(most, (y1 - 4) / lift, room / ems(part) / (latin ? 0.75 : 1))
        const k = latin ? Math.max(0.75, Math.min(1, room / ems(part) / z)) : 1
        // wide words come out small, so their letters are cut taller to fill the space over the bar
        return { z, k, v: latin ? Math.max(1, Math.min(1.7, (y1 - 5) / (z * lift))) : 1 }
      }
      const least = two ? Math.min(fit(two.a).z, fit(two.b).z) : 0
      if (!two || (one >= 25 && one * 1.18 > least) || one > least) {
        const y = up ? 58 : 63
        const by = y + 0.4 - sink * one
        return { opt: {}, az: one, ak: k1, av: 1, ax: x, ay: by, bz: one, bk: k1, bv: 1, bx: x + (two ? (ems(two.a) + (two.space ? 0.2 : 0)) * one * k1 : 0), by, sy: y + (up ? 15.5 : 16.5) }
      }
      const [A, B] = [fit(two.a, least * 1.6), fit(two.b, least * 1.6)]
      const wa = ems(two.a) * A.z * A.k
      const wb = ems(two.b) * B.z * B.k
      const bx = Math.max(x, Math.min(W * (up ? 0.24 : 0.3), W - (up ? 6 : 16) - wb))
      return {
        opt: { two: true, y1, y2, len1: Math.min(0.94, (x + wa + (up ? 5 : 9)) / W), from2: Math.max(0.03, (bx - (up ? 3 : 5)) / W) },
        az: A.z,
        ak: A.k,
        av: A.v,
        ax: x,
        ay: y1 + 0.5 - sink * A.z,
        bz: B.z,
        bk: B.k,
        bv: B.v,
        bx,
        by: y2 + 0.4 - sink * B.z,
        sy: y2 + (up ? 8.4 : 10),
      }
    })
    cards.push({
      id: 'opening',
      part: 'opening',
      arr: 'bar',
      name: basics.name,
      opts: each((c) => bars[c].opt),
      parts: two ? [two.a, two.b] : [text],
      gap: two?.space,
      blocks: [{ kind: 'name' }, { kind: 'star' }],
      line,
      under,
      latin,
      style: css(
        each((c) => {
          const { opt, ...b } = bars[c]
          const sx = opt.two && !(c !== 'w' && b.bx > CROPS[c] * 0.2) ? b.bx : b.ax
          const sw = CROPS[c] - sx - (c === 'w' ? 14 : 6)
          const room = 96.5 - b.sy
          const tall = (t, z) => (t ? textLines(t, z, sw) * z * 1.27 : 0)
          let z = TYPE[c].body * (c === 'w' ? 1.34 : 1.2)
          while (z > TYPE[c].body * 0.95 && tall(line, z) > room) z *= 0.96
          return { ...b, sx, sw, b: z, ud: under && tall(line, z) + tall(under, Math.max(z * 0.78, TYPE[c].body * 0.93)) + z * 0.3 <= room ? 'block' : 'none' }
        })
      ),
    })
  }

  // ---- the parts between the first card and the last
  const parts = {
    story() {
      const body = [more, ...paras.slice(1)].filter(Boolean)
      if (body.length) credit({ id: 'story', part: 'story', arr: 'door', kick: labels.story }, { body: trimmed(body, labels.story), large: 1.8, head: labels.story })
    },
    inspired() {
      if (extras.why) credit({ id: 'inspired', part: 'inspired', arr: 'corners', kick: labels.inspired }, { body: trimmed(paragraphs(extras.why), labels.inspired), large: 1.9, head: labels.inspired })
    },
    starring() {
      const most = cap(settings?.roles)
      work.forEach((w, i) => {
        const when = period(w.startDate, w.endDate)
        if (i >= most) return rest.roles.push([w.position || w.name, w.position ? w.name : '', when, w.url])
        const said = [...paragraphs(w.summary), ...w.highlights]
        credit(
          {
            id: `role-${i + 1}`,
            part: 'starring',
            arr: ROLES[i % ROLES.length],
            kick: labels.starring,
            subs: [{ text: w.position ? w.name : '', url: w.url, when }].filter((x) => x.text || x.when),
          },
          { title: w.position || w.name, subs: [[w.position ? w.name : '', when].filter(Boolean).join(', ')].filter(Boolean), body: said, head: [w.position, w.name].filter(Boolean).join(', ') }
        )
      })
      work.slice(most).forEach((w) => note([w.position, w.name].filter(Boolean).join(', '), [...paragraphs(w.summary), ...w.highlights]))
    },
    made() {
      const side = extras.sideProject
      const all = [...projects, ...(side.name ? [{ ...side, highlights: [], keywords: [], startDate: '', endDate: '', side: true }] : [])]
      const most = cap(settings?.productions)
      // the side project keeps a card of its own when others have to go to the roll
      const on = all.length > most ? [...projects.slice(0, side.name && most > 1 ? most - 1 : most), ...(side.name && most > 1 ? all.slice(-1) : [])] : all
      // the first of these does not repeat the ground of the last role
      const from = ['window', 'sails'].includes(cards.at(-1).arr) ? 1 : 0
      on.forEach((p, i) => {
        const when = period(p.startDate, p.endDate)
        const link = plainUrl(p.url)
        credit(
          {
            id: `made-${i + 1}`,
            part: 'made',
            arr: MADE[(i + from) % MADE.length],
            kick: p.side ? `${labels.made}, on the side` : labels.made,
            subs: [{ when }, { text: link, url: p.url, raw: true }].filter((x) => x.text || x.when),
          },
          { title: p.name, subs: [when, link].filter(Boolean), body: [...paragraphs(p.description), ...p.highlights], head: p.name }
        )
        if (p.keywords.length) {
          const last = rest.notes.at(-1)
          if (last?.head === p.name) last.texts.push(p.keywords.join(', '))
          else note(p.name, [p.keywords.join(', ')])
        }
      })
      all.filter((p) => !on.includes(p)).forEach((p) => {
        rest.made.push([p.name, p.description, period(p.startDate, p.endDate), p.url])
        note(p.name, [...p.highlights, p.keywords.join(', ')].filter(Boolean))
      })
    },
    crew() {
      const full = skills.map((k) => (k.keywords.length ? k : { name: '', keywords: [k.name] }))
      // groups that are only a word share one department
      const lone = full.filter((k) => !k.name).flatMap((k) => k.keywords)
      const groups = [...full.filter((k) => k.name), ...(lone.length ? [{ name: '', keywords: lone }] : [])]
      if (!groups.length) return
      const on = groups.slice(0, 6)
      const n = on.length
      const at = each((c) => arrange('crew', c, { n }))
      const head = (c, i) => TYPE[c].kick * (1.23 * Math.min(2, textLines(on[i].name, TYPE[c].kick * 1.04, at[c].boxes[i].w)) + (n > 4 && c !== 'w' ? 0.06 : 0.28))
      const blocks = on.map((g, i) => {
        const box = (c) => at[c].boxes[i]
        // each frame names as many as it has room for; when one leaves some out, the roll has the whole department
        const show = {}
        const fit = each((c) => {
          for (let m = g.keywords.length; ; m--) {
            const f = fitNames(g.keywords.slice(0, m), box(c).w * 0.97, box(c).h - (g.name ? head(c, i) : 0), c)
            if (f.ok || m === 1) {
              show[c] = m
              return f
            }
          }
        })
        if (Math.min(...Object.values(show)) < g.keywords.length) rest.crew.push([g.name || g.keywords[0], (g.name ? g.keywords : g.keywords.slice(1)).join(', ')])
        return { kind: 'dept', name: g.name, names: g.keywords.slice(0, Math.max(...Object.values(show))), show, boxes: each(box), style: css(each((c) => ({ ...boxCss(box(c)), z: fit[c].z }))) }
      })
      groups.slice(6).forEach((g) => rest.crew.push([g.name, g.keywords.join(', ')]))
      cards.push({
        id: 'crew',
        part: 'crew',
        arr: 'crew',
        opt: { n },
        kick: labels.crew,
        blocks: [{ kind: 'credit', bare: true, subs: [], body: [], title: '', boxes: each((c) => at[c].box), style: css(each((c) => ({ ...boxCss(at[c].box), z: 0, k: 1, l: 1, b: TYPE[c].body }))) }, ...blocks],
      })
    },
    based() {
      if (!education.length) return
      const what = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
      const [e, ...others] = education
      const when = period(e.startDate, e.endDate)
      const title = what(e) || e.institution
      const at = what(e) ? e.institution : ''
      const lines = others.map((o) => [what(o), o.institution, period(o.startDate, o.endDate)].filter(Boolean).join(', '))
      const before = rest.notes.length
      credit(
        { id: 'based', part: 'based', arr: 'shelf', kick: labels.based, subs: [{ text: at, url: e.url, when }].filter((x) => x.text || x.when) },
        { title, subs: [[at, when].filter(Boolean).join(', ')].filter(Boolean), body: lines, head: '' }
      )
      // qualifications without room are credits, not notes
      const spilt = rest.notes.splice(before).flatMap((x) => x.texts)
      others.filter((_, i) => spilt.includes(lines[i])).forEach((o) => rest.based.push([what(o) || o.institution, what(o) ? o.institution : '', period(o.startDate, o.endDate), o.url]))
    },
    thanks() {
      const names = interests.map((i) => i.name)
      let shown = names
      while (shown.length > 1 && (shown.join(', ').length > 90 || words(shown) > 16)) shown = shown.slice(0, -1)
      if (names.length || extras.outside)
        credit(
          { id: 'thanks', part: 'thanks', arr: 'pennants', kick: labels.thanks },
          { title: shown.join(', '), body: trimmed(paragraphs(extras.outside), labels.thanks), large: shown.length ? 1.2 : 1.8, head: labels.thanks }
        )
      if (shown.length < names.length) note(labels.thanks, [names.slice(shown.length).join(', ')])
    },
    next() {
      if (!extras.next) return
      const short = count(extras.next) <= 14 && extras.next.length <= 90
      credit(
        { id: 'next', part: 'next', arr: 'road', kick: labels.next },
        short ? { title: extras.next.replace(/\.$/, '') } : { body: trimmed(paragraphs(extras.next), labels.next), large: 1.5, head: labels.next }
      )
    },
    roll() {
      // filled in last: it holds what the others had no room for
      cards.push({ id: 'roll', part: 'roll', arr: 'roll', blocks: [] })
    },
    contact() {},
  }
  // A text of more than forty words opens with as many whole sentences as fit; all of it is in the roll.
  function trimmed(list, head) {
    if (words(list) <= WORDS || !list.length) return list
    const out = []
    let text = list.join(' ')
    while (text) {
      const [a, b] = firstSentence(text)
      if (words(out) + count(a) > WORDS) break
      out.push(a)
      text = b
    }
    note(head, list)
    inFull.add(head)
    return out.length ? [out.join(' ')] : [`${list[0].split(/\s+/).slice(0, 24).join(' ')} …`]
  }
  wanted.forEach((k) => parts[k]())
  if (extras.how) rest.notes.unshift({ head: 'how it is made', texts: paragraphs(extras.how) })

  // ---- the end card
  const links = wanted.includes('contact')
    ? [
        basics.email && { label: 'email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { label: 'website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), url: p.url })),
      ].filter(Boolean)
    : []
  if (links.length > 5) rest.links = links.splice(4)
  {
    const latin = isLatin(basics.name)
    const n = links.length
    const box = {
      w: { x: 14, y: n ? 9 : 26, w: 208, h: n ? 49 : 56 },
      s: { x: 8, y: n ? 9 : 24, w: 84, h: n ? 46 : 56 },
      t: { x: 6.4, y: n ? 7 : 22, w: 67.2, h: n ? 42 : 56 },
    }
    const fit = each((c) => fitTitle(basics.name, box[c].w, box[c].h - TYPE[c].kick * 1.5, { w: 44, s: 30, t: 27 }[c], 0.42))
    const low = { w: { x: 14, y: 65, w: 211, h: 28 }, s: { x: 8, y: 61, w: 84, h: 33 }, t: { x: 6.4, y: 51, w: 67.2, h: 45 } }
    cards.push({
      id: 'end',
      part: 'end',
      arr: 'stop',
      kick: labels.end,
      name: basics.name,
      latin,
      links,
      distributed: labels.links,
      blocks: [{ kind: 'closing' }, ...(n ? [{ kind: 'links' }] : [])],
      style: css(each((c) => ({ x: box[c].x, y: box[c].y, w: box[c].w, h: box[c].h, z: fit[c].z, k: fit[c].k, l: fit[c].lh, lx: low[c].x, ly: low[c].y, lw: low[c].w, lh: low[c].h }))),
    })
  }

  const roll = cards.find((x) => x.id === 'roll')
  const groups = [
    [labels.starring, rest.roles],
    [labels.made, rest.made],
    [labels.crew, rest.crew],
    [labels.based, rest.based],
  ].filter(([, rows]) => rows.length)
  if (roll) {
    if (!groups.length && !rest.notes.length && !rest.links.length) cards.splice(cards.indexOf(roll), 1)
    else {
      roll.rows = groups
      roll.notes = rest.notes
      roll.links = rest.links
    }
  }

  // which of its own kind a card is, and which ticks share a touch target
  const runs = []
  for (const [i, x] of cards.entries()) {
    const g = GROUP[x.part] || x.part
    if (runs.at(-1)?.g === g) runs.at(-1).cards.push(i)
    else runs.push({ g, cards: [i] })
    const same = cards.filter((y) => y.part === x.part)
    x.label = labels[x.part]
    x.nth = same.length > 1 ? [same.indexOf(x) + 1, same.length] : null
    x.tick = x.blocks[0]?.title || x.label
  }
  return { cards, runs, colors, rtl, name: basics.name }
}
