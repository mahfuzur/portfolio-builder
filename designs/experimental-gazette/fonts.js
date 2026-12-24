// The three faces of the paper, and the heavy Noto Sans cuts that stand in where Anton and
// Newsreader have no letters. The Noto faces are not preloaded: a browser fetches one only
// when its letters are on the page.
import {
  Anton,
  Newsreader,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Space_Mono,
} from 'next/font/google'

// No adjusted fallback for any of them: it is a system face that would answer for Greek, Cyrillic
// or Arabic letters before the Noto cut gets its turn
const anton = Anton({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--eg-anton' })
const news = Newsreader({ subsets: ['latin'], weight: ['400', '600'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--eg-news' })
const mono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--eg-mono' })
const noto = Noto_Sans({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--eg-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--eg-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--eg-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--eg-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--eg-bengali' })

export const fontVars = [anton, news, mono, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
