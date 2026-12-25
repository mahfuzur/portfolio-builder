// Shippori Mincho for the name, the slip and the seams, M PLUS 1p for small labels and controls. The Noto faces
// carry the scripts those two lack; a browser fetches one only when its letters are on the page.
import {
  M_PLUS_1p,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_SC,
  Shippori_Mincho,
} from 'next/font/google'

const serif = Shippori_Mincho({ subsets: ['latin'], weight: ['500', '700'], variable: '--kg-shippori' })
const sans = M_PLUS_1p({ subsets: ['latin'], weight: ['400', '700'], variable: '--kg-mplus' })
const noto = Noto_Serif({ preload: false, adjustFontFallback: false, variable: '--kg-noto' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--kg-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--kg-hebrew' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--kg-bengali' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--kg-devanagari' })
const chinese = Noto_Serif_SC({ weight: '500', preload: false, adjustFontFallback: false, variable: '--kg-chinese' })

export const fonts = [serif, sans, noto, arabic, hebrew, bengali, devanagari, chinese].map((f) => f.variable).join(' ')
