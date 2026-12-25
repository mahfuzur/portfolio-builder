import { Jost, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Petrona } from 'next/font/google'

const text = Petrona({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--pd-petrona' })
const small = Jost({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--pd-jost' })
// for other scripts; a browser fetches these only when it meets such letters
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--pd-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--pd-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--pd-hebrew' })

export const fonts = [text, small, noto, arabic, hebrew].map((f) => f.variable).join(' ')
