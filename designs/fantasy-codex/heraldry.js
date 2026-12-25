// The person's shield, read out of the résumé. Twelve simple signs, each with the words that call for it. The two signs
// the pages speak of most are taken, and the blazon says which words chose them. It claims nothing the résumé does not say.

const RED = { key: 'vermilion', word: 'red' }
const BLUE = { key: 'lapis', word: 'blue' }
const GREEN = { key: 'forest', word: 'green' }
const BROWN = { key: 'ink', word: 'brown' }

export const CHARGES = {
  star: { word: 'star', field: BLUE, reason: 'for the night sky', calls: /\b(astro|stars?\b|spacecraft|physics|scien|planets?\b|cosm)/i },
  tree: { word: 'tree', field: GREEN, reason: 'for leaves', calls: /\b(tree|forest|garden|plant|park|landscap|ecolog|environment|sustainab|botan|nature|wood)/i },
  key: { word: 'key', field: RED, reason: 'for sealing wax', calls: /\b(secur|privacy|locks|keys?\b|access|auth\b|authent|authoriz|crypt|trust|financ|bank|account|propert|audit|legal|laws?\b|lawyer|complian)/i },
  wave: { word: 'waves', many: true, field: BLUE, reason: 'for water', calls: /\b(water|seas?\b|ocean|coast|harbou?r|river|marine|swim|sail|ships?\b|boat|rain|drain|marsh|fish|surf(ing|er)?\b|naut)/i },
  book: { word: 'book', field: RED, reason: 'for its binding', calls: /\b(teach|teacher|educat|school|librar|research|read(er|ing)?\b|books?\b|learn|train|histor|literat|publish|academ|lectur)/i },
  sheaf: { word: 'sheaf of corn', field: RED, reason: 'for the hearth', calls: /\b(bak(er|ing|ery)|bread|farm|food|cook|chef|kitchen|harvest|restaurant|agricult|cater|pastry|brew)/i },
  tower: { word: 'tower', field: RED, reason: 'for brick', calls: /\b(architect|build|built|construct|city|urban|civil|structur|infrastructure|housing|planning|platform|server|cloud)/i },
  quill: { word: 'quill', field: BLUE, reason: 'for ink', calls: /\b(writ|edit|journal|copy|draw|sketch|illustrat|translat|poet|author|typograph|paint|calligraph)/i },
  hammer: { word: 'hammer', field: RED, reason: 'for the forge', calls: /\b(carpent|craft|make|maker|making|tool|smith|join(er|ery)|repair|manufactur|hardware|electric|plumb|weld|workshop)/i },
  lantern: { word: 'lantern', field: BLUE, reason: 'for the dark it is carried in', calls: /\b(lead|guid|mentor|coach|manag|direct|photo|film|light(s|ing)?\b|nurs|care\b|health|medic|support|strateg|product)/i },
  wheel: { word: 'wheel', field: BROWN, reason: 'for oak', calls: /\b(engineer|mechan|transport|logistic|process|operation|software|system|automat|devops|develop|program|cod(e|ing)|data|cycl|driv|machine)/i },
  mountain: { word: 'mountain', field: GREEN, reason: 'for its slopes', calls: /\b(walk|climb|hik|mountain|outdoor|travel|maps?\b|mapping|ski(ing)?\b|geolog|trail|survey|explor|expedition)/i },
}
export const SIGNS = Object.keys(CHARGES)

const others = [GREEN, RED, BLUE]
const flat = (t) => t.replace(/\blandscape architect(ure|s)?\b/gi, 'landscape')

// sources: [{ text, weight, where }], in the order they are to be preferred
function choose(sources) {
  const found = new Map()
  for (const { text, weight, where } of sources)
    for (const sign of SIGNS) {
      if (!CHARGES[sign].calls.test(flat(text))) continue
      const seen = found.get(sign) || { sign, score: 0, best: 0 }
      seen.score += weight
      if (weight > seen.best) Object.assign(seen, { best: weight, text, where })
      found.set(sign, seen)
    }
  return [...found.values()].sort((a, b) => b.score - a.score).slice(0, 2)
}

// a long phrase is quoted by the one word in it that called for the sign
const short = (text, calls) => (text.length <= 40 ? text : text.split(/\s+/).map((w) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')).find((w) => w.length <= 40 && calls.test(w)) || `${text.slice(0, 36).replace(/\s+\S*$/, '')}…`)

const cap = (t) => t[0].toUpperCase() + t.slice(1)
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)

// `dyed` lists the colours the owner has changed: the blazon does not name those
export function heraldry({ initials, sources, settings, dyed = [] }) {
  const asked = (Array.isArray(settings?.charges) ? settings.charges : []).filter((k) => SIGNS.includes(k)).slice(0, 2)
  const reasons = Array.isArray(settings?.reasons) ? settings.reasons : []
  const picked = asked.length ? asked.map((sign, i) => ({ sign, own: typeof reasons[i] === 'string' ? reasons[i].trim() : '' })) : choose(sources)
  const halves = (picked.length ? picked : [{ sign: 'star' }]).map((p, i, all) => {
    const c = CHARGES[p.sign]
    const clash = i === 1 && CHARGES[all[0].sign].field === c.field
    const field = clash ? others.find((f) => f !== c.field) : c.field
    return { ...p, ...c, field, reason: clash ? 'only to part it from the other half' : c.reason }
  })

  const text = halves.map((h) => {
    const verb = h.many ? 'stand' : 'stands'
    let why
    if (h.own) why = `${cap(h.word)}: ${/[.!?]$/.test(h.own) ? h.own : `${h.own}.`}`
    else if (h.where) why = `The ${h.word} ${verb} for “${short(h.text, h.calls)}”, ${h.text.length > 40 && h.where.startsWith('the ') ? 'in ' : ''}${h.where}.`
    else if (asked.length) why = `The ${h.word} ${h.many ? 'were' : 'was'} chosen by the owner of this shield.`
    else why = 'The star is the plain sign of this book, used when the pages call for no other.'
    return { why, field: dyed.includes(h.field.key) ? '' : `Its field is ${h.field.word}, ${h.reason}.`.replace('Its', h.many ? 'Their' : 'Its') }
  })
  const letters = initials.length ? `The letter${initials.length > 1 ? 's' : ''} above ${initials.length > 1 ? 'are' : 'is'} ${and(initials)}, from the name.` : ''
  return { halves: halves.map(({ sign, field }) => ({ sign, field: field.key })), blazon: text, letters }
}

// a painted device for each group of skills: the sign its words call for, no sign twice while there are signs left
export function devices(skills) {
  const used = new Set()
  return skills.map((k, i) => {
    const words = [k.name, k.name, ...k.keywords].map(flat)
    const ranked = SIGNS.map((sign) => [sign, words.filter((w) => CHARGES[sign].calls.test(w)).length]).sort((a, b) => b[1] - a[1])
    const free = ranked.filter(([sign]) => !used.has(sign))
    const pool = free.length ? free : ranked
    const sign = pool[0][1] ? pool[0][0] : pool.find(([s]) => s === 'star')?.[0] || pool[i % pool.length][0]
    used.add(sign)
    return { sign, field: CHARGES[sign].field.key }
  })
}
