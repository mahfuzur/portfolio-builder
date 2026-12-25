// Cinzel and its decorated sister only know Latin letters; EB Garamond is loaded for Latin too. Every other script falls
// to the Noto serifs, which a browser fetches only when their letters are on the page. The adjusted fallbacks are off, or
// they would catch those letters first. Chinese, Japanese and Korean use the serif of the reader's own computer.
import { Cinzel, Cinzel_Decorative, EB_Garamond, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const caps = Cinzel({ subsets: ['latin', 'latin-ext'], weight: ['500', '700'], adjustFontFallback: false, variable: '--fc-caps' })
const initial = Cinzel_Decorative({ subsets: ['latin'], weight: '700', adjustFontFallback: false, variable: '--fc-initial' })
const book = EB_Garamond({ subsets: ['latin', 'latin-ext'], weight: ['400', '600'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--fc-book' })
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--fc-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--fc-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--fc-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--fc-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--fc-bengali' })

export const fontVars = [caps, initial, book, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
