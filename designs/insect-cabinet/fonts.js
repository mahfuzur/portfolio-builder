// Libre Baskerville for the brass plate and the drawer cards, Inconsolata for the pin labels.
// The Noto Serif faces take over for scripts those two lack. They are not preloaded, so a browser
// fetches one only when its letters are in the cabinet.
import {
  Inconsolata,
  Libre_Baskerville,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_Tamil,
  Noto_Serif_Thai,
} from 'next/font/google'

const card = Libre_Baskerville({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--ic-card', adjustFontFallback: false })
const pin = Inconsolata({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--ic-pin', adjustFontFallback: false })
const noto = Noto_Serif({ style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--ic-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--ic-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--ic-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--ic-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--ic-bengali' })
const tamil = Noto_Serif_Tamil({ preload: false, adjustFontFallback: false, variable: '--ic-tamil' })
const thai = Noto_Serif_Thai({ preload: false, adjustFontFallback: false, variable: '--ic-thai' })

export const fonts = [card, pin, noto, arabic, hebrew, devanagari, bengali, tamil, thai].map((f) => f.variable).join(' ')
