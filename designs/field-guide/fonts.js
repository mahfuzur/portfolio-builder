// Crimson Pro for the notes and the italic names, Caveat for the pencil, Cabin for tabs and numerals.
// The Noto Serif faces take over for scripts Crimson Pro lacks. They are not preloaded, so a browser
// fetches one only when its letters are in the book, and it slants them for names.
import {
  Cabin,
  Caveat,
  Crimson_Pro,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
} from 'next/font/google'

const notes = Crimson_Pro({ subsets: ['latin'], style: ['normal', 'italic'], adjustFontFallback: false, variable: '--fg-notes' })
const pencil = Caveat({ subsets: ['latin'], adjustFontFallback: false, variable: '--fg-pencil' })
const label = Cabin({ subsets: ['latin'], adjustFontFallback: false, variable: '--fg-label' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--fg-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--fg-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--fg-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--fg-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--fg-bengali' })
const tamil = Noto_Serif_Tamil({ preload: false, adjustFontFallback: false, variable: '--fg-tamil' })
const thai = Noto_Serif_Thai({ preload: false, adjustFontFallback: false, variable: '--fg-thai' })

export const fonts = [notes, pencil, label, noto, arabic, hebrew, devanagari, bengali, tamil, thai].map((f) => f.variable).join(' ')
