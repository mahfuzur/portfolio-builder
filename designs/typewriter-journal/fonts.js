// The faces on the machine. The Noto faces carry the scripts the first three lack; they are not
// preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Arial, which would take the other scripts before Noto could.
import {
  Courier_Prime,
  Cutive_Mono,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Noto_Sans_Mono,
  Reenie_Beanie,
} from 'next/font/google'

const text = Courier_Prime({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tj-text' })
const heading = Cutive_Mono({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tj-heading' })
const pencil = Reenie_Beanie({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--tj-pencil' })
const mono = Noto_Sans_Mono({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tj-mono' })
const arabic = Noto_Sans_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tj-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tj-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tj-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--tj-bengali' })

export const fontVars = [text, heading, pencil, mono, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
