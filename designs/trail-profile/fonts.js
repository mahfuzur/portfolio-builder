// Alegreya Sans letters the drawing, Alegreya writes the notes, Overpass Mono sets the years. The Noto Sans faces
// take over for scripts those lack; they are not preloaded, so a browser fetches one only when its letters are on
// the page. No metric-matched fallbacks: those would take the other scripts before Noto could.
import { Alegreya, Alegreya_Sans, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew, Overpass_Mono } from 'next/font/google'

const sans = Alegreya_Sans({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '700', '800'], adjustFontFallback: false, variable: '--tp-sans' })
const text = Alegreya({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--tp-text' })
const mono = Overpass_Mono({ subsets: ['latin'], adjustFontFallback: false, variable: '--tp-mono' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--tp-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--tp-arabic' })
const bengali = Noto_Sans_Bengali({ preload: false, adjustFontFallback: false, variable: '--tp-bengali' })
const devanagari = Noto_Sans_Devanagari({ preload: false, adjustFontFallback: false, variable: '--tp-devanagari' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--tp-hebrew' })

export const fontVars = [sans, text, mono, noto, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
