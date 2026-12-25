// Finds which skills a piece of the résumé names in its own words. A skill is never credited to a post on a guess.

// words too common to tell one skill from another
const COMMON = new Set(
  'design work manag project develop plan plann people spac public build use team lead skill general system servic tool basic advanc process hand site first and the for with from into data busines product analys test learn support strateg good new customer'.split(' ')
)
const bare = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const split = (t) => bare(t).split(/[^\p{L}\p{N}+#]+/u).filter(Boolean)
const stem = (w) => {
  const l = w.toLowerCase()
  if (l.length < 5) return l
  const s = l.replace(/(ations?|ings?|ages?|ers?|ed|es|s|e)$/, '')
  return s.length >= 4 ? s : l
}

export function reader(texts) {
  const text = texts.filter(Boolean).join('\n')
  const raw = new Set(split(text))
  const stems = new Set([...raw].map(stem))
  const flat = ` ${split(text).join(' ').toLowerCase()} `
  const low = text.toLowerCase()

  const names = (phrase) => {
    const words = split(phrase)
    if (!words.length) return false
    // the whole name as it stands
    if (words.length > 1 && flat.includes(` ${words.join(' ').toLowerCase()} `)) return true
    // scripts that do not put spaces between words
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(phrase)) return low.includes(phrase.toLowerCase())
    // short names have to match letter for letter, so that "Go" is not found in "go"
    if (words.length === 1 && words[0].length <= 3) return raw.has(words[0])
    const telling = words.filter((w) => w.length > 3 && !COMMON.has(stem(w)))
    return telling.length > 0 && stems.has(stem(telling[telling.length - 1]))
  }
  // "Grading and drainage" is found by either half
  return (skill) => names(skill) || skill.split(/\s+(?:and|&)\s+|\s*[/,&]\s*/i).some((part) => part !== skill && names(part))
}
