// Anybody is the headline: one variable face with a width axis (50 to 150) and a weight axis (100 to 900).
// Instrument Sans sets the facts. The Noto faces take over for scripts neither of them has; they are not
// preloaded, so a browser fetches one only when its letters are on the page.
// next/font's own fallbacks are off: they are a device face with letters of its own, and would stand in front of Noto.
import { Anybody, Instrument_Sans, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'

const head = Anybody({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], adjustFontFallback: false, variable: '--kt-anybody' })
const text = Instrument_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--kt-instrument' })
const noto = Noto_Sans({ preload: false, adjustFontFallback: false, variable: '--kt-noto' })
const arabic = Noto_Sans_Arabic({ preload: false, adjustFontFallback: false, variable: '--kt-arabic' })
const hebrew = Noto_Sans_Hebrew({ preload: false, adjustFontFallback: false, variable: '--kt-hebrew' })

export const fontVars = [head, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')
