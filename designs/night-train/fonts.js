import { Courier_Prime, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Oswald, Spectral } from 'next/font/google'

const sign = Oswald({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--nt-oswald' })
const text = Spectral({ subsets: ['latin'], adjustFontFallback: false, weight: ['400', '600'], style: ['normal', 'italic'], variable: '--nt-spectral' })
const typed = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--nt-courier' })
// for other scripts; a browser fetches these only when it meets such letters
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--nt-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--nt-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--nt-hebrew' })

export const fonts = [sign, text, typed, noto, arabic, hebrew].map((f) => f.variable).join(' ')
