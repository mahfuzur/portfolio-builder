// Writes the paper: turns a résumé into numbered statements and the steps that prove them.
//
// A sentence is a list of pieces:
//   'text'                     the paper's own words
//   { own, quote, cut }        words of the résumé; quote puts them in quotation marks
//   { cite, text, tick }       a citation of another statement, by its id
//   { href, text }             a link out of the paper
//   { term }                   the word a definition defines
//
// The paper adds only two things to what the résumé says: counting and citing.
import { host, paragraphs, place, plainUrl } from '../../lib/format'
import { andList, count, duration, during, find, meets, numeral, overlaps, range, sentences, slants, span, stop, terms, unstop, when, within } from './words'

export const SECTIONS = ['axioms', 'definitions', 'notation', 'lemmas', 'propositions', 'theorem', 'remarks', 'correspondence']
const CITED = 5 // lemmas the main theorem cites by number; the others are one citation
const FIRST = 6 // steps shown before "further steps"

// an entry that begins and ends in the same month or year has one date
const single = (x) => Boolean(x.startDate && x.endDate && when(x.startDate) === when(x.endDate))
const flat = (t) => t.replace(/\s+/g, ' ').trim()
const own = (text, more) => ({ own: flat(text), ...more })
const quote = (text) => own(text, { quote: true })
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const lemma = (n) => ({ cite: `lemma-${n}`, text: `Lemma ${n}` })
const proposition = (n) => ({ cite: `proposition-${n}`, text: `Proposition ${n}` })
// puts ", " and " and " between pieces
const joined = (list) => list.flatMap((x, i) => (i === 0 ? [x] : [i === list.length - 1 ? ' and ' : ', ', x]))

// What is left when the claim is taken out; a gap in the middle of a quotation is shown.
const gap = (a, b) => [a, b].map((x) => x.trim()).filter(Boolean).join(' … ')

// The sentence the paper is about: the owner's choice, or the first of the summary that says something.
function claimOf(summary, chosen) {
  const text = flat(summary)
  if (typeof chosen === 'string' && chosen.trim()) {
    const c = flat(chosen)
    const at = text.indexOf(c)
    return [c, at < 0 ? text : gap(text.slice(0, at), text.slice(at + c.length))]
  }
  const all = sentences(text)
  const i = Math.max(0, all.findIndex((s) => s.length > 24))
  return [all[i] || '', gap(all.slice(0, i).join(' '), all.slice(i + 1).join(' '))]
}

