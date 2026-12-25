// IM Fell English for the labels and the calling card, Libre Caslon Text for the longer notes.
// Both are Latin only. The Noto faces carry other scripts and are not preloaded, so a browser
// fetches one only when its letters are in the cabinet.
import {
  IM_Fell_English,
  Libre_Caslon_Text,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_SC,
} from 'next/font/google'

const fell = IM_Fell_English({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], adjustFontFallback: false, variable: '--cc-fell' })
const caslon = Libre_Caslon_Text({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--cc-caslon', adjustFontFallback: false })
const noto = Noto_Serif({ weight: '400', style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--cc-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cc-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cc-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cc-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--cc-bengali' })
const chinese = Noto_Serif_SC({ weight: '500', preload: false, variable: '--cc-chinese', adjustFontFallback: false })

export const fonts = [fell, caslon, noto, arabic, hebrew, devanagari, bengali, chinese].map((f) => f.variable).join(' ')
