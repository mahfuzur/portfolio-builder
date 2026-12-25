// Cinzel letters the names, Alegreya and its italic write everything else. The Noto faces take over for scripts
// those two lack; they are not preloaded, so a browser fetches one only when its letters are on the page. No
// metric-matched fallbacks: those are built on Times, which would take the other scripts before Noto could.
import { Alegreya, Cinzel, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const caps = Cinzel({ subsets: ['latin'], adjustFontFallback: false, variable: '--sc-cinzel' })
const text = Alegreya({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--sc-alegreya' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--sc-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--sc-arabic' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--sc-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--sc-devanagari' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sc-hebrew' })

export const fontVars = [caps, text, noto, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
