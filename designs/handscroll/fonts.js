// LXGW WenKai, in the "TC" cut Google offers, writes the name and the headings; Cormorant Garamond the passages.
// WenKai carries Han and kana too: its file is cut in many slices and a browser fetches only the ones it meets.
// The Noto Serif faces stand by for scripts both of these lack. The size-matched stand-ins are off, because
// they are made from a system serif that would answer for those scripts before Noto could.
import {
  Cormorant_Garamond,
  LXGW_WenKai_TC,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Armenian,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Georgian,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
} from 'next/font/google'

const brush = LXGW_WenKai_TC({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--hs-wenkai' })
const text = Cormorant_Garamond({ subsets: ['latin'], adjustFontFallback: false, style: ['normal', 'italic'], variable: '--hs-text' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--hs-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--hs-arabic' })
const armenian = Noto_Serif_Armenian({ preload: false, adjustFontFallback: false, variable: '--hs-armenian' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--hs-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--hs-devanagari' })
const georgian = Noto_Serif_Georgian({ preload: false, adjustFontFallback: false, variable: '--hs-georgian' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--hs-hebrew' })
const tamil = Noto_Serif_Tamil({ preload: false, adjustFontFallback: false, variable: '--hs-tamil' })
const thai = Noto_Serif_Thai({ preload: false, adjustFontFallback: false, variable: '--hs-thai' })

export const fonts = [brush, text, noto, arabic, armenian, bengali, devanagari, georgian, hebrew, tamil, thai].map((f) => f.variable).join(' ')
