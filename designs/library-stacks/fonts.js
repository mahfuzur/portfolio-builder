// Playfair Display SC for spines, brass labels and titles; Cardo for the pages.
// The Noto faces take over for scripts those two lack. They are not preloaded, so a browser
// fetches one only when its letters are on the shelf.
import {
  Cardo,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
  Playfair_Display_SC,
} from 'next/font/google'

const gilt = Playfair_Display_SC({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--ls-gilt', adjustFontFallback: false })
const text = Cardo({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--ls-text', adjustFontFallback: false })
const italic = Cardo({ subsets: ['latin', 'latin-ext'], weight: '400', style: 'italic', variable: '--ls-italic', adjustFontFallback: false })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--ls-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--ls-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ls-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--ls-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--ls-bengali' })
const tamil = Noto_Serif_Tamil({ preload: false, adjustFontFallback: false, variable: '--ls-tamil' })
const thai = Noto_Serif_Thai({ preload: false, adjustFontFallback: false, variable: '--ls-thai' })

export const fonts = [gilt, text, italic, noto, arabic, hebrew, devanagari, bengali, tamil, thai].map((f) => f.variable).join(' ')
