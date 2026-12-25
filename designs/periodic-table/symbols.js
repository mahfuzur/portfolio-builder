// A symbol of one or two letters for every cell, no two alike,
// and never one that already belongs to a chemical element.
const REAL = new Set(
  ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe ' +
    'Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
    'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ')
)
const SMALL = new Set(['and', 'or', 'of', 'the', 'a', 'an', 'in', 'on', 'for', 'with', 'to', 'at'])
const AZ = [...'abcdefghijklmnopqrstuvwxyz']

// letters of any script, accents dropped from the Latin ones
const lettersOf = (word) => [...word.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')].filter((ch) => /[\p{L}\p{N}]/u.test(ch))
const cap = (a, b = '') => a.toUpperCase() + b.toLowerCase()

function* candidates(name) {
  let words = name.split(/[^\p{L}\p{M}\p{N}]+/u).map(lettersOf).filter((w) => w.length)
  // the Arabic article opens far too many names to tell them apart
  words = words.map((w) => (w.length > 4 && w[0] === 'ا' && w[1] === 'ل' ? w.slice(2) : w))
  const main = words.filter((w) => !SMALL.has(w.join('').toLowerCase()))
  if (main.length) words = main
  if (!words.length) words = [['?']]
  const [first, ...rest] = words
  const a = first[0]
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(a)) {
    yield a
    for (const w of words) for (const ch of w) yield a + ch
  }
  if ([...name].length <= 2) yield name
  for (const w of rest) yield cap(a, w[0])
  for (const ch of first.slice(1)) yield cap(a, ch)
  for (const w of rest) for (const ch of w.slice(1)) yield cap(a, ch)
  yield cap(a)
  for (const w of words) for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) yield cap(w[i], w[j])
  for (const ch of AZ) yield cap(a, ch)
  for (const x of AZ) for (const y of AZ) yield cap(x, y)
}

// Returns a function that hands out symbols. `own` holds the ones chosen in the settings.
export function symbolMaker(own = {}) {
  const taken = new Set(Object.values(own).filter((v) => typeof v === 'string'))
  return (name) => {
    const set = own[name]
    if (typeof set === 'string' && /^[\p{L}\p{M}\p{N}]{1,3}$/u.test(set)) return { text: set, sub: '' }
    // "Unit 7" and "Unit 8" differ only in their number, so the number is kept, set small
    const sub = name.match(/[\p{L}].*?\s(\d{1,3})$/u)?.[1] || ''
    for (const c of candidates(sub ? name.slice(0, -sub.length) : name)) {
      if (REAL.has(c) || taken.has(c + sub)) continue
      taken.add(c + sub)
      return { text: c, sub }
    }
    return { text: '?', sub }
  }
}
