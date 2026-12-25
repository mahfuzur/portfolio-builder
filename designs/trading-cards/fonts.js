import { Bitter, Gabarito, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

// No metric-matched fallbacks: those are Arial, which would catch other scripts before Noto does.
// Gabarito: names, titles, numbers. Bitter: the backs of the cards.
const gabarito = Gabarito({ subsets: ['latin', 'latin-ext'], variable: '--font-tc-face', display: 'swap', adjustFontFallback: false })
const bitter = Bitter({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-tc-back', display: 'swap', adjustFontFallback: false })
// Titles in other scripts, in bold. Fetched only when a page needs them.
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], weight: ['400', '700'], variable: '--font-tc-noto', display: 'swap', adjustFontFallback: false, preload: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-tc-arabic', display: 'swap', adjustFontFallback: false, preload: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: ['400', '700'], variable: '--font-tc-hebrew', display: 'swap', adjustFontFallback: false, preload: false })

export const fonts = [gabarito, bitter, noto, arabic, hebrew].map((f) => f.variable).join(' ')
