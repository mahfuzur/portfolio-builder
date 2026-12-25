// Cinzel cuts the title and the headings, EB Garamond sets the words. The Noto faces take over for scripts
// these two lack; they are not preloaded, so a browser fetches one only when its letters are on the page.
import { Cinzel, EB_Garamond, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const title = Cinzel({ subsets: ['latin'], adjustFontFallback: false, variable: '--sm-cinzel' })
const text = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--sm-garamond' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--sm-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--sm-arabic' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--sm-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--sm-devanagari' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--sm-hebrew' })

export const fontVars = [title, text, noto, arabic, bengali, devanagari, hebrew].map((f) => f.variable).join(' ')
