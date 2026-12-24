// Which building stands for a job, and which prop stands for a hobby. Words are
// matched from their start: "garden" also finds "gardener" and "gardening".
const words = (list) => new RegExp(`(?<!\\p{L})(?:${list})`, 'iu')

// Most telling first: "landscape architect" is a greenhouse before it is a studio.
const KINDS = [
  ['clinic', words('nurs|doctor|physician|clinic|hospital|health|medic|dent|therap|caregiver|carer|pharma|vet\\b|veterin|surg|midwi|paramedic')],
  ['school', words('teach|school|lectur|professor|tutor|educat|academ|universit|college|kindergarten|instructor|pupil|trainer')],
  ['cafe', words('chef|cook|bak(?:er|ing)|kitchen|restaurant|caf[eé]|barista|food|waiter|waitress|pastry|brew|cater')],
  ['greenhouse', words('garden|landscap|botan|horticult|plant(?:s|ing)?\\b|ecolog|environment|forest|conservation|florist|parks?\\b')],
  ['farm', words('farm|agri|dairy|cattle|crop|orchard|vineyard|harvest|ranch|shepherd|livestock')],
  ['ship', words('ship(?!ping)|sail|marine|maritime|captain|fisher|naval|ferry|boat|harbou?r|deckhand|seafar')],
  ['station', words('driver|logistic|transport|railway|deliver|courier|pilot|travel|touris|warehouse|dispatch|shipping|postal')],
  ['theatre', words('actor|actress|musician|music|theat|film|danc|stage|sing|perform|cinema|festival|broadcast|radio')],
  ['library', words('librar|archiv|museum|curat|book|publish|histor|translat|journalis|report(?:er|ing)|linguist')],
  ['lab', words('research|scien|lab\\b|laborator|data|physic|chemi|biolog|astronom|software|develop|program|statistic|comput|engineer')],
  ['factory', words('factory|manufactur|mechanic|machin|production|weld|electric|technician|industr|carpent|build(?:er|ing)|construct|plumb|maintenance|works\\b')],
  ['shop', words('shop|store|retail|sales|cashier|buyer|boutique|merchandis|market\\b|counter')],
  ['studio', words('design|artist|art\\b|arts\\b|studio|illustrat|photograph|creativ|draw|architect|paint|animat|writer|editor|copywrit|brand|craft|content')],
  ['office', words('office|manag|lead|principal|director|consult|admin|account|financ|bank|legal|law|human resources|analyst|assistant|secretar|agen|insurance|coordinat|clerk|head\\b|chief|officer|founder|marketing|product')],
]
export const BUILDINGS = KINDS.map(([k]) => k)
const FREE = ['office', 'studio', 'shop', 'library', 'station', 'factory', 'cafe', 'theatre', 'school', 'greenhouse', 'lab', 'farm', 'clinic', 'ship']

// One building per plot, no two alike while the kit lasts. `wanted` is the
// `buildings` setting: { "employer name": "school" }.
export function chooseBuildings(groups, wanted) {
  const named = wanted && typeof wanted === 'object' ? new Map(Object.entries(wanted).map(([k, v]) => [k.toLowerCase(), v])) : new Map()
  const out = groups.map((jobs) => jobs.map((j) => named.get(j.name.toLowerCase())).find((k) => BUILDINGS.includes(k)) || null)
  const used = new Set(out.filter(Boolean))
  groups.forEach((jobs, i) => {
    if (out[i]) return
    const latest = [...jobs].reverse()
    // the title says more than the employer's name
    const found = [...latest.map((j) => j.position), ...latest.map((j) => j.name)].flatMap((text) => KINDS.filter(([, re]) => re.test(text)).map(([k]) => k))
    out[i] = found.find((k) => !used.has(k)) || FREE.find((k) => !used.has(k)) || 'office'
    used.add(out[i])
  })
  return out
}

const PROPS = [
  ['swim', words('swim|surf|div(?:e|ing)|beach|sea\\b|kayak|canoe|row(?:ing)?\\b|sail|fishing|water polo')],
  ['garden', words('garden|grow|plants?\\b|tomato|flower|allotment|bee(?:s|keep)|vegetable|herbs?\\b')],
  ['tent', words('camp|hik|walk|trek|mountain|climb|outdoor|scout|forest|birds?|nature|ski')],
  ['bicycle', words('cycl|bik(?:e|ing)|bicycl')],
  ['music', words('music|guitar|piano|sing|choir|band\\b|drum|violin|cello|song|jazz')],
  ['easel', words('paint|draw|sketch|art\\b|watercolou?r|ceramic|pottery|craft|knit|sew|calligraph|woodwork')],
  ['telescope', words('star(?:s|gaz)|astronom|space|planet|night sky')],
  ['camera', words('photo|film|cinema|movie|camera')],
  ['games', words('chess|board games?|games?\\b|gaming|puzzle|cards\\b')],
  ['ball', words('football|soccer|basketball|volley|tennis|cricket|rugby|handball|hockey|sports?\\b|run(?:s|ning)?\\b')],
  ['stove', words('cook|bak(?:e|ing)|food|coffee|tea\\b|brew|grill')],
  ['books', words('read|book|novel|poet|poem|writ|histor|language')],
  ['maps', words('map|travel|trip|journey|geograph')],
]
export const HOBBIES = [...PROPS.map(([k]) => k), 'bench']

export function chooseHobby(interests, text, wanted) {
  if (HOBBIES.includes(wanted)) return wanted
  const lines = [...interests.flatMap((i) => [i.name, ...i.keywords]), text]
  for (const line of lines) for (const [k, re] of PROPS) if (re.test(line)) return k
  return 'bench'
}
