// IM Fell English for everything read, its small capitals for the cartouche and the port names.
// Both are Latin only, so the Noto faces carry the other scripts. Those are not preloaded: a browser
// fetches one only when its letters are on the chart. No metric-matched fallbacks: they are built on
// a system serif, which would take the other scripts before Noto could.
import {
  IM_Fell_English,
  IM_Fell_English_SC,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
} from 'next/font/google'

const fell = IM_Fell_English({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], adjustFontFallback: false, variable: '--oa-fell' })
const caps = IM_Fell_English_SC({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--oa-caps' })
const noto = Noto_Serif({ weight: '400', style: ['normal', 'italic'], preload: false, adjustFontFallback: false, variable: '--oa-noto' })
const arabic = Noto_Naskh_Arabic({ weight: '400', preload: false, adjustFontFallback: false, variable: '--oa-arabic' })
const hebrew = Noto_Serif_Hebrew({ weight: '400', preload: false, adjustFontFallback: false, variable: '--oa-hebrew' })
const devanagari = Noto_Serif_Devanagari({ weight: '400', preload: false, adjustFontFallback: false, variable: '--oa-devanagari' })
const bengali = Noto_Serif_Bengali({ weight: '400', preload: false, adjustFontFallback: false, variable: '--oa-bengali' })

export const fontVars = [fell, caps, noto, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')
