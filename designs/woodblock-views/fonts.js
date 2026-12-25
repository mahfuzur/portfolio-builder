// Kaisei Tokumin for the title boxes, the name and the headings, Crimson Pro for the text. The Noto faces stand in for
// scripts those two lack; they are not preloaded, so a browser fetches one only when its letters are on the page.
import { Crimson_Pro, Kaisei_Tokumin, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'

const head = Kaisei_Tokumin({ subsets: ['latin'], weight: '700', adjustFontFallback: false, variable: '--wb-head' })
const text = Crimson_Pro({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--wb-text' })
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--wb-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--wb-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--wb-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--wb-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--wb-bengali' })

export const fonts = [head, text, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