export function write(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const chosen = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => chosen.includes(k)
  const jobs = on('lemmas') ? work : []
  const made = on('propositions') ? projects : []
  const [claim, rest] = claimOf(basics.summary, settings?.claim)
  const where = place(basics.location)

  // A name can be cited only when it belongs to one entry.
  const only = (list) => (x) => x.name.length > 3 && list.filter((y) => y.name === x.name).length === 1
  const oneJob = only(jobs)
  const oneProject = only(made)
  const named = (text, list, single, ref) => list.flatMap((x, i) => (single(x) && find(text, x.name) >= 0 ? [ref(i + 1)] : []))

  // --- lemmas: one position each, newest first ---
  const lemmas = jobs.map((w, i) => {
    const n = i + 1
    const at = w.url ? { href: w.url, text: w.name } : own(w.name)
    const time = during(w.startDate, w.endDate)
    const done = w.endDate ? 'held' : 'has held'
    const said = [
      ...(w.position ? [`The author ${done} the position of `, own(w.position), ' at ', at] : [`The author ${w.endDate ? 'worked' : 'has worked'} at `, at]),
      time ? ` ${time}.` : '.',
    ]
    const step = (text, asQuote) => {
      const see = named(text, made, oneProject, proposition)
      return [asQuote ? quote(stop(flat(text))) : own(stop(flat(text))), ...(see.length ? [' See ', ...joined(see), '.'] : [])]
    }
    const steps = [...paragraphs(w.summary).map((p) => step(p, true)), ...w.highlights.map((h) => step(h))]

    // the dates, when there is something to work out from them
    const before = jobs[i + 1]
    const meet = before ? meets(w.startDate, before.endDate) : ''
    const long = w.startDate && w.endDate ? duration(w) : ''
    if (meet && !w.endDate) steps.push([`The dates begin in ${when(w.startDate)}, ${meet} those of `, lemma(n + 1), ' end.'])
    else if (meet || long) {
      const one = single(w)
      steps.push([
        `The date${one ? '' : 's'} given, ${span(w.startDate, w.endDate)}, `,
        [long && `make${one ? 's' : ''} ${long}`, meet && `begin${one ? 's' : ''} ${meet === 'the month after' ? '' : 'in '}${meet} those of `].filter(Boolean).join(' and '),
        ...(meet ? [lemma(n + 1), ' end.'] : ['.']),
      ])
    }
    if (!steps.length) {
      const given = [w.position && 'the position', 'the place', time && 'the dates'].filter(Boolean)
      steps.push([`Immediate from the author’s résumé, which gives ${andList(given)}.`])
    }
    return { id: `lemma-${n}`, label: `Lemma ${n}`, said, steps }
  })

  // --- propositions: one project each ---
  const propositions = made.map((p, i) => {
    const said = p.description ? [own(stop(flat(p.description)))] : ['Among the author’s projects is ', own(p.name), '.']
    const steps = p.highlights.map((h) => {
      const see = named(h, jobs, oneJob, lemma)
      return [own(stop(flat(h))), ...(see.length ? [' See ', ...joined(see), '.'] : [])]
    })
    if (oneProject(p)) {
      const by = jobs.flatMap((w, k) => ([w.summary, ...w.highlights].some((t) => find(t, p.name) >= 0) ? [lemma(k + 1)] : []))
      if (by.length) steps.push(['The project is named in the proof of ', ...joined(by), '.'])
    }
    const time = span(p.startDate, p.endDate)
    if (time) {
      const inside = jobs.findIndex((w) => within(p, w))
      const over = jobs.flatMap((w, k) => (overlaps(p, w) ? [lemma(k + 1)] : [])).slice(0, 2)
      const open = p.startDate && !p.endDate
      const one = single(p)
      const head = open ? `The dates begin in ${when(p.startDate)}` : one ? `The date given, ${time},` : `The dates given, ${time},`
      if (inside >= 0) steps.push([open ? `${head} and fall within those of ` : `${head} ${one ? 'falls' : 'fall'} within those of `, lemma(inside + 1), '.'])
      else if (over.length) steps.push([open ? `${head} and overlap those of ` : `${head} ${one ? 'overlaps' : 'overlap'} those of `, ...joined(over), '.'])
      else steps.push([open ? `${head}.` : !p.startDate ? `The date given for its end is ${when(p.endDate)}.` : one ? `The date given is ${time}.` : `The dates given are ${time}.`])
    }
    if (p.keywords.length) steps.push(['The résumé lists it under ', own(andList(p.keywords)), '.'])
    if (!steps.length) steps.push([`Immediate from the author’s résumé, which names the project${p.description ? ' and describes it in these words' : ''}.`])
    if (p.url) steps.push(['More is given at ', { href: p.url, text: plainUrl(p.url) }, '.'])
    return { id: `proposition-${i + 1}`, label: `Proposition ${i + 1}`, title: p.name, said, steps }
  })

  // --- the main theorem: what stands behind the claim, by the lemmas ---
  // Without lemmas it rests on the propositions; without either there is nothing to prove.
  const byLemmas = lemmas.length > 0
  const pool = byLemmas ? lemmas : propositions
  const facts = byLemmas ? jobs : made
  const kind = byLemmas ? 'lemma' : 'proposition'
  const noun = byLemmas ? 'position' : 'project'
  let theorem = null
  let needs = []
  if (on('theorem') && pool.length) {
    const dates = range(facts)
    const total = count(facts.length, noun)
    const held = byLemmas ? 'held ' : 'dated '
    const top = pool.slice(0, CITED)
    const others = pool.slice(CITED)
    needs = top.map((s) => ({ id: s.id, ids: [s.id], text: s.label }))
    if (others.length) needs.push({ id: others[0].id, ids: others.map((s) => s.id), text: `the remaining ${others.length === 1 ? kind : `${kind}s`}` })

    const steps = top.map((s, i) => {
      const x = facts[i]
      const by = { cite: s.id, text: s.label, tick: i }
      const time = during(x.startDate, x.endDate)
      const tail = time ? ` ${time}.` : '.'
      if (!byLemmas) return ['By ', by, ', there is ', own(x.name), time ? `, dated ${span(x.startDate, x.endDate)}.` : '.']
      return ['By ', by, `, the author ${x.endDate ? 'was' : time ? 'has been' : 'has worked'} at `, own(x.name), tail]
    })
    if (others.length) {
      const name = cap(kind)
      const which = others.length === 1 ? `${name} ${pool.length}` : `${name}s ${CITED + 1} to ${pool.length}`
      const more = others.length === 1 ? `one more ${noun}` : `${numeral(others.length)} more ${noun}s`
      steps.push(['By ', { cite: others[0].id, text: needs[CITED].text, tick: CITED }, `, ${which}, ${byLemmas ? 'the author has held' : 'there are'} ${more}.`])
    }
    const sum = facts.length === 1 ? `That is the one ${noun} named.` : `That is ${total}${dates ? `, and their dates run ${dates}` : ''}.`
    steps.push([sum + (claim ? ' The words in quotation marks are the author’s own; the reader may weigh them against the record.' : '')])

    let said
    if (claim) said = [quote(stop(claim)), ` Behind these words ${facts.length === 1 ? 'stands' : 'stand'} ${total}${dates ? `, ${held}${dates}` : ''}.`]
    else if (facts.length > 1) said = [byLemmas ? `The author has held ${total}${dates ? `, ${dates}` : ''}.` : `The author’s résumé names ${total}${dates ? `, dated ${dates}` : ''}.`]
    else if (byLemmas) said = ['The author’s résumé records one position', ...(facts[0].position ? [', that of ', own(facts[0].position)] : []), ', at ', own(facts[0].name), '.']
    else said = ['The author’s résumé names one project, ', own(facts[0].name), '.']

    const cited = `${cap(kind)}${top.length > 1 ? `s ${top.length === 2 ? '1 and 2' : `1 to ${top.length}`}` : ' 1'}${others.length ? ` and ${needs[CITED].text}` : ''}`
    theorem = { id: 'main-theorem', label: 'Main Theorem', said, lead: `By ${cited}${pool.length > 1 ? ', as follows' : ''}.`, steps }
  }

  // --- the parts that need no proof ---
  const axioms = (on('axioms') ? education : []).map((e, i) => {
    const time = during(e.startDate, e.endDate)
    const at = e.url ? { href: e.url, text: e.institution } : own(e.institution)
    return {
      id: `axiom-${i + 1}`,
      label: `Axiom ${i + 1}`,
      said: [
        own(basics.name),
        e.startDate && !e.endDate ? ' has studied ' : ' studied ',
        ...(e.area ? [own(e.area), ' '] : []),
        ...(e.area && e.studyType ? ['(', own(e.studyType), ') '] : []),
        'at ',
        at,
        ...(!e.area && e.studyType ? [' (', own(e.studyType), ')'] : []),
        time ? ` ${time}.` : '.',
      ],
    }
  })

  const definitions = []
  const define = (title, said) => definitions.push({ id: `definition-${definitions.length + 1}`, label: `Definition ${definitions.length + 1}`, title, said })
  if (on('definitions')) {
    const words = theorem ? rest : flat(basics.summary)
    define('the author', [
      'Throughout this paper, ',
      { term: 'the author' },
      ' is ',
      own(basics.name),
      ...(where ? [', of ', own(where)] : []),
      ...(words ? [', who writes: ', quote(stop(words))] : ['.']),
    ])
    if (extras.why) define('the purpose', [{ term: 'The purpose' }, ' of the work is given in the author’s words: ', quote(stop(extras.why))])
    if (extras.how) define('the method', [{ term: 'The method' }, ' is this: ', quote(stop(extras.how))])
  }

  const remarks = []
  if (on('remarks')) {
    const side = extras.sideProject
    if (extras.outside) remarks.push({ id: 'remark', label: 'Remark', title: 'outside the work', said: [quote(stop(extras.outside))] })
    else if (interests.length) remarks.push({ id: 'remark', label: 'Remark', title: 'outside the work', said: ['The author’s résumé lists ', own(andList(interests.map((x) => x.name))), '.'] })
    if (side.name) {
      const link = side.url ? [' More is given at ', { href: side.url, text: plainUrl(side.url) }, '.'] : []
      remarks.push({ id: 'example', label: 'Example', title: side.name, said: [side.description ? own(stop(flat(side.description))) : 'A project the author keeps on the side.', ...link] })
    }
    if (extras.next) remarks.push({ id: 'open-question', label: 'Open Question', said: ['What the author would like to do next: ', quote(stop(extras.next))] })
  }

  // --- notation: where the proofs use each term ---
  const split = terms(on('notation') ? skills : [])
  const uses = skills.map(() => [])
  for (const s of [...lemmas, ...propositions]) {
    for (const piece of s.steps.flat()) {
      if (!piece.own) continue
      for (const t of split(piece.own)) if (t.skill !== undefined && !uses[t.skill].includes(s)) uses[t.skill].push(s)
    }
  }
  const notation = (on('notation') ? skills : []).map((s, i) => ({
    name: s.name,
    keywords: s.keywords,
    used: uses[i].slice(0, 4).map((x) => ({ cite: x.id, text: x.label })),
    more: Math.max(0, uses[i].length - 4),
  }))

  // --- who cites whom, for the note in the margin of each statement ---
  const citedBy = {}
  for (const s of [...lemmas, ...propositions, ...(theorem ? [theorem] : [])]) {
    s.steps.forEach((step, k) => {
      for (const piece of step) {
        if (!piece.cite) continue
        const id = s === theorem ? `${s.id}-step-${k + 1}` : s.id
        const group = s === theorem ? needs[piece.tick].ids : [piece.cite]
        for (const to of group) {
          const list = (citedBy[to] ||= [])
          if (!list.some((c) => c.text === s.label)) s === theorem ? list.unshift({ cite: id, text: s.label }) : list.push({ cite: id, text: s.label })
        }
      }
    })
  }

  // --- the abstract: one sentence ---
  const behind = [jobs.length && count(jobs.length, 'position'), made.length && count(made.length, 'project')].filter(Boolean)
  let abstract = null
  if (claim && behind.length) abstract = ['This paper takes one sentence by ', own(basics.name), ', ', { ...quote(unstop(claim)), marked: true }, ', and sets out the ', andList(behind), ' that ', jobs.length + made.length === 1 ? 'stands' : 'stand', ' behind it.']
  else if (claim) abstract = ['This paper defines its subject, ', own(basics.name), ', in one sentence: ', { ...quote(stop(claim)), marked: true }]
  else if (behind.length) abstract = ['This paper sets out the ', andList(behind), ' on the record of ', own(basics.name), `, and shows where ${jobs.length + made.length === 1 ? 'it' : 'each'} is said.`]

  const contact = on('correspondence')
    ? [
        basics.email && ['E-mail address', basics.email, `mailto:${basics.email}`],
        basics.url && ['Web page', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  // Sections are numbered in order, and close up when one is missing.
  const sections = [
    axioms.length && { key: 'axioms', title: 'Axioms', intro: 'Accepted without proof.', statements: axioms },
    definitions.length && { key: 'definitions', title: 'Definitions', statements: definitions },
    notation.length && { key: 'notation', title: 'Notation', intro: uses.some((u) => u.length) ? `These terms are set in italics${skills.every((x) => [x.name, ...x.keywords].every(slants)) ? '' : ', or underlined in a script that has none,'} wherever a proof uses them.` : 'These are the terms the author works with.', notation },
    lemmas.length && { key: 'lemmas', title: lemmas.length === 1 ? 'A Lemma' : 'Lemmas', intro: `${lemmas.length === 1 ? 'The lemma is one position. Its proof uses' : 'Each lemma is one position, the latest first. The proofs use'} the words of the author’s résumé; this paper adds only the counting and the citations.`, statements: lemmas },
    propositions.length && { key: 'propositions', title: propositions.length === 1 ? 'A Proposition' : 'Propositions', intro: `${propositions.length === 1 ? 'The proposition' : 'Each proposition'} is one project.${theorem && byLemmas ? ` The Main Theorem does not depend on ${propositions.length === 1 ? 'it' : 'them'}.` : ''}`, statements: propositions },
    theorem && { key: 'theorem', title: 'The Main Theorem', statements: [theorem] },
    remarks.length && { key: 'remarks', title: 'Remarks', statements: remarks },
  ]
    .filter(Boolean)
    .map((s, i) => ({ ...s, number: i + 1 }))

  return { name: basics.name, label: basics.label, where, abstract, sections, needs, theorem, kind, citedBy, contact, split, first: FIRST }
}
