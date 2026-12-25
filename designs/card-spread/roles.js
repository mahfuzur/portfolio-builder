// The roles a résumé can earn, and the words that earn them.
//
// A role is only ever the name for something the résumé says was done: "restored" makes a
// Fixer, "taught" makes a Teacher. The words are looked for in jobs (position, summary,
// highlights) and projects (description, highlights), nowhere else, and whatever was found is
// printed on the card, so a reader can always check a title against the person's own words.
// Nothing is guessed from a job title's reputation, an employer's name or a skill list.
//
// `not` holds what would make the word mean something else: "led by", "trained as".

export const ROLES = [
  {
    key: 'leader',
    color: 'vermilion',
    words: ['led', 'co-led', 'lead', 'headed', 'head of', 'directed', 'director', 'supervised', 'supervisor', 'principal', 'captain', 'foreman', 'chaired', 'managed a team', 'managed the team'],
    not: /^(?:led|lead|headed|directed|supervised|chaired)\s+(?:by|to|times?)\b|^lead\s+(?:paint|pipe|roof)/i,
  },
  {
    key: 'maker',
    color: 'gold',
    words: ['built', 'build', 'building a', 'made', 'created', 'set up', 'launched', 'founded', 'developed', 'developer', 'crafted', 'produced', 'constructed', 'assembled'],
    not: /^(?:built|made|created|founded|developed|produced|constructed|assembled)\s+by\b|^made\s+redundant/i,
  },
  {
    key: 'fixer',
    color: 'teal',
    words: ['fixed', 'repaired', 'repair', 'repairs', 'repairing', 'restored', 'restoring', 'restoration', 'rebuilt', 'rebuilding', 'renovated', 'refurbished', 'mended', 'debugged', 'troubleshooting', 'rescued', 'salvaged', 'resolved'],
    not: /^fixed[\s-](?:price|rate|term|income|fee|cost)/i,
  },
  {
    key: 'teacher',
    color: 'gold',
    words: ['taught', 'teach', 'teaches', 'teaching', 'teacher', 'mentored', 'mentor', 'mentoring', 'tutored', 'tutor', 'coached', 'coach', 'coaching', 'lectured', 'lecturer', 'trained', 'instructed', 'instructor'],
    not: /^(?:taught|coached|mentored|tutored|instructed)\s+by\b|^trained\s+(?:in|at|as|by|with|under)\b|^trained\s+(?:\S+\s+){0,3}(?:models?|networks?|classifiers?)\b/i,
  },
  {
    key: 'listener',
    color: 'teal',
    words: ['listened', 'listen', 'listening', 'interviewed', 'interviews', 'interviewing', 'consulted', 'counselled', 'counseled', 'counsellor', 'counselor', 'mediated', 'mediator'],
    not: /^(?:interviewed|consulted)\s+by\b/i,
  },
  {
    key: 'examiner',
    color: 'vermilion',
    words: ['tested', 'testing', 'trialled', 'trial', 'trials', 'surveyed', 'survey', 'surveys', 'inspected', 'audited', 'measured', 'researched', 'research', 'investigated', 'analysed', 'analyzed', 'analysis', 'experiments'],
    not: /^(?:tested|surveyed|inspected|audited|measured|researched)\s+by\b/i,
  },
  {
    key: 'designer',
    color: 'gold',
    words: ['designed', 'designer', 'designing', 'architect', 'drawings', 'drew', 'sketched', 'sketches', 'hand-drawn', 'illustrated', 'illustrator'],
    not: /^(?:designed|illustrated)\s+by\b/i,
  },
  {
    key: 'improver',
    color: 'vermilion',
    words: ['cut', 'reduced', 'halved', 'lowered', 'saved', 'improved', 'increased', 'doubled', 'tripled', 'grew', 'shortened', 'simplified', 'streamlined', 'sped up'],
    // cut, saved and grew mean too many things alone: they count only with "by", "from", "half" or a percentage after them
    not: /^(?:cut|saved|grew)\b(?!.*(?:\bby\b|\bfrom\b|\bhalf\b|%))|^grew\s+up\b/i,
  },
  {
    key: 'keeper',
    color: 'teal',
    words: ['maintained', 'maintain', 'maintaining', 'maintenance', 'looked after', 'look after', 'looking after', 'cared for', 'caring for', 'nurse', 'caretaker', 'curated', 'curator', 'preserved', 'monitored', 'operated'],
    not: /^(?:maintained|curated|preserved|monitored|operated)\s+by\b/i,
  },
  {
    key: 'writer',
    color: 'vermilion',
    words: ['wrote', 'written', 'writer', 'writing', 'edited', 'editor', 'published', 'documented', 'translated', 'translator', 'reporter', 'journalist'],
    not: /^(?:written|edited|published|translated)\s+by\b|^written\s+in\b/i,
  },
  {
    key: 'organiser',
    color: 'gold',
    words: ['organised', 'organized', 'coordinated', 'co-ordinated', 'coordinator', 'planned', 'scheduled', 'arranged', 'hosted', 'negotiated', 'managed', 'manager'],
    not: /^(?:organi[sz]ed|coordinated|planned|arranged|hosted|managed)\s+by\b|^hosted\s+(?:on|in)\b/i,
  },
]

// The cards that stand for a whole part of the résumé.
export const SECTION_COLORS = { worker: 'teal', maker: 'gold', student: 'teal', craft: 'gold', messenger: 'vermilion' }

const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
// Scripts written without spaces have no word edges to look for.
const UNSPACED = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/

// One pattern for a list of words: whole words only, in any script, longest first.
export function pattern(words) {
  const all = [...words]
    .sort((a, b) => b.length - a.length)
    .map((w) => (UNSPACED.test(w) ? escape(w) : `(?<![\\p{L}\\p{N}])${escape(w)}(?![\\p{L}\\p{N}])`))
  return new RegExp(all.join('|'), 'giu')
}

const DENIED = /(?:(?:^|\s)(?:not|never|no|without|hardly)|n['’]t)\s+(?:\S+\s+)?$/i

// Every honest find of a role's words in a text: [{ at, word }].
export function finds(text, re, not) {
  const out = []
  for (const m of text.matchAll(re)) {
    const rest = text.slice(m.index)
    if (not && not.test(rest)) continue
    if (DENIED.test(text.slice(Math.max(0, m.index - 30), m.index))) continue
    // "LED lighting" is a lamp, not a leader; a text set wholly in capitals is let through.
    // Only for the built-in roles: an owner may well mean "CAD".
    if (not && m[0].length > 1 && m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() && text !== text.toUpperCase()) continue
    out.push({ at: m.index, word: m[0] })
  }
  return out
}
