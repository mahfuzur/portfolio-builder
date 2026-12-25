// The two faces of the brief, and a serif for each script they do not hold. The Noto faces are not preloaded, so a
// browser fetches one only when its letters are on the page. The adjusted fallbacks are off, or they would catch
// those letters before Noto does.
import { Cormorant_Garamond, Federo, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const title = Federo({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--an-title' })
const text = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--an-text' })
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--an-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--an-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--an-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--an-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--an-bengali' })

export const fontVars = [title, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
