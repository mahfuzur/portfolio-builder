// Jost for everything. The Noto Sans families write the scripts Jost lacks; they are not preloaded, so a
// browser fetches one only when its letters are on the page. No metric-matched fallbacks: those are built
// on Arial, which would take the other scripts before Noto could.
import { Jost, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Hebrew } from 'next/font/google'

const jost = Jost({ subsets: ['latin'], weight: ['400', '700'], adjustFontFallback: false, variable: '--bh-jost' })
const noto = Noto_Sans({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bh-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bh-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bh-hebrew' })
const devanagari = Noto_Sans_Devanagari({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bh-devanagari' })
const bengali = Noto_Sans_Bengali({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--bh-bengali' })

export const fontVars = [jost, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
