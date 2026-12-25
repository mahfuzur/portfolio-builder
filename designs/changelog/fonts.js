// No adjusted fallback anywhere: it is made from Arial, whose Arabic and Hebrew would be picked before Noto Sans.
import { Instrument_Sans, Martian_Mono, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const sans = Instrument_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--cl-sans' })
const mono = Martian_Mono({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], adjustFontFallback: false, variable: '--cl-mono' })

// Fetched by the browser only when the résumé uses these scripts.
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cl-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cl-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cl-hebrew' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cl-bengali' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--cl-devanagari' })

export const fonts = [sans, mono, noto, arabic, hebrew, bengali, devanagari].map((f) => f.variable).join(' ')
