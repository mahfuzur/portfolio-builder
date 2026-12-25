// Chakra Petch is every sign, Exo 2 is everything to be read on a board.
// The Noto faces write the scripts those two lack; their files are fetched only when their letters are on the page.
import { Chakra_Petch, Exo_2, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const sign = Chakra_Petch({ subsets: ['latin'], weight: ['500', '700'], adjustFontFallback: false, variable: '--nm-sign' })
const text = Exo_2({ subsets: ['latin'], adjustFontFallback: false, variable: '--nm-text' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--nm-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--nm-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--nm-hebrew' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--nm-devanagari' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--nm-bengali' })

export const FONTS = [sign, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
