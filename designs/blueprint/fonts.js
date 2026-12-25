// Stardos Stencil for titles, Architects Daughter for the hand lettering, Azeret Mono for dimensions.
// The Noto faces carry the scripts those three lack; they are not preloaded, so a browser fetches one
// only when its letters are on the page. No metric-matched fallbacks: those are built on Arial, which
// would take the other scripts before Noto could.
import {
  Architects_Daughter,
  Azeret_Mono,
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Hebrew,
  Stardos_Stencil,
} from 'next/font/google'

const stencil = Stardos_Stencil({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--bp-stencil' })
const hand = Architects_Daughter({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--bp-hand' })
const mono = Azeret_Mono({ subsets: ['latin'], weight: ['400', '500'], adjustFontFallback: false, variable: '--bp-mono' })
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bp-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bp-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bp-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bp-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bp-bengali' })

export const fontVars = [stencil, hand, mono, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
