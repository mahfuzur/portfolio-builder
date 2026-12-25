import { Fraunces, Mulish, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const head = Fraunces({ subsets: ['latin', 'latin-ext'], variable: '--aq-head' })
const text = Mulish({ subsets: ['latin', 'latin-ext'], variable: '--aq-text' })
// only fetched when a page has letters in these scripts
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--aq-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--aq-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--aq-hebrew' })

export const fonts = [head, text, noto, arabic, hebrew].map((x) => x.variable).join(' ')
