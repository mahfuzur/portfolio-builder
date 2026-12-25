// Anton shouts, Oswald labels, PT Serif explains. Oswald also covers Cyrillic for the slogans; the Noto cuts
// carry the scripts none of the three has. They are not preloaded, so a browser fetches one only when its
// letters are on the page, and no face gets a metric-matched fallback, which would answer before Noto could.
import { Anton, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Oswald, PT_Serif } from 'next/font/google'

const anton = Anton({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--cp-anton' })
const oswald = Oswald({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: 'variable', adjustFontFallback: false, variable: '--cp-oswald' })
const serif = PT_Serif({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['400', '700'], adjustFontFallback: false, variable: '--cp-serif' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--cp-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--cp-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--cp-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--cp-bengali' })

export const fontVars = [anton, oswald, serif, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
