// Architects Daughter letters the map, Vollkorn sets the key, Cutive Mono the numbers and square
// references. The Noto faces take over for scripts these lack. Those are not preloaded: a browser
// fetches one only when its letters are on the page. The usual size-matched stand-ins are off,
// because they would answer for those scripts before Noto could.
import { Architects_Daughter, Cutive_Mono, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Vollkorn } from 'next/font/google'

const hand = Architects_Daughter({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--dm-hand' })
const text = Vollkorn({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--dm-text' })
const mono = Cutive_Mono({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--dm-mono' })
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--dm-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--dm-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--dm-hebrew' })

export const fontVars = [hand, text, mono, noto, arabic, hebrew].map((f) => f.variable).join(' ')
