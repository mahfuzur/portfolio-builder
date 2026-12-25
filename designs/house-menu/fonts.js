// Italiana sets the name; Cormorant Garamond sets the rest, with Cormorant SC for the small
// capitals because Google's Cormorant Garamond file does not carry real ones.
// The Noto faces take over for scripts these lack. They are not preloaded, so a browser
// fetches one only when its letters are on the card. The usual size-matched stand-ins are off:
// they are made from a system serif that would answer for those scripts before Noto could.
import {
  Cormorant_Garamond,
  Cormorant_SC,
  Italiana,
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

const head = Italiana({ subsets: ['latin'], adjustFontFallback: false, weight: '400', variable: '--hm-head' })
const text = Cormorant_Garamond({ subsets: ['latin'], adjustFontFallback: false, style: ['normal', 'italic'], variable: '--hm-text' })
const caps = Cormorant_SC({ subsets: ['latin'], adjustFontFallback: false, weight: ['500', '600'], variable: '--hm-caps' })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--hm-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--hm-arabic' })
const armenian = Noto_Serif_Armenian({ preload: false, adjustFontFallback: false, variable: '--hm-armenian' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--hm-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--hm-devanagari' })
const georgian = Noto_Serif_Georgian({ preload: false, adjustFontFallback: false, variable: '--hm-georgian' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--hm-hebrew' })
const tamil = Noto_Serif_Tamil({ preload: false, adjustFontFallback: false, variable: '--hm-tamil' })
const thai = Noto_Serif_Thai({ preload: false, adjustFontFallback: false, variable: '--hm-thai' })

export const fontVars = [head, text, caps, noto, arabic, armenian, bengali, devanagari, georgian, hebrew, tamil, thai]
  .map((f) => f.variable)
  .join(' ')
