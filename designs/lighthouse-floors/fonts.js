// Bitter letters the brass and the room names, Atkinson Hyperlegible is everything to be read,
// Caveat is the keeper's hand. The Noto faces write the scripts those three lack; their files
// are fetched only when their letters are on the page.
import { Atkinson_Hyperlegible, Bitter, Caveat, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const brass = Bitter({ subsets: ['latin', 'latin-ext', 'cyrillic'], display: 'swap', adjustFontFallback: false, variable: '--lf-brass' })
const text = Atkinson_Hyperlegible({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], adjustFontFallback: false, variable: '--lf-text' })
const chalk = Caveat({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--lf-chalk' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--lf-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--lf-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--lf-hebrew' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--lf-devanagari' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--lf-bengali' })

export const FONTS = [brass, text, chalk, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
