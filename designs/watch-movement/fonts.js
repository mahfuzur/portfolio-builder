// Cinzel is the engraver's capitals, EB Garamond writes the notes. The Noto faces take over for scripts those two
// lack; they are not preloaded, so a browser fetches one only when its letters are on the page. No metric-matched
// fallbacks: those are built on Times, which would take the other scripts before Noto could.
import { Cinzel, EB_Garamond, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const caps = Cinzel({ subsets: ['latin'], adjustFontFallback: false, variable: '--wm-cinzel' })
const text = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--wm-garamond' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--wm-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--wm-arabic' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--wm-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--wm-devanagari' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--wm-hebrew' })

export const fontVars = [caps, text, noto, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
