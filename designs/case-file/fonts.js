// Courier Prime types the reports, Oswald letters the tabs and stamps, Reenie Beanie is the pencil.
// The Noto faces carry the scripts those three lack; they are not preloaded, so a browser fetches one
// only when its letters are on the page. No metric-matched fallbacks: those are built on Arial, which
// would take the other scripts before Noto could.
import {
  Courier_Prime,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Noto_Sans_Mono,
  Oswald,
  Reenie_Beanie,
} from 'next/font/google'

const typed = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--cf-typed' })
const caps = Oswald({ subsets: ['latin'], weight: '500', adjustFontFallback: false, variable: '--cf-caps' })
const pencil = Reenie_Beanie({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--cf-pencil' })
const mono = Noto_Sans_Mono({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cf-mono' })
const arabic = Noto_Sans_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cf-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cf-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cf-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cf-bengali' })

export const fontVars = [typed, caps, pencil, mono, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
