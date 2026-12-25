// Goudy's italic for the names of the land, Cabin for everything measured or read.
// Neither holds other scripts, so the Noto faces carry those; a browser fetches one only when it
// meets such letters. No metric-matched stand-ins: they would take the other scripts first.
import { Cabin, Noto_Naskh_Arabic, Noto_Sans, Noto_Sans_Hebrew, Sorts_Mill_Goudy } from 'next/font/google'

const goudy = Sorts_Mill_Goudy({ subsets: ['latin', 'latin-ext'], weight: '400', style: ['normal', 'italic'], adjustFontFallback: false, variable: '--cm-goudy' })
const cabin = Cabin({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--cm-cabin' })
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--cm-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cm-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--cm-hebrew' })

export const fontVars = [goudy, cabin, noto, arabic, hebrew].map((f) => f.variable).join(' ')
